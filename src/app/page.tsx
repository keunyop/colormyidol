import { brand } from "@/lib/config";
import { currentUser } from "@/lib/creator";
import Link from "next/link";
import { getCatalog } from "@/lib/catalog";
import { ArtworkGrid } from "@/components/catalog";
import { PhotoUploader } from "@/components/photo-uploader";

import { Icon } from "@/components/icons";
import { filterCatalog, filterHref, type Filters } from "@/lib/search";
import { metadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const generateMetadata = () => ({
  ...metadata(
    brand.seoTitle,
    "Turn your photo into a coloring page or print K-pop and sports inspired designs, cute babies and pets.",
    "/",
  ),
  title: { absolute: brand.seoTitle },
});

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [catalog, raw, user] = await Promise.all([getCatalog(), searchParams, currentUser()]);
  const filters: Filters = {
    q: typeof raw.q === "string" ? raw.q.slice(0, 120) : "",
    category:
      typeof raw.category === "string" &&
      ["kpop", "sports", "babies", "pets", "animals"].includes(raw.category)
        ? raw.category
        : "",
  };
  const pages = filterCatalog(catalog, filters);
  return (
    <div className="container simple-home">
      <div className="discover-controls">
        <nav className="category-tabs" aria-label="Coloring page categories">
          {[
            ["", "All"],
            ["kpop", "K-pop"],
            ["sports", "Sports"],
            ["babies", "Babies"],
            ["pets", "Pets & animals"],
          ].map(([category, label]) => (
            <Link
              key={label}
              href={filterHref("/", filters, { category }) + "#gallery"}
              aria-current={filters.category === category ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        <span className="format-note">
          <Icon name="download" size={15} /> Free printable PDFs
        </span>
      </div>
      <section className="upload-hero" id="upload" aria-labelledby="upload-title">
        <div className="upload-intro">
          <span className="coming-soon">AI Photo to Coloring Page</span>
          <h1 id="upload-title">
            Color What
            <br />
            <span>You Love.</span>
          </h1>
        </div>
        <PhotoUploader signedIn={Boolean(user)} />
      </section>
      <section className="discover-section" id="gallery" aria-labelledby="gallery-title">
        <div className="discover-heading">
          <h2 id="gallery-title">{filters.q ? `Results for “${filters.q}”` : "Coloring pages"}</h2>
          <span>
            {pages.length} {pages.length === 1 ? "page" : "pages"}
          </span>
          {filters.q && (
            <Link className="clear-search" href={filterHref("/", filters, { q: "" }) + "#gallery"}>
              Clear search
            </Link>
          )}
        </div>
        <ArtworkGrid pages={pages} />
      </section>
    </div>
  );
}
