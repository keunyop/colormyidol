import { serviceClient } from "../supabase/service";
import type { AssetManifest } from "../types";
export const PRIVATE_BUCKET = "artwork-private";
export async function putPrivate(key: string, bytes: Buffer, contentType: string) {
  const { error } = await serviceClient()
    .storage.from(PRIVATE_BUCKET)
    .upload(key, bytes, { contentType, upsert: true, cacheControl: "0" });
  if (error) throw new Error(`Private asset upload failed: ${error.message}`);
}
export async function readPrivate(key: string) {
  const { data, error } = await serviceClient().storage.from(PRIVATE_BUCKET).download(key);
  if (error || !data) throw new Error("Prepared asset is unavailable.");
  return Buffer.from(await data.arrayBuffer());
}
export async function storePrepared(
  pageId: string,
  prepared: { manifest: AssetManifest; buffers: Record<string, Buffer> },
) {
  const { manifest, buffers } = prepared;
  for (const [name, bytes] of Object.entries(buffers)) {
    const key = `pages/${pageId}/${manifest.version}/${name}`;
    await putPrivate(
      key,
      bytes,
      name.endsWith("pdf") ? "application/pdf" : name.endsWith("webp") ? "image/webp" : "image/png",
    );
    manifest.files[name] = key;
  }
  return manifest;
}
