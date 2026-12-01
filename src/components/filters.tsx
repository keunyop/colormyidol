import { difficulties, styles } from "@/lib/types";
import type { Filters } from "@/lib/search";
import { Icon } from "./icons";
export function SearchForm({
  filters = {},
  compact = false,
}: {
  filters?: Filters;
  compact?: boolean;
}) {
  return (
    <form
      action="/search"
      method="get"
      className={compact ? "search-form compact" : "search-form"}
      role="search"
    >
      {filters.category && <input type="hidden" name="category" value={filters.category} />}
      <div className="search-input">
        <Icon name="search" />
        <label htmlFor={compact ? "home-search" : "catalog-search"} className="sr-only">
          Search coloring pages
        </label>
        <input
          id={compact ? "home-search" : "catalog-search"}
          type="search"
          name="q"
          defaultValue={filters.q}
          maxLength={120}
          placeholder="Search coloring pages"
        />
      </div>
      {!compact && (
        <>
          <label className="filter-label">
            Difficulty
            <select name="difficulty" defaultValue={filters.difficulty || ""}>
              <option value="">All difficulties</option>
              {difficulties.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label className="filter-label">
            Style
            <select name="style" defaultValue={filters.style || ""}>
              <option value="">All styles</option>
              {styles.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        </>
      )}
      <button className="button" type="submit">
        {compact ? "Find a page" : "Apply filters"}
        <Icon name={compact ? "arrow" : "search"} size={18} />
      </button>
    </form>
  );
}
