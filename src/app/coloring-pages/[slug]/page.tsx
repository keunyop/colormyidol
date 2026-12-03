import { notFound } from "next/navigation";
import Link from "next/link";
import { getArtwork, getCatalog, previewUrl } from "@/lib/catalog";
import { ArtworkGrid, Breadcrumbs } from "@/components/catalog";
import { DetailArtworkPreview } from "@/components/artwork-preview";
import { currentUser, cleanAccess } from "@/lib/creator";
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
export default async function Detail({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ version?: string }>;
}) {
  const p = await getArtwork((await params).slug);
  if (!p) notFound();
  const catalog = await getCatalog();
  const user = await currentUser();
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
        <div className="detail-info">
          <h1>{p.title}</h1>
          <div className="detail-badges">
            <span className={`badge badge-${p.difficulty.toLowerCase()}`}>{p.difficulty}</span>
            <span className="tag">{p.style}</span>
          </div>
          <p className="detail-description">{p.description}</p>

          <Link className="text-link" href="/printing-guide">
            Printing guide
          </Link>
          {p.sourceCredit ? (
            <details className="photo-credits">
              <summary>Photo credits</summary>
              <p>Photo by {p.sourceCredit.author}. Adapted into line art.</p>
              <p>
                <a href={p.sourceCredit.url} target="_blank" rel="noreferrer">
                  Original photo
                </a>
                {" · "}
                <a href={p.sourceCredit.licenseUrl} target="_blank" rel="noreferrer">
                  {p.sourceCredit.license}
                </a>
              </p>
            </details>
          ) : p.attribution ? (
            <p className="fine-print">{p.attribution}</p>
          ) : null}
        </div>
        <DetailArtworkPreview
          initialVersion={(await searchParams).version}
          id={p.id}
          slug={p.slug}
          signedIn={!!user}
          clean={!!user && (await cleanAccess(user.id, p.id))}
          originalUrl={p.hasOriginalPreview ? previewUrl(p) + "&format=original" : undefined}
          title={p.title}
          lineUrl={previewUrl(p)}
          coloredUrl={p.hasColoredPreview ? previewUrl(p) + "&format=colored" : undefined}
          width={p.previewWidth ?? 900}
          height={p.previewHeight ?? 1175}
        />
      </div>
      {related.length > 0 && (
        <section className="section">
          <div className="section-heading">
            <h2>More coloring pages</h2>
            <Link className="text-link" href="/search">
              Explore all pages →
            </Link>
          </div>
          <ArtworkGrid pages={related} />
        </section>
      )}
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
