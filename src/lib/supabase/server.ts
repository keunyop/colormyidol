import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { databaseConfigured } from "../config";
export async function sessionClient() {
  if (!databaseConfigured) throw new Error("Admin authentication is not configured.");
  const jar = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    db:{schema:"colormyidol"},cookieOptions:{name:"colormyidol-auth"},
    cookies: {
      getAll: () => jar.getAll(),
      setAll(values) { try { values.forEach(({ name, value, options }) => jar.set(name, value, options)); } catch { /* Server Component; proxy refreshes cookies. */ } },
    },
  });
}
