import { getCatalog, previewUrl } from "@/lib/catalog";
import { canonical, site } from "@/lib/config";
export const dynamic = "force-dynamic";
const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!,
  );
export async function GET() {
  const catalog = await getCatalog();
  const urls: string[] = [];
  if (!site.demo) {
    for (const p of [
      "/",
      "/printing-guide",
      "/for-parents",
      "/about",
      "/contact",
      "/privacy",
      "/terms",
      "/copyright",
    ])
      urls.push(`<url><loc>${escape(canonical(p))}</loc></url>`);
    for (const category of new Set(catalog.collections.map((c) => c.category).filter(c=>c==="kpop"||c==="pop")))
      urls.push(
        `<url><loc>${canonical(category === "kpop" ? "/kpop-coloring-pages" : "/pop-star-coloring-pages")}</loc></url>`,
      );
    for (const c of catalog.collections)
      urls.push(`<url><loc>${escape(canonical(`/collections/${c.slug}`))}</loc></url>`);
    for (const p of catalog.pages)
      urls.push(
        `<url><loc>${escape(canonical(`/coloring-pages/${p.slug}`))}</loc><image:image><image:loc>${escape(canonical(previewUrl(p)))}</image:loc></image:image></url>`,
      );
  }
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${urls.join("")}</urlset>`,
    { headers: { "Content-Type": "application/xml", "Cache-Control": "no-store" } },
  );
}
