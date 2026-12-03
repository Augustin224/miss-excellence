"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireRole } from "@/lib/auth";

const SETTING_KEYS = new Set([
  "voting_open",
  "paid_voting_open",
  "show_vote_counts",
  "show_public_ranking",
  "inscriptions_open",
]);

export async function updateSettingAction(formData: FormData) {
  await requireRole("admin");

  const key = String(formData.get("key") ?? "");
  const value = String(formData.get("value") ?? "") === "true";

  if (!SETTING_KEYS.has(key)) return;

  const supabase = await createClient();
  const { error } = await supabase.from("settings").upsert({ key, value });
  if (error) return;

  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/candidates");
  revalidatePath("/classement");
}

export async function approveCandidateAction(formData: FormData) {
  await requireRole("admin");
  const id = String(formData.get("candidateId") ?? "");
  if (!id) return;

  const supabase = await createClient();
  await supabase
    .from("candidates")
    .update({
      status: "approved",
      approved_at: new Date().toISOString(),
      rejection_reason: null,
    })
    .eq("id", id);

  revalidatePath("/admin");
  revalidatePath("/admin/candidatures");
  revalidatePath(`/admin/candidatures/${id}`);
  revalidatePath("/candidates");
  revalidatePath("/");
  redirect(`/admin/candidatures/${id}?approved=1`);
}

export async function rejectCandidateAction(formData: FormData) {
  await requireRole("admin");
  const id = String(formData.get("candidateId") ?? "");
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 500);
  if (!id) return;

  const supabase = await createClient();
  await supabase
    .from("candidates")
    .update({
      status: "rejected",
      rejection_reason: reason || null,
      approved_at: null,
    })
    .eq("id", id);

  revalidatePath("/admin");
  revalidatePath("/admin/candidatures");
  revalidatePath(`/admin/candidatures/${id}`);
  revalidatePath("/candidates");
  revalidatePath("/");
  redirect(`/admin/candidatures/${id}?rejected=1`);
}

export async function saveCriterionAction(formData: FormData) {
  await requireRole("admin");

  const id = String(formData.get("id") ?? "").trim();
  const label = String(formData.get("label") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim().slice(0, 300);
  const weight = Number.parseInt(String(formData.get("weight") ?? "1"), 10);
  const position = Number.parseInt(String(formData.get("position") ?? "0"), 10);
  const active = formData.get("active") === "on";

  if (!label || label.length > 120) redirect("/admin/criteres?error=label");
  if (!Number.isFinite(weight) || weight < 1 || weight > 10) {
    redirect("/admin/criteres?error=weight");
  }

  const supabase = await createClient();
  const payload = {
    label,
    description,
    weight,
    position: Number.isFinite(position) ? position : 0,
    active,
  };

  const { error } = id
    ? await supabase.from("criteria").update(payload).eq("id", id)
    : await supabase.from("criteria").insert(payload);

  if (error) redirect("/admin/criteres?error=save");

  revalidatePath("/admin/criteres");
  revalidatePath("/");
  revalidatePath("/jury");
  redirect("/admin/criteres?saved=1");
}

export async function deleteCriterionAction(formData: FormData) {
  await requireRole("admin");
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("criteria").delete().eq("id", id);

  revalidatePath("/admin/criteres");
  revalidatePath("/jury");
  redirect("/admin/criteres?deleted=1");
}

export async function createJuryAccount(
  _previous: { error?: string; success?: string } | null,
  formData: FormData,
): Promise<{ error?: string; success?: string }> {
  await requireRole("admin");

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const fullName = String(formData.get("full_name") ?? "").trim().slice(0, 120);
  const password = String(formData.get("password") ?? "");

  if (!email || !email.includes("@")) return { error: "Adresse e-mail invalide." };
  if (!fullName) return { error: "Le nom du membre du jury est requis." };
  if (password.length < 8) return { error: "Le mot de passe doit contenir au moins 8 caractères." };

  try {
    const admin = createAdminClient();

    const { data: created, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });

    if (error || !created.user) {
      return { error: "Impossible de créer le compte (e-mail déjà utilisé ?)." };
    }

    const { error: profileError } = await admin
      .from("profiles")
      .update({ role: "jury", full_name: fullName })
      .eq("id", created.user.id);

    if (profileError) {
      await admin.auth.admin.deleteUser(created.user.id).catch(() => null);
      return { error: "Le profil n'a pas pu être créé. Veuillez réessayer." };
    }

    revalidatePath("/admin/jury");
    return { success: `Compte jury créé pour ${email}.` };
  } catch {
    return { error: "Une erreur est survenue. Vérifiez la configuration Supabase." };
  }
}

export async function resetJuryPasswordAction(formData: FormData) {
  await requireRole("admin");
  const userId = String(formData.get("userId") ?? "");
  const password = String(formData.get("password") ?? "");

  if (!userId || password.length < 8) redirect("/admin/jury?error=password");

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.updateUserById(userId, { password });

  if (error) redirect("/admin/jury?error=reset");

  redirect("/admin/jury?reset=1");
}

export async function deleteJuryAccountAction(formData: FormData) {
  await requireRole("admin");
  const userId = String(formData.get("userId") ?? "");
  if (!userId) return;

  const admin = createAdminClient();
  await admin.auth.admin.deleteUser(userId).catch(() => null);

  revalidatePath("/admin/jury");
  redirect("/admin/jury?deleted=1");
}
