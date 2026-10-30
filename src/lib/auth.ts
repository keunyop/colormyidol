import "server-only";
import { sessionClient } from "./supabase/server";
import { databaseConfigured } from "./config";
export class AccessError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function getAdmin() {
  if (!databaseConfigured) return null;
  const db = await sessionClient();
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (error || !user) return null;
  // Live database membership; neither user_metadata nor cached JWT role is trusted.
  const { data, error: roleError } = await db
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (roleError || !data) return null;
  return { id: user.id, email: user.email, db };
}
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) throw new AccessError(403, "Administrator access is required.");
  return admin;
}
