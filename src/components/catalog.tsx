import Link from "next/link";
import type { Artwork, Collection } from "@/lib/types";
import { previewUrl } from "@/lib/catalog";
import { filterHref, type Filters } from "@/lib/search";
import { Icon } from "./icons";
export function ArtCard({ page, priority = false }: { page: Artwork; priority?: boolean }) {
  return (
    <article className="art-card">
      <Link href={`/coloring-pages/${page.slug}`} className="art-link">
        <div className="art-frame">
          <span className={`badge badge-${page.difficulty.toLowerCase()}`}>{page.difficulty}</span>
          <img
            src={previewUrl(page)}
            width="900"
            height="1175"
            alt={`${page.title} — black-and-white ${page.style.toLowerCase()} coloring illustration`}
            loading={priority ? "eager" : "lazy"}
          />
          <span className="card-open" aria-hidden="true">
            <Icon name="arrow" />
          </span>
        </div>
        <div className="card-copy">
          <p className="eyebrow">{page.style}</p>
          <h3>{page.title}</h3>
          <p className="card-bottom">
            Free printable PDF <span aria-hidden="true">↗</span>
          </p>
        </div>
      </Link>
    </article>
  );
}
export function ArtworkGrid({ pages }: { pages: Artwork[] }) {
  return pages.length ? (
    <div className="art-grid">
      {pages.map((page, i) => (
        <ArtCard key={page.id} page={page} priority={i < 4} />
      ))}
    </div>
  ) : (
    <div className="empty-state">
      <Icon name="search" size={36} />
      <h2>No pages found just yet</h2>
      <p>Try a different name, a shorter search, or fewer filters.</p>
      <Link className="button secondary" href="/search">
        Explore all coloring pages
      </Link>
    </div>
  );
}
export function CollectionCard({
  collection,
  count,
  index = 0,
}: {
  collection: Collection;
  count: number;
  index?: number;
}) {
  return (
    <Link
      className={`collection-card collection-${index % 4}`}
      href={`/collections/${collection.slug}`}
    >
      <span className="collection-icon">
        <Icon name={index % 2 ? "star" : "music"} size={28} />
      </span>
      <div>
        <h3>{collection.title}</h3>
        <p>
          {count} {count === 1 ? "coloring page" : "coloring pages"}
        </p>
      </div>
      <Icon name="arrow" />
    </Link>
  );
}
export function Pagination({
  page,
  pages,
  base,
  filters,
}: {
  page: number;
  pages: number;
  base: string;
  filters: Filters;
}) {
  if (pages <= 1 && page === 1) return null;
  return (
    <nav className="pagination" aria-label="Page navigation">
      {page > 1 && (
        <Link href={filterHref(base, filters, { page: String(page - 1) })}>← Previous</Link>
      )}
      {Array.from({ length: Math.min(pages, 100) }, (_, i) => i + 1).map((n) => (
        <Link
          aria-current={page === n ? "page" : undefined}
          key={n}
          href={filterHref(base, filters, { page: String(n) })}
        >
          {n}
        </Link>
      ))}
      {page < pages && (
        <Link href={filterHref(base, filters, { page: String(page + 1) })}>Next →</Link>
      )}
    </nav>
  );
}
export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <Link href="/">Home</Link>
      {items.map((item, i) => (
        <span key={i}>
          <span aria-hidden="true">/</span>
          {item.href ? (
            <Link href={item.href}>{item.label}</Link>
          ) : (
            <span aria-current="page">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
