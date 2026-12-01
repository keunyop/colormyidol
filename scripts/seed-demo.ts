import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { prepareAssets } from "../src/lib/assets/pipeline";
import type { Artwork, Catalog } from "../src/lib/types";
const root = process.cwd();
const source = JSON.parse(await readFile(path.join(root, "content/studio-catalog.json"), "utf8"));
const output: Catalog = { collections: source.collections, pages: [] };
for (const page of source.pages) {
  // Curated local artwork only. Source credits travel with every printable.
  const input = await readFile(path.join(root, page.sourceFile));
  const colored = page.coloredSourceFile
    ? await readFile(path.join(root, page.coloredSourceFile))
    : undefined;
  const prepared = await prepareAssets(
    input,
    page.attribution || "",
    colored,
    await readFile(page.originalFile),
  );
  const dir = path.join(root, ".data/studio", page.id, prepared.manifest.version);
  await mkdir(dir, { recursive: true });
  for (const [name, bytes] of Object.entries(prepared.buffers))
    await writeFile(path.join(dir, name), bytes);
  await writeFile(path.join(dir, "manifest.json"), JSON.stringify(prepared.manifest, null, 2));
  const {
    sourceFile: _,
    originalFile: _original,
    coloredSourceFile: _coloredSource,
    ...safe
  } = page;
  output.pages.push({
    ...safe,
    status: "published",
    asset_version: prepared.manifest.version,
    attribution: page.attribution || "",
    previewWidth: prepared.manifest.width,
    previewHeight: prepared.manifest.height,
    hasColoredPreview: Boolean(colored),
    hasOriginalPreview: Boolean(page.originalFile),
  } as Artwork);
  console.log(
    `Prepared ${page.slug}: Letter ${prepared.manifest.dpi.letter} DPI, A4 ${prepared.manifest.dpi.a4} DPI`,
  );
}
output.pages.sort((a, b) => b.published_at.localeCompare(a.published_at));
await mkdir(path.join(root, ".data/studio"), { recursive: true });
await writeFile(path.join(root, ".data/studio/catalog.json"), JSON.stringify(output, null, 2));
console.log(
  `${output.pages.length} original studio printables prepared. Demo mode remains noindex.`,
);
