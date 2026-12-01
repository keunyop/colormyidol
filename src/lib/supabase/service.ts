import { createClient } from "@supabase/supabase-js";
// Only imported by server modules and trusted operator CLIs. No NEXT_PUBLIC secret.
export function serviceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("Supabase server credentials are not configured.");
  return createClient(url, key, { db:{schema:"colormyidol"}, auth: { persistSession: false, autoRefreshToken: false } });
}
