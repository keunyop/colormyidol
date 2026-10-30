"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { sessionClient } from "@/lib/supabase/server";
import { getAdmin } from "@/lib/auth";
import { databaseConfigured, site } from "@/lib/config";
import { consumeLimit } from "@/lib/downloads";
export async function signIn(form: FormData) {
  if (!databaseConfigured) redirect("/admin?error=Admin%20authentication%20is%20not%20configured.");
  const request = new Request(site.url, { headers: await headers() });
  let allowed = false;
  try {
    allowed = await consumeLimit(request, "admin-login", 5, 900);
  } catch {
    redirect("/admin?error=Login%20protection%20is%20not%20configured.");
  }
  if (!allowed) redirect("/admin?error=Too%20many%20attempts.%20Try%20again%20in%2015%20minutes.");
  const db = await sessionClient();
  const email = String(form.get("email") || "").slice(0, 254);
  const password = String(form.get("password") || "").slice(0, 1024);
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) redirect("/admin?error=Unable%20to%20sign%20in%20with%20those%20credentials.");
  if (!(await getAdmin())) {
    await db.auth.signOut();
    redirect("/admin?error=This%20account%20does%20not%20have%20studio%20access.");
  }
  redirect("/admin");
}
export async function signOut() {
  if (databaseConfigured) {
    const db = await sessionClient();
    await db.auth.signOut();
  }
  redirect("/admin");
}
