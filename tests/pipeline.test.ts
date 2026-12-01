import { test } from "node:test";
import { mayGenerate } from "../src/lib/generation/permissions";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { PDFDocument, PDFName, PDFRawStream, decodePDFRawStream } from "pdf-lib";
import { PAGE_BOXES, fittedBox, MARGIN } from "../src/lib/assets/pipeline";
import { hash, sanitizeRaster, rasterSignature } from "../src/lib/assets/raster";
import { sizeSchema, uuid, safeFilename } from "../src/lib/validation";
import {
  retryDecision,
  OpenAIImageEditor,
  ProviderUnavailable,
  configuredSettings,
  transformationPrompt,
} from "../src/lib/generation/provider";
import { filterCatalog, paginate, filterHref } from "../src/lib/search";
import type { Catalog, AssetManifest } from "../src/lib/types";
const catalog: Catalog = JSON.parse(await readFile(".data/studio/catalog.json", "utf8"));
test("original studio catalog supports all launch categories and URL filters", () => {
  assert.equal(catalog.pages.length, 4);
  assert.equal(new Set(catalog.pages.map((p) => p.id)).size, 4);
  for (const category of ["sports", "kpop", "babies", "pets"])
    assert.equal(filterCatalog(catalog, { category }).length, 1);
  assert.equal(filterCatalog(catalog, { q: "dog" })[0].slug, "bandana-corgi");
  assert.ok(catalog.pages.every((p) => p.hasOriginalPreview && !p.sourceCredit));
  const easy = filterCatalog(catalog, { difficulty: "Easy" });
  assert.ok(easy.length > 0);
  assert.ok(easy.every((p) => p.difficulty === "Easy"));
  assert.equal(filterCatalog(catalog, { q: "missing-giraffe" }).length, 0);
  assert.equal(paginate(catalog.pages, "2", 3).items.length, 1);
  assert.equal(
    filterHref("/search", { q: "Nova", style: "Portrait" }, { page: "2" }),
    "/search?q=Nova&style=Portrait&page=2",
  );
  assert.equal(
    filterCatalog({ ...catalog, pages: catalog.pages.map((p) => ({ ...p, status: "draft" })) }, {})
      .length,
    0,
  );
});
test("real PDFs have correct media boxes, safe margins, and only flattened watermarked image data", async () => {
  const examples = [
    catalog.pages.find((p) => p.difficulty === "Easy")!,
    catalog.pages.find((p) => p.slug === "match-day")!,
    catalog.pages.find((p) => p.difficulty === "Detailed")!,
  ];
  for (const p of examples) {
    const dir = path.join(".data/studio", p.id, p.asset_version);
    const manifest: AssetManifest = JSON.parse(
      await readFile(path.join(dir, "manifest.json"), "utf8"),
    );
    const free = await sharp(await readFile(path.join(dir, "free.png")))
      .removeAlpha()
      .raw()
      .toBuffer();
    const clean = await sharp(await readFile(path.join(dir, "master.png")))
      .removeAlpha()
      .raw()
      .toBuffer();
    assert.notEqual(hash(free), hash(clean));
    for (const size of ["letter", "a4"] as const) {
      const bytes = await readFile(path.join(dir, `free-${size}.pdf`));
      assert.ok(bytes.subarray(0, 5).toString().startsWith("%PDF-"));
      const doc = await PDFDocument.load(bytes);
      assert.equal(doc.getPageCount(), 1);
      const page = doc.getPage(0);
      assert.equal(page.getWidth(), PAGE_BOXES[size][0]);
      assert.equal(page.getHeight(), PAGE_BOXES[size][1]);
      const box = fittedBox(manifest.width, manifest.height, size);
      assert.ok(box.x >= MARGIN - 0.01);
      assert.ok(box.y >= MARGIN - 0.01);
      // Preserve native generated pixels; do not inflate print resolution by upscaling.
      assert.equal(manifest.dpi[size], Math.round(manifest.width / (box.width / 72)));
      assert.ok(manifest.dpi[size] >= 140);
      const objects = page.node.Resources()!.lookup(PDFName.of("XObject"));
      assert.ok(objects);
      let images = 0;
      for (const [, object] of doc.context.enumerateIndirectObjects()) {
        if (
          object instanceof PDFRawStream &&
          object.dict.get(PDFName.of("Subtype")) === PDFName.of("Image")
        ) {
          images++;
          const decoded = Buffer.from(decodePDFRawStream(object).decode());
          assert.equal(hash(decoded), hash(free), "Embedded raster must equal the free derivative");
          assert.notEqual(hash(decoded), hash(clean));
        }
      }
      assert.equal(images, 1, "No extra clean image layers");
      assert.equal(hash(bytes), manifest.hashes[`free-${size}.pdf`]);
    }
  }
});
test("all studio pages have distinct colored previews, matching dimensions, and uncolored print rasters", async () => {
  const hashes = new Set<string>();
  for (const page of catalog.pages) {
    assert.equal(page.hasColoredPreview, true);
    const dir = path.join(".data/studio", page.id, page.asset_version);
    const manifest: AssetManifest = JSON.parse(
      await readFile(path.join(dir, "manifest.json"), "utf8"),
    );
    const colored = await readFile(path.join(dir, "colored-preview.webp"));
    assert.equal(hash(colored), manifest.hashes["colored-preview.webp"]);
    hashes.add(hash(colored));
    const line = await readFile(path.join(dir, "preview.webp"));
    const [colorMeta, lineMeta] = await Promise.all([
      sharp(colored).metadata(),
      sharp(line).metadata(),
    ]);
    assert.equal(colorMeta.width, lineMeta.width);
    assert.equal(colorMeta.height, lineMeta.height);
    async function chroma(bytes: Buffer) {
      const { data, info } = await sharp(bytes)
        .resize(80)
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      let total = 0;
      for (let i = 0; i < data.length; i += info.channels)
        total +=
          Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]);
      return total / (info.width * info.height);
    }
    assert.ok((await chroma(colored)) > 15, `${page.slug} needs real color`);
    assert.ok(
      (await chroma(await readFile(path.join(dir, "free.png")))) < 5,
      `${page.slug} printable must stay uncolored`,
    );
  }
  assert.equal(hashes.size, 4);
});

