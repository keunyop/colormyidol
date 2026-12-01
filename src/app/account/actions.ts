"use server";
import { redirect } from "next/navigation";
import { sessionClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/creator";
import { serviceClient } from "@/lib/supabase/service";
import { uuid } from "@/lib/validation";
import { databaseConfigured, site } from "@/lib/config";
export async function authenticate(form: FormData) {
  if (!databaseConfigured || site.demo) redirect("/account?message=unavailable");
  const email = String(form.get("email") || "").trim(),
    password = String(form.get("password") || "");
  if (!email || password.length < 8 || password.length > 128) redirect("/account?message=invalid");
  const db = await sessionClient();
  if (form.get("intent") === "signup") {
    const r = await db.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: site.url + "/account" },
    });
    redirect("/account?message=" + (r.error ? "invalid" : "confirmation"));
  }
  const { error } = await db.auth.signInWithPassword({ email, password });
  redirect(error ? "/account?message=invalid" : "/account");
}
export async function signOut() {
  await (await sessionClient()).auth.signOut();
  redirect("/");
}
export async function makePrivate(form: FormData) {
  const user = await currentUser(),
    id = uuid.parse(form.get("id"));
  if (!user) redirect("/account");
  const { error } = await serviceClient()
    .from("creations")
    .update({ visibility: "private" })
    .eq("id", id)
    .eq("owner_id", user.id);
  if (error) throw new Error("Could not change sharing.");
  redirect("/account");
}
