import { accessibleArtwork } from "@/lib/catalog";
import { readPublicDerivative } from "@/lib/downloads";
import { uuid } from "@/lib/validation";
import { site } from "@/lib/config";
export const dynamic = "force-dynamic";
export async function GET(request: Request, { params }: { params: Promise<{ pageId: string }> }) {
  const { pageId } = await params;
  if (!uuid.safeParse(pageId).success) return new Response(null, { status: 404 });
  const query = new URL(request.url).searchParams;
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    ...(site.demo ? { "X-Robots-Tag": "noindex, nofollow" } : {}),
  };
  if (
    [...query.keys()].some((k) => !["v", "format"].includes(k)) ||
    (query.has("format") && !["og", "colored", "original"].includes(query.get("format")!))
  )
    return new Response(null, { status: 400, headers });
  const page = await accessibleArtwork(pageId);
  if (!page || (query.has("v") && query.get("v") !== page.asset_version))
    return new Response(null, { status: 404, headers });
  try {
    const og = query.get("format") === "og";
    const original = query.get("format") === "original";
    if (original && !page.hasOriginalPreview) return new Response(null, { status: 404, headers });
    const colored = query.get("format") === "colored";
    if (colored && !page.hasColoredPreview) return new Response(null, { status: 404, headers });
    const bytes = await readPublicDerivative(
      page,
      og
        ? "og.png"
        : original
          ? "original-preview.webp"
          : colored
            ? "colored-preview.webp"
            : "preview.webp",
    );
    if (!(await accessibleArtwork(pageId))) return new Response(null, { status: 404, headers });
    return new Response(new Uint8Array(bytes), {
      headers: { ...headers, "Content-Type": og ? "image/png" : "image/webp" },
    });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
