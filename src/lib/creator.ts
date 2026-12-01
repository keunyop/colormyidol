import "server-only";
import { site, databaseConfigured } from "./config";
import { sessionClient } from "./supabase/server";
import { serviceClient } from "./supabase/service";
import type { Artwork } from "./types";

export async function currentUser() {
  if (site.demo || !databaseConfigured) return null;
  const { data, error } = await (await sessionClient()).auth.getUser();
  return error ? null : data.user;
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return origin === new URL(request.url).origin || origin === site.url;
}

export function creationArtwork(row: { id: string; title: string; created_at: string }): Artwork {
  return {
    id: row.id,
    slug: row.id,
    title: row.title,
    description: "A photo transformed into a coloring page.",
    difficulty: "Medium",
    style: "Portrait",
    tags: [],
    aliases: [],
    member: "",
    collectionSlugs: [],
    published_at: row.created_at,
    asset_version: row.id,
    status: "published",
    attribution: "",
    hasColoredPreview: true,
    hasOriginalPreview: true,
    creation: true,
  };
}

export async function findCreation(id: string, owner?: string) {
  if (site.demo || !databaseConfigured) return null;
  let query = serviceClient()
    .from("creations")
    .select("id,title,created_at,manifest")
    .eq("id", id)
    .eq("status", "ready");
  query = owner
    ? query.or(`visibility.eq.public,owner_id.eq.${owner}`)
    : query.eq("visibility", "public");
  const { data, error } = await query.maybeSingle();
  if (error) throw new Error("Could not read artwork.");
  return data;
}

export async function cleanAccess(userId: string, id: string, spend = false) {
  const { data, error } = await serviceClient().rpc("clean_access", {
    p_user: userId,
    p_art: id,
    p_spend: spend,
  });
  if (error) throw new Error("Could not check download access.");
  return data === true;
}
