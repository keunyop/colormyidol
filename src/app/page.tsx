import { brand } from "@/lib/config";
import { currentUser } from "@/lib/creator";
import Link from "next/link";
import { getCatalog } from "@/lib/catalog";
import { ArtworkGrid } from "@/components/catalog";
import { PhotoUploader } from "@/components/photo-uploader";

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
      <header className="gallery-intro">
        <h1>
          Color What <span>You Love.</span>
        </h1>
        {catalog.pages.length > 0 && (
          <p>Pick a design, choose a version, and print for free. No account needed.</p>
        )}
      </header>
      <section className="discover-section" id="gallery" aria-labelledby="gallery-title">
        {catalog.pages.length > 0 && (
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
            <Link className="text-link" href="/search">
              Search &amp; filters
            </Link>
          </div>
        )}

        <div className="discover-heading">
          <h2 id="gallery-title">
            {catalog.pages.length && filters.q ? `Results for “${filters.q}”` : "Coloring pages"}
          </h2>
          {catalog.pages.length > 0 && (
            <span>
              {pages.length} {pages.length === 1 ? "page" : "pages"}
            </span>
          )}
          {catalog.pages.length > 0 && filters.q && (
            <Link className="clear-search" href={filterHref("/", filters, { q: "" }) + "#gallery"}>
              Clear search
            </Link>
          )}
        </div>
        <ArtworkGrid pages={pages} catalogEmpty={!catalog.pages.length} />
      </section>
      <section className="upload-hero" id="upload" aria-labelledby="upload-title">
        <div className="upload-intro">
          <h2 id="upload-title">Turn a photo into a coloring page</h2>
          <p>
            Your original and both versions stay in your library unless you choose to share them.
          </p>
        </div>
        <PhotoUploader signedIn={Boolean(user)} />
      </section>
    </div>
  );
}
