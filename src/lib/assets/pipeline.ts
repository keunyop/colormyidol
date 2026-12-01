import sharp from "sharp";
import { PDFDocument } from "pdf-lib";
import { hash } from "./raster";
import { brand } from "../config";
import type { AssetManifest, PageSize } from "../types";
export const PAGE_BOXES = { letter: [612, 792], a4: [595.28, 841.89] } as const;
export const MARGIN = 25.2;
const xml = (v: string) =>
  v.replace(
    /[<>&"']/g,
    (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c]!,
  );
export function fittedBox(width: number, height: number, size: PageSize) {
  const [pw, ph] = PAGE_BOXES[size];
  const scale = Math.min(72 / 150, (pw - 2 * MARGIN) / width, (ph - 2 * MARGIN) / height);
  return {
    x: (pw - width * scale) / 2,
    y: (ph - height * scale) / 2,
    width: width * scale,
    height: height * scale,
  };
}
async function pdf(raster: Buffer, size: PageSize, photographic = false) {
  const doc = await PDFDocument.create();
  const page = doc.addPage([...PAGE_BOXES[size]]);
  const image = photographic ? await doc.embedJpg(raster) : await doc.embedPng(raster);
  page.drawImage(image, fittedBox(image.width, image.height, size));
  doc.setTitle(`${brand.name} printable coloring page — ${size === "letter" ? "US Letter" : "A4"}`);
  doc.setCreator(brand.name);
  return Buffer.from(await doc.save());
}
export async function prepareAssets(
  input: Buffer,
  attribution = "",
  coloredInput?: Buffer,
  sourcePhoto?: Buffer,
) {
  if (attribution.length > 200)
    throw new Error(
      "Attribution must fit the 200-character footer; review longer license requirements before use.",
    );
  const original = await sharp(input, { limitInputPixels: 40_000_000 })
    .flatten({ background: "white" })
    .toColourspace("srgb")
    .png()
    .toBuffer();
  const { width, height } = await sharp(original).metadata();
  if (!width || !height) throw new Error("Invalid artwork dimensions.");
  // Dedicated white footer avoids placing branding on faces or coloring regions.
  const footer = Math.max(30, Math.round(width * 0.055));
  const extended = await sharp(original)
    .extend({ bottom: footer, background: "white" })
    .png()
    .toBuffer();
  const overlay = (free: boolean) =>
    Buffer.from(
      `<svg width="${width}" height="${height + footer}" xmlns="http://www.w3.org/2000/svg"><text x="${width / 2}" y="${height + footer * 0.42}" text-anchor="middle" font-family="sans-serif" font-weight="600" font-size="${Math.round(width * 0.02)}" fill="#666">${free ? brand.name + " · " + brand.tagline : ""}</text><text x="${width / 2}" y="${height + footer * 0.78}" text-anchor="middle" font-family="sans-serif" font-size="${Math.round(width * 0.01)}" fill="#666">${xml(attribution)}</text></svg>`,
    );
  const clean = await sharp(extended)
    .composite([{ input: overlay(false) }])
    .removeAlpha()
    .png()
    .toBuffer();
  const free = await sharp(extended)
    .composite([{ input: overlay(true) }])
    .removeAlpha()
    .png()
    .toBuffer();
  const version = hash(
    Buffer.concat([
      original,
      Buffer.from(`pipeline-v5:${attribution}:${brand.name}`),
      coloredInput ?? Buffer.alloc(0),
      sourcePhoto ?? Buffer.alloc(0),
    ]),
  ).slice(0, 20);
  const buffers: Record<string, Buffer> = { "master.png": clean, "free.png": free };
  const dpi = {} as Record<PageSize, number>;
  for (const size of ["letter", "a4"] as const) {
    buffers[`clean-${size}.pdf`] = await pdf(clean, size);
    buffers[`free-${size}.pdf`] = await pdf(free, size);
    dpi[size] = Math.round(width / (fittedBox(width, height + footer, size).width / 72));
  }
  // PDFs always use the uncolored raster; the optional color example is preview-only.
  buffers["preview.webp"] = await sharp(free)
    .resize({ width: 900, withoutEnlargement: true })
    .webp({ quality: 88 })
    .toBuffer();
  buffers["og.png"] = await sharp(free)
    .resize(1200, 630, { fit: "contain", background: "#f6f3ee" })
    .png()
    .toBuffer();
  for (const [kind, input] of [
    ["colored", coloredInput],
    ["original", sourcePhoto],
  ] as const) {
    if (!input) continue;
    const colored = await sharp(input, { limitInputPixels: 40_000_000 })
      .flatten({ background: "white" })
      .toColourspace("srgb")
      .resize(width, height, { fit: "contain", background: "white" })
      .extend({ bottom: footer, background: "white" })
      .png()
      .toBuffer();
    const branded = await sharp(colored)
      .composite([{ input: overlay(true) }])
      .removeAlpha()
      .png()
      .toBuffer();
    const unbranded = await sharp(colored)
      .composite([{ input: overlay(false) }])
      .removeAlpha()
      .png()
      .toBuffer();
    const freePhoto = await sharp(branded).jpeg({ quality: 90 }).toBuffer();
    const cleanPhoto = await sharp(unbranded).jpeg({ quality: 90 }).toBuffer();
    for (const size of ["letter", "a4"] as const) {
      buffers[`free-${kind}-${size}.pdf`] = await pdf(freePhoto, size, true);
      buffers[`clean-${kind}-${size}.pdf`] = await pdf(cleanPhoto, size, true);
    }
    buffers[`${kind}-preview.webp`] = await sharp(branded)
      .resize({ width: 900, withoutEnlargement: true })
      .webp({ quality: 88 })
      .toBuffer();
  }
  const manifest: AssetManifest = {
    version,
    width,
    height: height + footer,
    sourceHash: hash(original),
    dpi,
    files: {},
    hashes: {},
  };
  for (const [name, bytes] of Object.entries(buffers)) {
    manifest.files[name] = name;
    manifest.hashes[name] = hash(bytes);
  }
  return { manifest, buffers };
}
