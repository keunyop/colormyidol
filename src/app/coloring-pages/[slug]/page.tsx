import { notFound } from "next/navigation";
import Link from "next/link";
import { getArtwork, getCatalog, previewUrl } from "@/lib/catalog";
import { ArtworkGrid, Breadcrumbs } from "@/components/catalog";
import { DownloadActions } from "@/components/download-actions";
import { canonical, site } from "@/lib/config";
import { metadata, jsonLd } from "@/lib/seo";
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getArtwork((await params).slug);
  return p
    ? metadata(
        `${p.title} Coloring Page`,
        p.description,
        `/coloring-pages/${p.slug}`,
        previewUrl(p, true),
      )
    : {};
}
export default async function Detail({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getArtwork((await params).slug);
  if (!p) notFound();
  const catalog = await getCatalog();
  const collection = catalog.collections.find((c) => p.collectionSlugs.includes(c.slug));
  const related = catalog.pages
    .filter((x) => x.id !== p.id)
    .sort((a, b) => Number(b.style === p.style) - Number(a.style === p.style))
    .slice(0, 4);
  return (
    <div className="container page-space">
      <Breadcrumbs
        items={[
          {
            label: collection?.title || "Coloring pages",
            href: collection ? `/collections/${collection.slug}` : "/search",
          },
          { label: p.title },
        ]}
      />
      <div className="detail-grid">
        <div className="detail-art">
          <img
            src={previewUrl(p)}
            width="900"
            height="1175"
            alt={`${p.title}: printable black-and-white ${p.style.toLowerCase()} line art with a small ColorMyIdol watermark`}
          />
          <span>Preview · Your PDF includes the full illustration</span>
        </div>
        <div className="detail-info">
          <p className="eyebrow violet">A LITTLE CREATIVE TIME</p>
          <h1>{p.title}</h1>
          <div className="detail-badges">
            <span className={`badge badge-${p.difficulty.toLowerCase()}`}>{p.difficulty}</span>
            <span className="tag">{p.style}</span>
          </div>
          <p className="detail-description">{p.description}</p>
          {site.demo && (
            <p className="demo-note">Original fictional character · Development demo artwork</p>
          )}
          <DownloadActions id={p.id} slug={p.slug} />
          {p.attribution && <p className="fine-print">Artwork attribution: {p.attribution}</p>}
          <div className="small-tip">
            <strong>A little color inspiration</strong>
            <p>
              {p.difficulty === "Easy"
                ? "Start with the big shapes. Try two favorite colors and leave some white space for contrast."
                : p.difficulty === "Detailed"
                  ? "Sharpen your colored pencils for the smaller shapes. Work from light to dark, one detail at a time."
                  : "Choose a few colors for the outfit, then add a contrasting accent to the background."}
            </p>
          </div>
        </div>
      </div>
      <section className="advice detail-advice">
        <div>
          <h2>A great print, every time</h2>
          <p>
            Select the paper size that matches your printer. Use portrait orientation and “Fit to
            printable area” if your printer adds margins. Turn off browser headers and footers when
            offered.
          </p>
          <Link href="/printing-guide">Read the printing guide →</Link>
        </div>
        <div>
          <h2>Make room for your own ideas</h2>
          <p>
            Try a new outfit palette, color the background softly, or leave it white. Difficulty
            describes the amount of detail in the drawing. Choose whatever feels enjoyable.
          </p>
          <Link href="/for-parents">A note for parents →</Link>
        </div>
      </section>
      <section className="section">
        <div className="section-heading">
          <h2>Keep the creativity going</h2>
          <Link className="text-link" href="/search">
            Explore all pages →
          </Link>
        </div>
        <ArtworkGrid pages={related} />
      </section>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "CreativeWork",
                name: p.title,
                description: p.description,
                url: canonical(`/coloring-pages/${p.slug}`),
                isAccessibleForFree: true,
                inLanguage: "en-US",
                image: {
                  "@type": "ImageObject",
                  contentUrl: canonical(previewUrl(p)),
                  caption: p.title,
                },
              },
              {
                "@type": "BreadcrumbList",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "Home", item: site.url },
                  {
                    "@type": "ListItem",
                    position: 2,
                    name: p.title,
                    item: canonical(`/coloring-pages/${p.slug}`),
                  },
                ],
              },
            ],
          }),
        }}
      />
    </div>
  );
}
