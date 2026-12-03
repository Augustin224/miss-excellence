import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

export function createAdminClient() {
  if (!env.supabaseUrl || !env.serviceRoleKey) {
    throw new Error(
      "Supabase service role non configuré (SUPABASE_SERVICE_ROLE_KEY manquant).",
    );
  }

  return createSupabaseClient(env.supabaseUrl, env.serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
