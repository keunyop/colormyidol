import "server-only";
import { createHmac } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { site } from "./config";
import { accessibleArtwork } from "./catalog";
import { serviceClient } from "./supabase/service";
import { readPrivate } from "./assets/storage";
import { cleanAccess, currentUser, findCreation } from "./creator";
import { hash } from "./assets/raster";
import type { Artwork, AssetManifest, PageSize } from "./types";

const demoLimits = new Map<string, { hits: number; expires: number }>();
export async function consumeLimit(
  request: Request,
  purpose = "download",
  max = 30,
  seconds = 600,
) {
  const ip =
    process.env.VERCEL === "1"
      ? request.headers.get("x-vercel-forwarded-for")?.split(",")[0]
      : process.env.TRUST_PROXY_IP === "true"
        ? request.headers.get("x-real-ip")
        : "shared-untrusted-proxy";
  const secret = process.env.RATE_LIMIT_SECRET;
  if (!site.demo && (!secret || secret.length < 32))
    throw new Error("Download abuse protection is not configured.");
  const key = createHmac("sha256", secret || "local-demo-only")
    .update(`${purpose}:${Math.floor(Date.now() / 86400000)}:${ip || "unknown"}`)
    .digest("hex");
  if (site.demo) {
    for (const [k, v] of demoLimits) if (v.expires < Date.now()) demoLimits.delete(k);
    const row = demoLimits.get(key) || { hits: 0, expires: Date.now() + seconds * 1000 };
    row.hits++;
    demoLimits.set(key, row);
    return row.hits <= max;
  }
  const { data, error } = await serviceClient().rpc("consume_limit", {
    p_key: key,
    p_max: max,
    p_seconds: seconds,
  });
  if (error) throw new Error("Abuse protection is temporarily unavailable.");
  return data === true;
}
export async function assetManifest(page: Artwork): Promise<AssetManifest> {
  if (site.demo)
    return JSON.parse(
      await readFile(
        path.join(process.cwd(), ".data/studio", page.id, page.asset_version, "manifest.json"),
        "utf8",
      ),
    );
  if (page.creation) {
    const row = await findCreation(page.id, (await currentUser())?.id);
    if (!row) throw new Error("Unavailable creation.");
    return row.manifest as AssetManifest;
  }
  const { data, error } = await serviceClient()
    .from("asset_versions")
    .select("manifest")
    .eq("page_id", page.id)
    .eq("version", page.asset_version)
    .single();
  if (error || !data) throw new Error("Prepared exports are unavailable.");
  return data.manifest as AssetManifest;
}
export async function readPublicDerivative(page: Artwork, name: string) {
  if (
    !/^(preview\.webp|colored-preview\.webp|original-preview\.webp|og\.png|free-(?:(?:original|colored)-)?(?:a4|letter)\.pdf)$/.test(
      name,
    )
  )
    throw new Error("Private asset access is denied.");
  return readDerivative(page, name);
}
async function readDerivative(page: Artwork, name: string) {
  const manifest = await assetManifest(page);
  if (!manifest.files[name]) throw new Error("Version unavailable.");
  const bytes = site.demo
    ? await readFile(path.join(process.cwd(), ".data/studio", page.id, page.asset_version, name))
    : await readPrivate(manifest.files[name]);
  if (hash(bytes) !== manifest.hashes[name])
    throw new Error("The prepared asset failed its integrity check.");
  return bytes;
}
export async function countDownload(id: string, prepared: boolean) {
  if (site.demo) return;
  const { error } = await serviceClient().rpc("count_download", {
    p_page: id,
    p_prepared: prepared,
  });
  // Aggregate analytics must not block a guest's printable. No visitor identifiers logged.
  if (error) console.warn("Aggregate download counter unavailable.");
}
export async function authorizeDownload(id: string, size: PageSize, kind = "line") {
  const page = await accessibleArtwork(id);
  if (
    !page ||
    !["line", "colored", "original"].includes(kind) ||
    (kind === "colored" && !page.hasColoredPreview) ||
    (kind === "original" && !page.hasOriginalPreview)
  )
    return null;
  const user = await currentUser();
  const access = user && (await cleanAccess(user.id, id));
  const name =
    [access ? "clean" : "free", ...(kind === "line" ? [] : [kind]), size].join("-") + ".pdf";
  return { page, name, read: () => readDerivative(page, name) };
}
export const privateHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "X-Content-Type-Options": "nosniff",
};
