import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { databaseConfigured, site } from "./config";
import type { Artwork, Catalog, Collection } from "./types";
export async function loadCatalog(): Promise<Catalog> {
  if (site.demo) {
    try {
      const catalog: Catalog = JSON.parse(
        await readFile(path.join(process.cwd(), ".data/demo/catalog.json"), "utf8"),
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
  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: { persistSession: false },
      global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
    },
  );
  const [p, c, r] = await Promise.all([
    db
      .from("pages")
      .select(
        "id,slug,title,description,difficulty,style,tags,aliases,member,published_at,asset_version,status,attribution",
      )
      .order("published_at", { ascending: false }),
    db.from("collections").select("id,slug,title,description,category,aliases"),
    db.from("page_collections").select("page_id,collection_id"),
  ]);
  if (p.error || c.error || r.error) throw new Error("The catalog is temporarily unavailable.");
  const collections = c.data as Collection[];
  const pages = p.data.map((row) => ({
    ...row,
    collectionSlugs: r.data
      .filter((link) => link.page_id === row.id)
      .map((link) => collections.find((c) => c.id === link.collection_id)?.slug)
      .filter(Boolean),
  })) as Artwork[];
  return {
    pages,
    collections: collections.filter((c) => pages.some((p) => p.collectionSlugs.includes(c.slug))),
  };
}
export const getCatalog = cache(loadCatalog);
export async function getFreshArtwork(id: string) {
  return (await loadCatalog()).pages.find((p) => p.id === id && p.status === "published");
}
export async function getArtwork(key: string) {
  return (await getCatalog()).pages.find(
    (p) => (p.id === key || p.slug === key) && p.status === "published",
  );
}
export function previewUrl(page: Artwork, og = false) {
  return `/api/previews/${page.id}?v=${page.asset_version}${og ? "&format=og" : ""}`;
}
