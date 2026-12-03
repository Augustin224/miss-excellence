"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";

export async function saveScores(formData: FormData) {
  const profile = await requireRole("jury");
  const candidateId = String(formData.get("candidateId") ?? "");

  if (!candidateId) redirect("/jury");

  const supabase = await createClient();

  const { data: candidate } = await supabase
    .from("candidates")
    .select("id")
    .eq("id", candidateId)
    .eq("status", "approved")
    .maybeSingle();

  if (!candidate) redirect("/jury?error=candidate");

  const { data: criteria } = await supabase
    .from("criteria")
    .select("id")
    .eq("active", true);

  if (!criteria || criteria.length === 0) {
    redirect(`/jury/candidates/${candidateId}?error=no_criteria`);
  }

  const rows: {
    jury_id: string;
    candidate_id: string;
    criterion_id: string;
    score: number;
    comment: string;
    updated_at: string;
  }[] = [];

  for (const criterion of criteria) {
    const raw = formData.get(`score_${criterion.id}`);
    if (raw === null || String(raw).trim() === "") {
      redirect(`/jury/candidates/${candidateId}?error=incomplete`);
    }
    const score = Number.parseInt(String(raw), 10);
    if (!Number.isFinite(score) || score < 0 || score > 10) {
      redirect(`/jury/candidates/${candidateId}?error=invalid`);
    }
    rows.push({
      jury_id: profile.id,
      candidate_id: candidateId,
      criterion_id: criterion.id,
      score,
      comment: String(formData.get(`comment_${criterion.id}`) ?? "")
        .trim()
        .slice(0, 500),
      updated_at: new Date().toISOString(),
    });
  }

  const { error } = await supabase
    .from("scores")
    .upsert(rows, { onConflict: "jury_id,candidate_id,criterion_id" });

  if (error) redirect(`/jury/candidates/${candidateId}?error=save`);

  revalidatePath("/jury");
  revalidatePath(`/jury/candidates/${candidateId}`);
  redirect(`/jury/candidates/${candidateId}?saved=1`);
}
