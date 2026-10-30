import { requireAdmin, AccessError } from "@/lib/auth";
import { serviceClient } from "@/lib/supabase/service";
import { readPrivate } from "@/lib/assets/storage";
import { privateHeaders } from "@/lib/downloads";
import { uuid } from "@/lib/validation";
export const dynamic = "force-dynamic";
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await params;
    if (!uuid.safeParse(id).success)
      return new Response(null, { status: 400, headers: privateHeaders });
    const asset = new URL(request.url).searchParams.get("asset");
    const files: Record<string, string> = {
      preview: "preview.webp",
      letter: "free-letter.pdf",
      a4: "free-a4.pdf",
      "clean-letter": "clean-letter.pdf",
      "clean-a4": "clean-a4.pdf",
    };
    if (asset !== "source" && (!asset || !files[asset]))
      return new Response(null, { status: 400, headers: privateHeaders });
    const db = serviceClient();
    let key: string | undefined;
    if (asset === "source") {
      const { data } = await db.from("sources").select("source_key").eq("page_id", id).single();
      key = data?.source_key;
    } else {
      const { data: p } = await db.from("pages").select("asset_version").eq("id", id).single();
      const { data } = await db
        .from("asset_versions")
        .select("manifest")
        .eq("page_id", id)
        .eq("version", p?.asset_version || "")
        .single();
      key = data?.manifest.files[files[asset!]];
    }
    if (!key) return new Response(null, { status: 404, headers: privateHeaders });
    const bytes = await readPrivate(key);
    const type = key.endsWith(".pdf")
      ? "application/pdf"
      : key.endsWith("webp")
        ? "image/webp"
        : "image/png";
    return new Response(new Uint8Array(bytes), {
      headers: { ...privateHeaders, "Content-Type": type, "Content-Disposition": "inline" },
    });
  } catch (e) {
    return Response.json(
      { error: e instanceof AccessError ? e.message : "Private preview is unavailable." },
      { status: e instanceof AccessError ? e.status : 503, headers: privateHeaders },
    );
  }
}
