import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import type { Profile, Role } from "@/lib/types";

export function homeForRole(role?: Role | null) {
  if (role === "admin") return "/admin";
  if (role === "jury") return "/jury";
  return "/mon-espace";
}

export const getCurrentUser = cache(async () => {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

export const getProfile = cache(async (): Promise<Profile | null> => {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, role, full_name")
    .eq("id", user.id)
    .maybeSingle();
  return (data as Profile | null) ?? null;
});

export async function requireRole(...roles: Role[]) {
  const profile = await getProfile();
  if (!profile) redirect("/connexion");
  if (!roles.includes(profile.role)) redirect(homeForRole(profile.role));
  return profile;
}
