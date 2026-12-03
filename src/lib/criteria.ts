import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import type { Criterion } from "@/lib/types";

export const getActiveCriteria = cache(async (): Promise<Criterion[]> => {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("criteria")
    .select("id, label, description, weight, position, active")
    .eq("active", true)
    .order("position", { ascending: true });
  return (data ?? []) as Criterion[];
});
