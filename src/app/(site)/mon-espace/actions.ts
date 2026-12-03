"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireRole } from "@/lib/auth";
import { computeAge } from "@/lib/format";

const MAX_PHOTOS = 6;
const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

async function getOwnCandidate() {
  const profile = await requireRole("candidate");
  const supabase = await createClient();
  const { data: candidate } = await supabase
    .from("candidates")
    .select("id, status")
    .eq("user_id", profile.id)
    .maybeSingle();
  return { profile, supabase, candidate };
}

export async function updateCandidateAction(formData: FormData) {
  const { supabase, candidate } = await getOwnCandidate();
  if (!candidate) redirect("/mon-espace?error=candidature_introuvable");

  const display_name = String(formData.get("display_name") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const bio = String(formData.get("bio") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const instagram = String(formData.get("instagram") ?? "").trim();
  const first_name = String(formData.get("first_name") ?? "").trim();
  const last_name = String(formData.get("last_name") ?? "").trim();
  const birth_date = String(formData.get("birth_date") ?? "").trim();
  const motivation = String(formData.get("motivation") ?? "").trim();
  const heightRaw = String(formData.get("height_cm") ?? "").trim();

  if (display_name.length < 2 || display_name.length > 60) {
    redirect("/mon-espace?error=donnees_invalides");
  }
  if (!city || city.length > 80) redirect("/mon-espace?error=donnees_invalides");
  if (bio.length < 40 || bio.length > 1200) redirect("/mon-espace?error=bio_invalide");
  if (phone.length < 6 || phone.length > 30) redirect("/mon-espace?error=donnees_invalides");
  if (!first_name || first_name.length > 80) redirect("/mon-espace?error=donnees_invalides");
  if (!last_name || last_name.length > 80) redirect("/mon-espace?error=donnees_invalides");
  if (instagram.length > 80 || motivation.length > 2000) {
    redirect("/mon-espace?error=donnees_invalides");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birth_date)) {
    redirect("/mon-espace?error=donnees_invalides");
  }
  const age = computeAge(birth_date);
  if (age === null) redirect("/mon-espace?error=donnees_invalides");
  if (age < 18) redirect("/mon-espace?error=majeure");

  let height: number | null = null;
  if (heightRaw) {
    height = Number.parseInt(heightRaw, 10);
    if (!Number.isFinite(height) || height < 120 || height > 220) {
      redirect("/mon-espace?error=donnees_invalides");
    }
  }

  const { data: current } = await supabase
    .from("candidates")
    .select("user_id")
    .eq("id", candidate.id)
    .maybeSingle();
  if (!current) redirect("/mon-espace?error=candidature_introuvable");

  // Le client service-role contourne le verrou SQL des profils publiés ;
  // la propriété du dossier a été vérifiée ci-dessus.
  const admin = createAdminClient();

  const { error } = await admin
    .from("candidates")
    .update({ display_name, city, bio, height_cm: height, age })
    .eq("id", candidate.id)
    .eq("user_id", current.user_id);

  if (error) redirect("/mon-espace?error=enregistrement");

  const { error: detailsError } = await admin.from("candidate_details").upsert(
    {
      candidate_id: candidate.id,
      first_name,
      last_name,
      phone,
      birth_date,
      instagram,
      motivation,
    },
    { onConflict: "candidate_id" },
  );

  if (detailsError) redirect("/mon-espace?error=enregistrement");

  revalidatePath("/mon-espace");
  redirect("/mon-espace?saved=1");
}

export async function resubmitCandidateAction() {
  const { supabase, candidate } = await getOwnCandidate();
  if (!candidate) redirect("/mon-espace?error=candidature_introuvable");

  const { error } = await supabase
    .from("candidates")
    .update({ status: "submitted" })
    .eq("id", candidate.id)
    .eq("status", "rejected");

  if (error) redirect("/mon-espace?error=renvoi");

  revalidatePath("/mon-espace");
  redirect("/mon-espace?envoye=1");
}

export async function addPhotoAction(formData: FormData) {
  const { supabase, candidate } = await getOwnCandidate();
  if (!candidate) redirect("/mon-espace?error=candidature_introuvable");

  if (candidate.status === "approved") redirect("/mon-espace?error=lecture_seule");

  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) redirect("/mon-espace?error=photo");

  if (!ALLOWED_TYPES.has(file.type)) redirect("/mon-espace?error=photo_format");
  if (file.size > MAX_SIZE) redirect("/mon-espace?error=photo_taille");

  const { count } = await supabase
    .from("candidate_photos")
    .select("id", { count: "exact", head: true })
    .eq("candidate_id", candidate.id);

  if ((count ?? 0) >= MAX_PHOTOS) redirect("/mon-espace?error=photo_max");

  const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${candidate.id}/${crypto.randomUUID()}.${ext || "jpg"}`;

  const { error: uploadError } = await supabase.storage
    .from("candidate-photos")
    .upload(path, file, { contentType: file.type });

  if (uploadError) redirect("/mon-espace?error=upload");

  await supabase.from("candidate_photos").insert({
    candidate_id: candidate.id,
    storage_path: path,
    position: count ?? 0,
  });

  revalidatePath("/mon-espace");
  redirect("/mon-espace?saved=1");
}

export async function deletePhotoAction(formData: FormData) {
  const { supabase, candidate } = await getOwnCandidate();
  if (!candidate) redirect("/mon-espace?error=candidature_introuvable");

  if (candidate.status === "approved") redirect("/mon-espace?error=lecture_seule");

  const photoId = String(formData.get("photoId") ?? "");
  const { data: photo } = await supabase
    .from("candidate_photos")
    .select("id, storage_path, candidate_id")
    .eq("id", photoId)
    .eq("candidate_id", candidate.id)
    .maybeSingle();

  if (!photo) redirect("/mon-espace?error=photo");

  await supabase.storage.from("candidate-photos").remove([photo.storage_path]);
  await supabase.from("candidate_photos").delete().eq("id", photo.id);

  revalidatePath("/mon-espace");
  redirect("/mon-espace?saved=1");
}