test("raster uploads reject spoofed SVG, tiny images, and strip EXIF", async () => {
  assert.equal(rasterSignature(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')), null);
  await assert.rejects(
    sanitizeRaster(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')),
    /JPEG/,
  );
  const small = await sharp({ create: { width: 20, height: 20, channels: 3, background: "white" } })
    .png()
    .toBuffer();
  await assert.rejects(sanitizeRaster(small), /512/);
  const tagged = await sharp({
    create: { width: 600, height: 800, channels: 3, background: "white" },
  })
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toBuffer();
  const sanitized = await sanitizeRaster(tagged);
  const meta = await sharp(sanitized.png).metadata();
  assert.equal(meta.exif, undefined);
  assert.equal(meta.width, 800);
  assert.equal(meta.height, 600);
});
test("unconfigured generation is honest; ambiguous paid timeouts never auto-retry", async () => {
  const reviewed = {
    rights_status: "approved",
    reviewer: "test-admin",
    owner_source: "Test fixture",
    evidence: "Test-only permission evidence fixture.",
    transformation_scope: "Test transformation permitted",
    provider_processing_scope: "Test provider processing scope fixture",
    recognizable_review: "Fictional test subject review fixture",
    expires_at: null,
    source_key: "current.png",
    input_hash: "current-hash",
  };
  assert.equal(mayGenerate(reviewed, { key: "current.png", hash: "current-hash" }), true);
  assert.equal(
    mayGenerate(reviewed, { key: "old.png", hash: "old-hash" }),
    false,
    "A retry must not apply a new source's permission to an old photo",
  );
  assert.equal(mayGenerate({ ...reviewed, evidence: "" }), false);
  assert.equal(mayGenerate({ ...reviewed, expires_at: "2020-01-01T00:00:00Z" }), false);
  const key = process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_API_KEY;
  try {
    await assert.rejects(
      new OpenAIImageEditor().edit(Buffer.alloc(0), configuredSettings("Easy", "Chibi")),
      ProviderUnavailable,
    );
  } finally {
    if (key) process.env.OPENAI_API_KEY = key;
  }
  assert.deepEqual(retryDecision(new Error("timeout"), 1, true).retry, false);
  assert.equal(retryDecision(new Error("timeout"), 1, true).ambiguous, true);
  assert.equal(retryDecision(new Error("local transient"), 1, false).retry, true);
  assert.equal(retryDecision(new Error("local transient"), 3, false).retry, false);
  assert.match(transformationPrompt(configuredSettings("Easy", "Chibi")), /broad regions/);
  assert.equal(sizeSchema.safeParse("../../master").success, false);
  assert.equal(uuid.safeParse("../source.png").success, false);
  assert.ok(!safeFilename("../../bad\r\nname", "a4").includes("\r"));
});
