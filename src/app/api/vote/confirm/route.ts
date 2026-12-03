import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { env, isSupabaseConfigured } from "@/lib/env";
import { voteCodeMatches } from "@/lib/votes";

export const runtime = "nodejs";

const schema = z.object({
  email: z.string().trim().toLowerCase().email("Adresse e-mail invalide."),
  code: z.string().regex(/^\d{6}$/, "Le code doit contenir 6 chiffres."),
  candidateId: z.string().uuid(),
});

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
  const { email, code, candidateId } = parsed.data;

  try {
    const admin = createAdminClient();

    const { data: codeRow } = await admin
      .from("vote_codes")
      .select("id, code_hash, attempts, expires_at")
      .eq("email", email)
      .eq("candidate_id", candidateId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!codeRow) {
      return NextResponse.json(
        { error: "Aucun code en cours. Demandez un nouveau code." },
        { status: 400 },
      );
    }

    if (new Date(codeRow.expires_at).getTime() < Date.now()) {
      await admin.from("vote_codes").delete().eq("id", codeRow.id);
      return NextResponse.json(
        { error: "Ce code a expiré. Demandez un nouveau code." },
        { status: 400 },
      );
    }

    if (codeRow.attempts >= 5) {
      return NextResponse.json(
        { error: "Trop de tentatives. Demandez un nouveau code dans une minute." },
        { status: 429 },
      );
    }

    if (!voteCodeMatches(code, codeRow.code_hash)) {
      await admin
        .from("vote_codes")
        .update({ attempts: codeRow.attempts + 1 })
        .eq("id", codeRow.id);
      return NextResponse.json(
        { error: `Code incorrect (${4 - codeRow.attempts} tentative${4 - codeRow.attempts > 1 ? "s" : ""} restante${4 - codeRow.attempts > 1 ? "s" : ""}).` },
        { status: 400 },
      );
    }

    const { data: result, error } = await admin.rpc("cast_vote", {
      p_email: email,
      p_candidate_id: candidateId,
    });

    if (error) {
      return NextResponse.json(
        { error: "Le vote n'a pas pu être enregistré. Réessayez." },
        { status: 500 },
      );
    }

    await admin.from("vote_codes").delete().eq("email", email);

    switch (result) {
      case "ok":
        return NextResponse.json({ ok: true });
      case "closed":
        return NextResponse.json({ error: "Les votes du public sont fermés." }, { status: 403 });
      case "already_voted":
        return NextResponse.json(
          { error: "Vous avez déjà voté au cours des dernières 12 heures." },
          { status: 429 },
        );
      case "not_found":
        return NextResponse.json({ error: "Candidate introuvable." }, { status: 404 });
      default:
        return NextResponse.json(
          { error: "Le vote n'a pas pu être enregistré. Réessayez." },
          { status: 500 },
        );
    }
  } catch {
    return NextResponse.json(
      { error: "Une erreur inattendue est survenue. Veuillez réessayer." },
      { status: 500 },
    );
  }
}
