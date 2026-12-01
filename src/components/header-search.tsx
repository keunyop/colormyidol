"use client";

import { useSearchParams } from "next/navigation";
import { Icon } from "./icons";

export function HeaderSearch() {
  const params = useSearchParams();
  const query = params.get("q") ?? "";
  const category = params.get("category");
  return (
    <form action="/#gallery" className="header-search-form" role="search">
      <label className="sr-only" htmlFor="star-search">
        Search coloring pages
      </label>
      <input
        id="star-search"
        name="q"
        type="search"
        placeholder="Search coloring pages"
        maxLength={120}
        defaultValue={query}
        key={query}
      />
      {category && ["kpop", "sports", "babies", "pets", "animals"].includes(category) && (
        <input type="hidden" name="category" value={category} />
      )}
      <button type="submit" aria-label="Search">
        <Icon name="search" size={21} />
      </button>
    </form>
  );
}
