import Link from "next/link";
import { getCatalog } from "@/lib/catalog";
import { filterCatalog, filterHref, paginate, type Filters } from "@/lib/search";
import { ArtworkGrid, Breadcrumbs, Pagination } from "@/components/catalog";
import { SearchForm } from "@/components/filters";
import { metadata } from "@/lib/seo";
export const dynamic = "force-dynamic";
export const generateMetadata = () =>
  metadata(
    "Find your next coloring page",
    "Browse printable art by name, difficulty, and illustration style.",
    "/search",
    undefined,
    true,
  );
export default async function Search({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const filters: Filters = {};
  for (const key of ["q", "difficulty", "style", "category", "page"] as const)
    if (typeof raw[key] === "string") filters[key] = raw[key];
  const catalog = await getCatalog();
  const result = paginate(filterCatalog(catalog, filters), filters.page);
  return (
    <div className="container page-space image-results-page">
      <Breadcrumbs items={[{ label: "Coloring pages" }]} />
      <div className="page-heading">
        <h1>Coloring pages</h1>
      </div>
      <SearchForm key={JSON.stringify(filters)} filters={filters} />
      {(filters.q || filters.style || filters.difficulty || filters.category) && (
        <nav className="active-filters" aria-label="Active filters">
          <span>Selected</span>
          {(["q", "style", "difficulty", "category"] as const).map((key) =>
            filters[key] ? (
              <Link
                key={key}
                href={filterHref("/search", filters, { [key]: "", page: "" })}
                aria-label={`Remove ${key === "q" ? "search" : key} filter: ${filters[key]}`}
              >
                {filters[key]} <span aria-hidden="true">×</span>
              </Link>
            ) : null,
          )}
        </nav>
      )}
      <div className="results-summary">
        <p>
          <strong>{result.total}</strong> {result.total === 1 ? "coloring page" : "coloring pages"}
          {filters.q && <> for “{filters.q}”</>}
        </p>
        {(filters.q || filters.style || filters.difficulty || filters.category) && (
          <Link href="/search">Clear filters</Link>
        )}
      </div>
      <ArtworkGrid pages={result.items} />
      <Pagination base="/search" filters={filters} page={result.page} pages={result.pages} />
    </div>
  );
}
