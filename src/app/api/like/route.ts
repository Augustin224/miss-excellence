import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/settings";
import { isSupabaseConfigured } from "@/lib/env";
import {
  LIKE_COOKIE,
  addLike,
  getLikeCount,
  getVisitorId,
  isVisitorId,
  likeCookieOptions,
} from "@/lib/likes";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  if (!isSupabaseConfigured) {
    return NextResponse.json({ error: "Le like n'est pas encore activé." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as { candidateId?: string } | null;
  const candidateId = body?.candidateId ?? "";
  if (!UUID_RE.test(candidateId)) {
    return NextResponse.json({ error: "Candidate introuvable." }, { status: 400 });
  }

  const settings = await getSettings();
  if (!settings.votingOpen) {
    return NextResponse.json({ error: "Les likes sont momentanément fermés." }, { status: 409 });
  }

  let visitorId = await getVisitorId();
  const freshVisitor = !visitorId;
  if (!visitorId) visitorId = randomUUID();

  const admin = createAdminClient();
  const { data: candidate } = await admin
    .from("candidates")
    .select("id")
    .eq("id", candidateId)
    .eq("status", "approved")
    .maybeSingle();

  if (!candidate) {
    return NextResponse.json({ error: "Candidate introuvable." }, { status: 404 });
  }

  try {
    const liked = await addLike(candidateId, visitorId);
    const likeCount = await getLikeCount(candidateId);
    const response = NextResponse.json({ ok: true, liked, likeCount });
    if (freshVisitor && isVisitorId(visitorId)) {
      response.cookies.set(LIKE_COOKIE, visitorId, likeCookieOptions);
    }
    return response;
  } catch {
    return NextResponse.json(
      { error: "Le like n'a pas pu être enregistré. Réessayez." },
      { status: 500 },
    );
  }
}
