import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { prepareAssets } from "../src/lib/assets/pipeline";
import type { Artwork, Catalog } from "../src/lib/types";
const root = process.cwd();
const source = JSON.parse(await readFile(path.join(root, "content/demo-catalog.json"), "utf8"));
const output: Catalog = { collections: source.collections, pages: [] };
for (const page of source.pages) {
  // Only repository-authored vectors enter here. Admin upload never accepts SVG.
  const input = await readFile(path.join(root, page.sourceFile));
  const prepared = await prepareAssets(input);
  const dir = path.join(root, ".data/demo", page.id, prepared.manifest.version);
  await mkdir(dir, { recursive: true });
  for (const [name, bytes] of Object.entries(prepared.buffers))
    await writeFile(path.join(dir, name), bytes);
  await writeFile(path.join(dir, "manifest.json"), JSON.stringify(prepared.manifest, null, 2));
  const { sourceFile: _, ...safe } = page;
  output.pages.push({
    ...safe,
    status: "published",
    asset_version: prepared.manifest.version,
    attribution: "",
  } as Artwork);
  console.log(
    `Prepared ${page.slug}: Letter ${prepared.manifest.dpi.letter} DPI, A4 ${prepared.manifest.dpi.a4} DPI`,
  );
}
output.pages.sort((a, b) => b.published_at.localeCompare(a.published_at));
await mkdir(path.join(root, ".data/demo"), { recursive: true });
await writeFile(path.join(root, ".data/demo/catalog.json"), JSON.stringify(output, null, 2));
console.log("12 fictional demo printables prepared privately. Demo mode is always noindex.");
