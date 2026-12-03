import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { env, isCinetPayConfigured, isSupabaseConfigured } from "@/lib/env";
import { getVotePack, VOTE_CURRENCY } from "@/lib/payments/packs";
import { initCinetPayPayment } from "@/lib/payments/cinetpay";

export const runtime = "nodejs";

const schema = z.object({
  candidateId: z.string().uuid(),
  packId: z.string().trim().min(1).max(40),
  email: z.string().trim().toLowerCase().email("Adresse e-mail invalide."),
});

function newReference() {
  return `ME${Date.now().toString(36).toUpperCase()}${randomBytes(4)
    .toString("hex")
    .toUpperCase()}`;
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured || !env.serviceRoleKey || !isCinetPayConfigured) {
    return NextResponse.json(
      { error: "Le paiement en ligne n'est pas encore configuré." },
      { status: 503 },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides." },
      { status: 400 },
    );
  }

  const { candidateId, packId, email } = parsed.data;
  const pack = getVotePack(packId);
  if (!pack) {
    return NextResponse.json({ error: "Offre de votes inconnue." }, { status: 400 });
  }

  try {
    const admin = createAdminClient();

    const { data: settingsRows } = await admin
      .from("settings")
      .select("key, value")
      .in("key", ["voting_open", "paid_voting_open"]);

    const settings = Object.fromEntries((settingsRows ?? []).map((row) => [row.key, row.value]));
    if (!settings.voting_open || !settings.paid_voting_open) {
      return NextResponse.json(
        { error: "L'achat de votes est momentanément fermé." },
        { status: 403 },
      );
    }

    const { data: candidate } = await admin
      .from("candidates")
      .select("id, display_name")
      .eq("id", candidateId)
      .eq("status", "approved")
      .maybeSingle();

    if (!candidate) {
      return NextResponse.json({ error: "Candidate introuvable." }, { status: 404 });
    }

    const origin = (env.appUrl || new URL(request.url).origin).replace(/\/$/, "");
    const reference = newReference();

    const { error: insertError } = await admin.from("vote_orders").insert({
      reference,
      candidate_id: candidateId,
      email,
      votes: pack.votes,
      amount: pack.amount,
      currency: VOTE_CURRENCY,
      provider: "cinetpay",
      status: "pending",
    });

    if (insertError) {
      return NextResponse.json(
        { error: "La commande n'a pas pu être créée. Réessayez." },
        { status: 500 },
      );
    }

    const payment = await initCinetPayPayment({
      reference,
      amount: pack.amount,
      currency: VOTE_CURRENCY,
      description: `${pack.votes} vote${pack.votes > 1 ? "s" : ""} — ${candidate.display_name}`,
      email,
      notifyUrl: `${origin}/api/paiement/notify`,
      returnUrl: `${origin}/paiement/retour?reference=${reference}`,
    });

    if ("error" in payment) {
      await admin.from("vote_orders").update({ status: "failed" }).eq("reference", reference);
      return NextResponse.json({ error: payment.error }, { status: 502 });
    }

    return NextResponse.json({ ok: true, paymentUrl: payment.paymentUrl, reference });
  } catch {
    return NextResponse.json(
      { error: "Une erreur inattendue est survenue. Veuillez réessayer." },
      { status: 500 },
    );
  }
}
