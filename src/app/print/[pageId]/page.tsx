import { notFound } from "next/navigation";
import { accessibleArtwork } from "@/lib/catalog";
import { sizeSchema, uuid } from "@/lib/validation";
import { PrintViewer } from "@/components/print-viewer";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Print your coloring page",
  robots: { index: false, follow: false },
};
export default async function Print({
  params,
  searchParams,
}: {
  params: Promise<{ pageId: string }>;
  searchParams: Promise<{ size?: string; kind?: string }>;
}) {
  const { pageId } = await params;
  const size = sizeSchema.safeParse((await searchParams).size || "letter");
  if (!uuid.safeParse(pageId).success || !size.success) notFound();
  const kind = (await searchParams).kind || "line";
  if (!["line", "original", "colored"].includes(kind)) notFound();
  const p = await accessibleArtwork(pageId);
  if (!p) notFound();
  const version =
    kind === "original"
      ? "Original image"
      : kind === "colored"
        ? "Colored version"
        : "Coloring page";
  return (
    <div className="container page-space">
      <h1>Print: {p.title}</h1>
      <p>
        {version} · {size.data === "letter" ? "US Letter · 8.5 × 11 inches" : "A4 · 210 × 297 mm"}
      </p>
      <PrintViewer
        label={version}
        url={`/api/downloads/${p.id}?size=${size.data}&inline=1&kind=${kind}`}
      />
    </div>
  );
}
