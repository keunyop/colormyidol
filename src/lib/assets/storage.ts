import { S3Client, GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import type { AssetManifest } from "../types";
const s3 = new S3Client({});
function bucket() {
  if (!process.env.AWS_S3_BUCKET) throw new Error("Private AWS S3 bucket is not configured.");
  return process.env.AWS_S3_BUCKET;
}
export async function putPrivate(key: string, bytes: Buffer, contentType: string) {
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket(),
      Key: key,
      Body: bytes,
      ContentType: contentType,
      CacheControl: "private, no-store",
    }),
  );
}
export async function readPrivate(key: string) {
  const result = await s3.send(new GetObjectCommand({ Bucket: bucket(), Key: key }));
  if (!result.Body) throw new Error("Prepared asset is unavailable.");
  return Buffer.from(await result.Body.transformToByteArray());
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
