import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { env, isSupabaseConfigured } from "@/lib/env";
import { getVotePack, VOTE_CURRENCY } from "@/lib/payments/packs";
import { MANUAL_OPERATORS } from "@/lib/payments/manual";

export const runtime = "nodejs";

const schema = z.object({
  candidateId: z.string().uuid(),
  packId: z.string().trim().min(1).max(40),
  email: z.string().trim().toLowerCase().email("Adresse e-mail invalide."),
  operator: z.enum(MANUAL_OPERATORS),
  transactionId: z
    .string()
    .trim()
    .min(4, "Identifiant de transaction trop court.")
    .max(40, "Identifiant de transaction trop long.")
    .regex(/^[A-Za-z0-9.\-]+$/, "Identifiant de transaction invalide.")
    .transform((value) => value.toUpperCase()),
});

function newReference() {
  return `MM${Date.now().toString(36).toUpperCase()}${randomBytes(4)
    .toString("hex")
    .toUpperCase()}`;
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured || !env.serviceRoleKey) {
    return NextResponse.json(
      { error: "La plateforme n'est pas encore configurée." },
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

  const { candidateId, packId, email, operator, transactionId } = parsed.data;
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
      .select("id")
      .eq("id", candidateId)
      .eq("status", "approved")
      .maybeSingle();

    if (!candidate) {
      return NextResponse.json({ error: "Candidate introuvable." }, { status: 404 });
    }

    const { data: existing } = await admin
      .from("vote_orders")
      .select("reference")
      .eq("provider_ref", transactionId)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        {
          error:
            "Cet identifiant de transaction a déjà été utilisé. Un identifiant ne peut servir qu'une seule fois.",
        },
        { status: 409 },
      );
    }

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const [{ count: pendingCount }, { count: dailyCount }] = await Promise.all([
      admin
        .from("vote_orders")
        .select("id", { count: "exact", head: true })
        .eq("email", email)
        .eq("status", "pending")
        .gte("created_at", since),
      admin
        .from("vote_orders")
        .select("id", { count: "exact", head: true })
        .eq("email", email)
        .gte("created_at", since),
    ]);

    if ((pendingCount ?? 0) >= 3) {
      return NextResponse.json(
        {
          error:
            "Vous avez déjà plusieurs commandes en attente. Contactez le comité sur WhatsApp avant d'en envoyer une nouvelle.",
        },
        { status: 429 },
      );
    }

    if ((dailyCount ?? 0) >= 10) {
      return NextResponse.json(
        { error: "Limite de 10 commandes par adresse e-mail toutes les 24 heures atteinte." },
        { status: 429 },
      );
    }

    const reference = newReference();

    const { error: insertError } = await admin.from("vote_orders").insert({
      reference,
      candidate_id: candidateId,
      email,
      votes: pack.votes,
      amount: pack.amount,
      currency: VOTE_CURRENCY,
      provider: "manual",
      provider_ref: transactionId,
      status: "pending",
    });

    if (insertError) {
      if (insertError.code === "23505") {
        return NextResponse.json(
          {
            error:
              "Cet identifiant de transaction a déjà été utilisé. Un identifiant ne peut servir qu'une seule fois.",
          },
          { status: 409 },
        );
      }
      return NextResponse.json(
        { error: "La commande n'a pas pu être créée. Réessayez." },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, reference, operator });
  } catch {
    return NextResponse.json(
      { error: "Une erreur inattendue est survenue. Veuillez réessayer." },
      { status: 500 },
    );
  }
}
