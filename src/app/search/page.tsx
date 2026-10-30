import Link from "next/link";
import { getCatalog } from "@/lib/catalog";
import { filterCatalog, paginate, type Filters } from "@/lib/search";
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
  for (const key of ["q", "difficulty", "style", "page"] as const)
    if (typeof raw[key] === "string") filters[key] = raw[key];
  const catalog = await getCatalog();
  const result = paginate(filterCatalog(catalog, filters), filters.page);
  return (
    <div className="container page-space">
      <Breadcrumbs items={[{ label: "Coloring pages" }]} />
      <div className="page-heading">
        <p className="eyebrow violet">YOUR NEXT CREATIVE BREAK</p>
        <h1>Find a page that feels like you.</h1>
        <p>Search a name, explore a style, or start with a simpler design.</p>
      </div>
      <SearchForm filters={filters} />
      <div className="results-summary">
        <p>
          <strong>{result.total}</strong> {result.total === 1 ? "coloring page" : "coloring pages"}
          {filters.q && <> for “{filters.q}”</>}
        </p>
        {(filters.q || filters.style || filters.difficulty) && (
          <Link href="/search">Clear filters</Link>
        )}
      </div>
      <ArtworkGrid pages={result.items} />
      <Pagination base="/search" filters={filters} page={result.page} pages={result.pages} />
    </div>
  );
}
