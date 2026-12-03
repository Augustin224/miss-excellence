import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { env, isSupabaseConfigured } from "@/lib/env";

const BUCKET = "candidate-photos";
const TTL_SECONDS = 60 * 60;

export async function getSignedPhotoUrls(paths: string[]) {
  const unique = [...new Set(paths.filter(Boolean))];
  const map = new Map<string, string>();
  if (unique.length === 0 || !isSupabaseConfigured || !env.serviceRoleKey) return map;

  const admin = createAdminClient();
  const { data } = await admin.storage.from(BUCKET).createSignedUrls(unique, TTL_SECONDS);

  data?.forEach((item) => {
    if (item.signedUrl && item.path) map.set(item.path, item.signedUrl);
  });
  return map;
}

export async function uploadCandidatePhoto(candidateId: string, file: File) {
  const admin = createAdminClient();
  const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${candidateId}/${crypto.randomUUID()}.${ext || "jpg"}`;

  const { error } = await admin.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });

  if (error) throw new Error(`Upload photo impossible : ${error.message}`);
  return path;
}

export async function removeCandidatePhotoFile(path: string) {
  const admin = createAdminClient();
  await admin.storage.from(BUCKET).remove([path]);
}
