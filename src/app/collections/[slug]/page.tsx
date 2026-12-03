import { notFound } from "next/navigation";
import Link from "next/link";
import { getCatalog, previewUrl } from "@/lib/catalog";
import { filterCatalog, paginate } from "@/lib/search";
import { ArtworkGrid, Breadcrumbs, Pagination } from "@/components/catalog";
import { metadata } from "@/lib/seo";
export const dynamic = "force-dynamic";
export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const c = (await getCatalog()).collections.find((c) => c.slug === slug);
  const q = await searchParams;
  return c
    ? metadata(
        `${c.title} Coloring Pages`,
        c.description,
        `/collections/${slug}${Number(q.page) > 1 ? `?page=${Number(q.page)}` : ""}`,
        undefined,
        Object.keys(q).some((key) => key !== "page"),
      )
    : {};
}
export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const catalog = await getCatalog();
  const collection = catalog.collections.find((c) => c.slug === slug);
  if (!collection) notFound();
  const raw = await searchParams;
  const result = paginate(filterCatalog(catalog, { collection: slug }), raw.page);
  if (result.page > result.pages || (raw.page && !/^[1-9]\d{0,3}$/.test(raw.page))) notFound();
  return (
    <div className="container page-space">
      <Breadcrumbs
        items={[
          {
            label: {
              kpop: "K-pop",
              pop: "Pop stars",
              sports: "Sports",
              babies: "Babies",
              pets: "Pets",
              animals: "Animals",
            }[collection.category],
            href: `/search?category=${collection.category}`,
          },
          { label: collection.title },
        ]}
      />
      <div className="collection-heading">
        <div>
          <p className="eyebrow">
            {result.total} {result.total === 1 ? "printable" : "printables"}
          </p>
          <h1>{collection.title}</h1>
          <p>{collection.description}</p>
        </div>
        {result.items[0] && (
          <img
            className="collection-cover"
            src={previewUrl(result.items[0])}
            width="180"
            height="235"
            alt={`${collection.title} sample coloring illustration`}
          />
        )}
      </div>
      <ArtworkGrid pages={result.items} />
      <Pagination
        base={`/collections/${slug}`}
        filters={{}}
        page={result.page}
        pages={result.pages}
      />
      <aside className="advice">
        <h2>More collections</h2>
        <div className="quick-links">
          {catalog.collections
            .filter((c) => c.slug !== slug)
            .map((c) => (
              <Link href={`/collections/${c.slug}`} key={c.id}>
                {c.title}
              </Link>
            ))}
        </div>
      </aside>
    </div>
  );
}
