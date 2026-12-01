import { readFile } from "node:fs/promises";
import { serviceClient } from "../src/lib/supabase/service";
import { prepareAssets } from "../src/lib/assets/pipeline";
import { putPrivate, storePrepared } from "../src/lib/assets/storage";
import { hash } from "../src/lib/assets/raster";
const catalog = JSON.parse(await readFile("content/studio-catalog.json", "utf8"));
const db = serviceClient();
const collections = await db
  .from("collections")
  .upsert(catalog.collections, { onConflict: "id", ignoreDuplicates: true });
if (collections.error) throw collections.error;
for (const p of catalog.pages) {
  const existing = await db.from("pages").select("id").eq("id", p.id).maybeSingle();
  if (existing.error) throw existing.error;
  if (existing.data) continue;
  const [line, colored, original] = await Promise.all(
    [p.sourceFile, p.coloredSourceFile, p.originalFile].map((file) => readFile(file)),
  );
  const prefix = "sources/" + p.id + "/";
  const source = {
    line: prefix + "line.png",
    colored: prefix + "colored.png",
    original: prefix + "original.png",
    hash: hash(original),
    evidence:
      "Original studio reference generated for ColorMyIdol. Repository source: " + p.originalFile,
  };
  await Promise.all([
    putPrivate(source.line, line, "image/png"),
    putPrivate(source.colored, colored, "image/png"),
    putPrivate(source.original, original, "image/png"),
  ]);
  const manifest = await storePrepared(
    p.id,
    await prepareAssets(line, p.attribution, colored, original),
  );
  const { error } = await db.rpc("import_studio", {
    p_page: p,
    p_source: source,
    p_manifest: manifest,
    p_collections: catalog.collections
      .filter((c: { slug: string }) => p.collectionSlugs.includes(c.slug))
      .map((c: { id: string }) => c.id),
  });
  if (error) throw error;
  console.log("Imported studio draft: " + p.slug);
}
