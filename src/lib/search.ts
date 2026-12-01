import type { Artwork, Catalog } from "./types";
export type Filters = {
  q?: string;
  difficulty?: string;
  style?: string;
  collection?: string;
  category?: string;
  page?: string;
};
const normalize = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export function filterCatalog(catalog: Catalog, filters: Filters): Artwork[] {
  const terms = normalize((filters.q || "").slice(0, 120))
    .split(/\s+/)
    .filter(Boolean);
  return catalog.pages.filter((p) => {
    if (p.status !== "published") return false;
    if (filters.difficulty && p.difficulty !== filters.difficulty) return false;
    if (filters.style && p.style !== filters.style) return false;
    if (filters.collection && !p.collectionSlugs.includes(filters.collection)) return false;
    const collections = catalog.collections.filter((c) => p.collectionSlugs.includes(c.slug));
    if (filters.category && !collections.some((c) => c.category === filters.category || (filters.category === "pets" && c.category === "animals"))) return false;
    const haystack = normalize(
      [
        p.title,
        p.description,
        p.member,
        ...p.tags,
        ...p.aliases,
        ...collections.flatMap((c) => [c.title, ...c.aliases]),
      ].join(" "),
    );
    return terms.every((term) => haystack.includes(term));
  });
}
export function paginate<T>(items: T[], rawPage?: string, size = 8) {
  const page = /^\d{1,4}$/.test(rawPage || "") ? Math.max(1, Number(rawPage)) : 1;
  return {
    items: items.slice((page - 1) * size, page * size),
    page,
    pages: Math.max(1, Math.ceil(items.length / size)),
    total: items.length,
  };
}
export function filterHref(base: string, filters: Filters, changes: Filters) {
  const q = new URLSearchParams();
  Object.entries({ ...filters, ...changes }).forEach(([k, v]) => {
    if (v) q.set(k, v);
  });
  return `${base}${q.size ? `?${q}` : ""}`;
}
