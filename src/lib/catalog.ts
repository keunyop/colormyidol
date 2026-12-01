import "server-only";
import { creationArtwork, currentUser, findCreation } from "./creator";
import { serviceClient } from "./supabase/service";
import { uuid } from "./validation";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { databaseConfigured, site } from "./config";
import type { Artwork, Catalog, Collection } from "./types";
function publicDb() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      db: { schema: "colormyidol" },
      auth: { persistSession: false },
      global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
    },
  );
}
export async function loadCatalog(): Promise<Catalog> {
  if (site.demo) {
    try {
      const catalog: Catalog = JSON.parse(
        await readFile(path.join(process.cwd(), ".data/studio/catalog.json"), "utf8"),
      );
      const pages = catalog.pages.filter((p) => p.status === "published");
      return {
        pages,
        collections: catalog.collections.filter((c) =>
          pages.some((p) => p.collectionSlugs.includes(c.slug)),
        ),
      };
    } catch {
      return { pages: [], collections: [] };
    }
  }
  if (!databaseConfigured) return { pages: [], collections: [] };
  // A publishable-key client exercises RLS. No persistent cache: removals take effect on the next request.
  const db = publicDb();
  const [p, c, r, community] = await Promise.all([
    db
      .from("pages")
      .select(
        "id,slug,title,description,difficulty,style,tags,aliases,member,published_at,asset_version,status,attribution,has_colored,has_original",
      )
      .order("published_at", { ascending: false }),
    db.from("collections").select("id,slug,title,description,category,aliases"),
    db.from("page_collections").select("page_id,collection_id"),
    serviceClient()
      .from("creations")
      .select("id,title,created_at")
      .eq("visibility", "public")
      .eq("status", "ready")
      .order("created_at", { ascending: false })
      .limit(1000),
  ]);
  if (p.error || c.error || r.error || community.error)
    throw new Error("The catalog is temporarily unavailable.");
  const collections = c.data as Collection[];
  const pages = p.data.map((row) => ({
    ...row,
    hasColoredPreview: row.has_colored,
    hasOriginalPreview: row.has_original,
    collectionSlugs: r.data
      .filter((link) => link.page_id === row.id)
      .map((link) => collections.find((c) => c.id === link.collection_id)?.slug)
      .filter(Boolean),
  })) as Artwork[];
  return {
    pages: [...pages, ...community.data.map(creationArtwork)],
    collections: collections.filter((c) => pages.some((p) => p.collectionSlugs.includes(c.slug))),
  };
}
export const getCatalog = cache(loadCatalog);
export async function getFreshArtwork(id: string) {
  return (await loadCatalog()).pages.find((p) => p.id === id && p.status === "published");
}
export async function accessibleArtwork(id: string) {
  if (!uuid.safeParse(id).success) return null;
  if (site.demo) return getFreshArtwork(id);
  const db = publicDb();
  const { data: page, error } = await db
    .from("pages")
    .select(
      "id,slug,title,description,difficulty,style,tags,aliases,member,published_at,asset_version,status,attribution,has_colored,has_original",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Could not read artwork.");
  if (page)
    return {
      ...page,
      hasColoredPreview: page.has_colored,
      hasOriginalPreview: page.has_original,
      collectionSlugs: [],
    } as Artwork;
  const row = await findCreation(id, (await currentUser())?.id);
  return row ? creationArtwork(row) : null;
}
export async function getArtwork(key: string) {
  return (await getCatalog()).pages.find(
    (p) => (p.id === key || p.slug === key) && p.status === "published",
  );
}
export function previewUrl(page: Artwork, og = false) {
  return `/api/previews/${page.id}?v=${page.asset_version}${og ? "&format=og" : ""}`;
}
