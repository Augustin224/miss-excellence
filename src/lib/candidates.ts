import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { getSignedPhotoUrls } from "@/lib/photos";
import type { CandidatePhoto, CandidatePublic } from "@/lib/types";

export interface PublicCandidateView extends CandidatePublic {
  voteCount: number;
  photos: string[];
}

const PUBLIC_FIELDS =
  "id, slug, display_name, city, age, bio, height_cm, status, created_at";

export const getApprovedCandidates = cache(async (): Promise<PublicCandidateView[]> => {
  if (!isSupabaseConfigured) return [];

  const supabase = await createClient();
  const { data } = await supabase
    .from("candidates")
    .select(PUBLIC_FIELDS)
    .eq("status", "approved")
    .order("display_name", { ascending: true });

  const candidates = (data ?? []) as CandidatePublic[];
  if (candidates.length === 0) return [];

  const ids = candidates.map((candidate) => candidate.id);
  const [{ data: photos }, { data: totals }] = await Promise.all([
    supabase
      .from("candidate_photos")
      .select("id, candidate_id, storage_path, position")
      .in("candidate_id", ids)
      .order("position", { ascending: true }),
    supabase.from("candidate_vote_totals").select("candidate_id, vote_count").in("candidate_id", ids),
  ]);

  const photoRows = (photos ?? []) as CandidatePhoto[];
  const urlMap = await getSignedPhotoUrls(photoRows.map((photo) => photo.storage_path));
  const totalMap = new Map(
    (totals ?? []).map((row) => [row.candidate_id as string, Number(row.vote_count)]),
  );

  return candidates.map((candidate) => ({
    ...candidate,
    voteCount: totalMap.get(candidate.id) ?? 0,
    photos: photoRows
      .filter((photo) => photo.candidate_id === candidate.id)
      .map((photo) => urlMap.get(photo.storage_path))
      .filter((url): url is string => Boolean(url)),
  }));
});

export const getCandidateBySlug = cache(async (slug: string) => {
  if (!isSupabaseConfigured) return null;

  const supabase = await createClient();
  const { data: candidate } = await supabase
    .from("candidates")
    .select(PUBLIC_FIELDS)
    .eq("slug", slug)
    .eq("status", "approved")
    .maybeSingle();

  if (!candidate) return null;

  const typed = candidate as CandidatePublic;
  const [{ data: photos }, { data: total }] = await Promise.all([
    supabase
      .from("candidate_photos")
      .select("id, candidate_id, storage_path, position")
      .eq("candidate_id", typed.id)
      .order("position", { ascending: true }),
    supabase
      .from("candidate_vote_totals")
      .select("vote_count")
      .eq("candidate_id", typed.id)
      .maybeSingle(),
  ]);

  const photoRows = (photos ?? []) as CandidatePhoto[];
  const urlMap = await getSignedPhotoUrls(photoRows.map((photo) => photo.storage_path));

  return {
    ...typed,
    voteCount: Number(total?.vote_count ?? 0),
    photos: photoRows
      .map((photo) => urlMap.get(photo.storage_path))
      .filter((url): url is string => Boolean(url)),
  };
});

export async function getTotalVotes() {
  if (!isSupabaseConfigured) return 0;
  const supabase = await createClient();
  const { data } = await supabase.from("candidate_vote_totals").select("vote_count");
  return (data ?? []).reduce((sum, row) => sum + Number(row.vote_count), 0);
}
