import sharp from "sharp";
import { createHash } from "node:crypto";
export const MAX_UPLOAD = 4 * 1024 * 1024;
export const hash = (data: Buffer | string) => createHash("sha256").update(data).digest("hex");
export function rasterSignature(buffer: Buffer): "png" | "jpeg" | "webp" | null {
  if (buffer.length < 12) return null;
  if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "png";
  if (buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255) return "jpeg";
  if (buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP")
    return "webp";
  return null;
}
export async function sanitizeRaster(buffer: Buffer, maxBytes = MAX_UPLOAD) {
  if (buffer.length > maxBytes || !rasterSignature(buffer))
    throw new Error(
      "Use a JPEG, PNG, or WebP file within the upload limit. SVG files are not accepted.",
    );
  const image = sharp(buffer, { limitInputPixels: 40_000_000, failOn: "warning" });
  const meta = await image.metadata();
  if (
    !meta.width ||
    !meta.height ||
    meta.width < 512 ||
    meta.height < 512 ||
    meta.width > 10000 ||
    meta.height > 10000 ||
    (meta.pages || 1) > 1
  )
    throw new Error(
      "Use a single image between 512 and 10,000 pixels per side (maximum 40 megapixels).",
    );
  // Re-encode, orient before dropping metadata, flatten transparency. No withMetadata().
  const png = await image
    .rotate()
    .flatten({ background: "#fff" })
    .toColourspace("srgb")
    .png()
    .toBuffer();
  const dimensions = await sharp(png).metadata();
  return { png, width: dimensions.width!, height: dimensions.height!, inputHash: hash(png) };
}
