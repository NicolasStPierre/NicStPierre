import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Client avec la clé service role : contourne la RLS. Réservé aux tâches planifiées, jamais exposé au navigateur. */
export function supabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_SERVICE_ROLE_KEY manquante");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
