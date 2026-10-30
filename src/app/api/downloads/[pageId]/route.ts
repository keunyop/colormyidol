import {
  authorizeDownload,
  consumeLimit,
  countDownload,
  privateHeaders,
  readPublicDerivative,
} from "@/lib/downloads";
import { sizeSchema, uuid, safeFilename } from "@/lib/validation";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request, { params }: { params: Promise<{ pageId: string }> }) {
  const { pageId } = await params;
  const query = new URL(request.url).searchParams;
  const size = sizeSchema.safeParse(query.get("size") || "letter");
  if (
    !uuid.safeParse(pageId).success ||
    !size.success ||
    [...query.keys()].some((k) => !["size", "inline"].includes(k)) ||
    (query.has("inline") && query.get("inline") !== "1")
  )
    return Response.json(
      { error: "Invalid download parameters." },
      { status: 400, headers: privateHeaders },
    );
  try {
    if (!(await consumeLimit(request)))
      return Response.json(
        { error: "Too many requests. Please try again in 10 minutes." },
        { status: 429, headers: { ...privateHeaders, "Retry-After": "600" } },
      );
    const authorized = await authorizeDownload(pageId, size.data);
    if (!authorized)
      return Response.json(
        { error: "This printable is unavailable." },
        { status: 404, headers: privateHeaders },
      );
    await countDownload(pageId, false);
    const bytes = await readPublicDerivative(authorized.page, authorized.name);
    // Recheck after storage I/O so unpublishing wins while an object is being fetched.
    if (!(await authorizeDownload(pageId, size.data)))
      return new Response(null, { status: 404, headers: privateHeaders });
    await countDownload(pageId, true);
    return new Response(new Uint8Array(bytes), {
      headers: {
        ...privateHeaders,
        "Content-Type": "application/pdf",
        "Content-Length": String(bytes.length),
        "Content-Disposition": `${query.get("inline") === "1" ? "inline" : "attachment"}; filename="${safeFilename(authorized.page.slug, size.data)}"`,
      },
    });
  } catch {
    return Response.json(
      { error: "This PDF is temporarily unavailable. Please try again later." },
      { status: 503, headers: privateHeaders },
    );
  }
}
