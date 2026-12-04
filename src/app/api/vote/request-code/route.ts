import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { env, isSupabaseConfigured } from "@/lib/env";
import { generateVoteCode, hashVoteCode } from "@/lib/votes";
import { sendVoteCodeEmail } from "@/lib/email";

export const runtime = "nodejs";

const schema = z.object({
  email: z.string().trim().toLowerCase().email("Adresse e-mail invalide."),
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
  const { email, candidateId } = parsed.data;

  try {
    const admin = createAdminClient();

    const { data: settingsRows } = await admin
      .from("settings")
      .select("key, value")
      .in("key", ["voting_open", "contest_name"]);

    const settings = Object.fromEntries((settingsRows ?? []).map((row) => [row.key, row.value]));

    if (!settings.voting_open) {
      return NextResponse.json({ error: "Les votes du public sont fermés." }, { status: 403 });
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

    const since = new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString();
    const { count } = await admin
      .from("votes")
      .select("id", { count: "exact", head: true })
      .eq("voter_email", email)
      .eq("source", "free")
      .gte("created_at", since);

    if ((count ?? 0) > 0) {
      return NextResponse.json(
        { error: "Vous avez déjà voté au cours des dernières 12 heures." },
        { status: 429 },
      );
    }

    const { data: lastCode } = await admin
      .from("vote_codes")
      .select("id, created_at")
      .eq("email", email)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (lastCode && Date.now() - new Date(lastCode.created_at).getTime() < 60_000) {
      return NextResponse.json(
        { error: "Veuillez patienter une minute avant de demander un nouveau code." },
        { status: 429 },
      );
    }

    await admin.from("vote_codes").delete().eq("email", email);

    const code = generateVoteCode();
    const { error: insertError } = await admin.from("vote_codes").insert({
      email,
      candidate_id: candidateId,
      code_hash: hashVoteCode(code),
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    });

    if (insertError) {
      return NextResponse.json(
        { error: "Impossible de générer le code. Veuillez réessayer." },
        { status: 500 },
      );
    }

    const contestName =
      typeof settings.contest_name === "string" ? settings.contest_name : "le concours";

    let emailed: boolean;
    try {
      emailed = await sendVoteCodeEmail({
        to: email,
        code,
        candidateName: candidate.display_name,
        contestName,
      });
    } catch {
      return NextResponse.json(
        { error: "L'envoi de l'e-mail a échoué. Réessayez dans quelques instants." },
        { status: 502 },
      );
    }

    if (!emailed) {
      if (process.env.NODE_ENV !== "production") {
        return NextResponse.json({ ok: true, devCode: code });
      }

      // Tant que l'envoi d'e-mails n'est pas configuré, on enregistre le vote
      // directement en s'appuyant sur la limite 12 h par e-mail de cast_vote.
      await admin.from("vote_codes").delete().eq("email", email);

      const { data: result, error } = await admin.rpc("cast_vote", {
        p_email: email,
        p_candidate_id: candidateId,
      });

      if (error || result !== "ok") {
        switch (result) {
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
      }

      return NextResponse.json({ ok: true, directVote: true });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Une erreur inattendue est survenue. Veuillez réessayer." },
      { status: 500 },
    );
  }
}
