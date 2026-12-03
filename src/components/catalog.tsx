import Link from "next/link";
import { ArtworkCardPreview } from "./artwork-preview";
import type { Artwork, Collection } from "@/lib/types";
import { previewUrl } from "@/lib/catalog";
import { filterHref, type Filters } from "@/lib/search";
import { Icon } from "./icons";
export function ArtCard({ page, priority = false }: { page: Artwork; priority?: boolean }) {
  return (
    <ArtworkCardPreview
      title={page.title}
      slug={page.slug}
      difficulty={page.difficulty}
      lineUrl={previewUrl(page)}
      coloredUrl={page.hasColoredPreview ? previewUrl(page) + "&format=colored" : undefined}
      originalUrl={page.hasOriginalPreview ? previewUrl(page) + "&format=original" : undefined}
      width={page.previewWidth ?? 900}
      height={page.previewHeight ?? 1175}
      priority={priority}
    />
  );
}

export function ArtworkGrid({
  pages,
  catalogEmpty = false,
}: {
  pages: Artwork[];
  catalogEmpty?: boolean;
}) {
  return pages.length ? (
    <div className="image-grid">
      {pages.map((page, i) => (
        <ArtCard key={page.id} page={page} priority={i < 4} />
      ))}
    </div>
  ) : (
    <div className="empty-state">
      <h2>
        {catalogEmpty
          ? "The gallery is waiting for its first page"
          : "No pages match this selection"}
      </h2>
      <p>
        {catalogEmpty
          ? "Published coloring pages will appear here. You can also start with your own photo."
          : "Try a broader search or browse the full catalog."}
      </p>
      <Link className="button secondary" href={catalogEmpty ? "/#upload" : "/search"}>
        {catalogEmpty ? "Start with a photo" : "Explore all coloring pages"}
      </Link>
    </div>
  );
}
export function CollectionCard({
  collection,
  count,
  index = 0,
  preview,
}: {
  collection: Collection;
  count: number;
  index?: number;
  preview?: Artwork;
}) {
  return (
    <Link
      className={`collection-card collection-${index % 4}`}
      href={`/collections/${collection.slug}`}
    >
      {preview ? (
        <img
          className="collection-preview"
          src={previewUrl(preview)}
          alt=""
          width={72}
          height={92}
          loading="lazy"
        />
      ) : (
        <span className="collection-number" aria-hidden="true">
          {String(index + 1).padStart(2, "0")}
        </span>
      )}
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
