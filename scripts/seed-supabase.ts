import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { serviceClient } from "../src/lib/supabase/service";
import { prepareAssets } from "../src/lib/assets/pipeline";
import { hash } from "../src/lib/assets/raster";
import { putPrivate, storePrepared } from "../src/lib/assets/storage";
const db = serviceClient();
const catalog = JSON.parse(await readFile("content/demo-catalog.json", "utf8"));
async function checked<T extends { error: unknown }>(r: PromiseLike<T>) {
  const value = await r;
  if (value.error) throw new Error(JSON.stringify(value.error));
  return value;
}
for (const collection of catalog.collections) {
  await checked(
    db.from("collections").upsert(collection, { onConflict: "id", ignoreDuplicates: true }),
  );
}
for (const p of catalog.pages) {
  const { data: existing } = await checked(
    db.from("pages").select("id").eq("id", p.id).maybeSingle(),
  );
  if (existing) {
    console.log(`Skipping existing demo ${p.slug}.`);
    continue;
  }
  const { sourceFile, collectionSlugs, published_at: _, ...metadata } = p;
  await checked(db.from("pages").insert({ ...metadata, status: "draft", is_demo: true }));
  const input = await sharp(await readFile(sourceFile))
    .png()
    .toBuffer();
  const sourceKey = `sources/${p.id}/demo-original.png`;
  await putPrivate(sourceKey, input, "image/png");
  await checked(
    db
      .from("sources")
      .insert({
        page_id: p.id,
        owner_source: "Original repository-authored fictional demo illustration",
        evidence: `Repository file: ${sourceFile}. See content/DEMO-PROVENANCE.md; no external photo or fabricated permission document. Human production review is still required.`,
        line_art_key: sourceKey,
        source_key: sourceKey,
        input_hash: hash(input),
        rights_status: "pending",
      }),
  );
  const manifest = await storePrepared(p.id, await prepareAssets(input));
  await checked(
    db.from("asset_versions").insert({ page_id: p.id, version: manifest.version, manifest }),
  );
  await checked(db.from("pages").update({ asset_version: manifest.version }).eq("id", p.id));
  await checked(
    db
      .from("page_collections")
      .insert(
        collectionSlugs.map((slug: string) => ({
          page_id: p.id,
          collection_id: catalog.collections.find((c: { slug: string }) => c.slug === slug).id,
        })),
      ),
  );
  console.log(`Imported ${p.slug} as a private demo draft. No reviews were invented.`);
}
