import "server-only";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

export const LIKE_COOKIE = "mg_like_id";

const LIKE_PREFIX = "like:";
const ONE_YEAR = 60 * 60 * 24 * 365;
const VISITOR_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const likeCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: ONE_YEAR,
};

export function isVisitorId(value: string | null | undefined): value is string {
  return Boolean(value && VISITOR_RE.test(value));
}

export async function getVisitorId(): Promise<string | null> {
  const store = await cookies();
  const value = store.get(LIKE_COOKIE)?.value ?? null;
  return isVisitorId(value) ? value : null;
}

function visitorEmail(visitorId: string) {
  return `${LIKE_PREFIX}${visitorId}`;
}

function adminClient() {
  if (!env.serviceRoleKey) return null;
  return createAdminClient();
}

export async function getLikeCounts(ids: string[]): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (ids.length === 0) return map;

  const admin = adminClient();
  if (!admin) return map;

  const { data } = await admin
    .from("votes")
    .select("candidate_id")
    .in("candidate_id", ids)
    .like("voter_email", `${LIKE_PREFIX}%`);

  for (const row of data ?? []) {
    const id = row.candidate_id as string;
    map.set(id, (map.get(id) ?? 0) + 1);
  }
  return map;
}

export async function getPaidVoteCounts(ids: string[]): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (ids.length === 0) return map;

  const admin = adminClient();
  if (!admin) return map;

  const { data } = await admin
    .from("votes")
    .select("candidate_id")
    .in("candidate_id", ids)
    .eq("source", "paid");

  for (const row of data ?? []) {
    const id = row.candidate_id as string;
    map.set(id, (map.get(id) ?? 0) + 1);
  }
  return map;
}

export async function getLikeCount(candidateId: string): Promise<number> {
  const counts = await getLikeCounts([candidateId]);
  return counts.get(candidateId) ?? 0;
}

export async function getPaidVoteCount(candidateId: string): Promise<number> {
  const counts = await getPaidVoteCounts([candidateId]);
  return counts.get(candidateId) ?? 0;
}

export async function getTotalLikes(): Promise<number> {
  const admin = adminClient();
  if (!admin) return 0;

  const { count } = await admin
    .from("votes")
    .select("id", { count: "exact", head: true })
    .like("voter_email", `${LIKE_PREFIX}%`);

  return count ?? 0;
}

export async function hasLiked(candidateId: string, visitorId: string): Promise<boolean> {
  const admin = adminClient();
  if (!admin) return false;

  const { count } = await admin
    .from("votes")
    .select("id", { count: "exact", head: true })
    .eq("candidate_id", candidateId)
    .eq("voter_email", visitorEmail(visitorId));

  return (count ?? 0) > 0;
}

export async function addLike(candidateId: string, visitorId: string): Promise<boolean> {
  if (await hasLiked(candidateId, visitorId)) return false;

  const admin = adminClient();
  if (!admin) throw new Error("Supabase service role non configuré.");

  const { error } = await admin.from("votes").insert({
    candidate_id: candidateId,
    voter_email: visitorEmail(visitorId),
    source: "free",
  });

  if (error) {
    if (error.code === "23505") return false;
    throw new Error(error.message);
  }
  return true;
}
