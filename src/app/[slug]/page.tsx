import { notFound } from "next/navigation";
import Link from "next/link";
import { site } from "@/lib/config";
import { getCatalog } from "@/lib/catalog";
import { ArtworkGrid, Breadcrumbs, CollectionCard, Pagination } from "@/components/catalog";
import { filterCatalog, paginate } from "@/lib/search";
import { metadata } from "@/lib/seo";
const info: Record<string, { title: string; description: string }> = {
  "printing-guide": {
    title: "Your guide to a great print",
    description:
      "Choose US Letter or A4, check your margins, and get a crisp coloring page from your home printer.",
  },
  "for-parents": {
    title: "A little creative space for your family",
    description:
      "How ColorMyIdol works, what we collect, and how to choose a printable for your family.",
  },
  about: {
    title: "Made for music. Made for coloring.",
    description:
      "Meet ColorMyIdol, a small printable coloring-page studio for music fans and their families.",
  },
  contact: {
    title: "Contact & report a concern",
    description: "Contact the operator about a printable, accessibility issue, or content concern.",
  },
  privacy: {
    title: "Privacy, in plain language",
    description:
      "The data used to serve printables, protect the service, and operate the ColorMyIdol studio.",
  },
  terms: {
    title: "Terms of use",
    description: "How to use ColorMyIdol and its free printable coloring pages.",
  },
  copyright: {
    title: "Copyright & permissions",
    description: "Our content review process and how to report a rights concern.",
  },
};
export const dynamic = "force-dynamic";
export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const q = await searchParams;
  if (slug === "kpop-coloring-pages" || slug === "pop-star-coloring-pages")
    return metadata(
      slug === "kpop-coloring-pages" ? "K-pop Coloring Pages" : "Pop Star Coloring Pages",
      "Explore music-inspired printable collections and choose an illustration for your next creative break.",
      `/${slug}${Number(q.page) > 1 ? `?page=${Number(q.page)}` : ""}`,
      undefined,
      Object.keys(q).some((key) => key !== "page"),
    );
  return info[slug] ? metadata(info[slug].title, info[slug].description, `/${slug}`) : {};
}
function Content({ slug }: { slug: string }) {
  const contact = site.email ? (
    <a href={`mailto:${site.email}`}>{site.email}</a>
  ) : (
    <strong>
      The operator has not configured a contact email yet. This development site is not ready for
      public launch.
    </strong>
  );
  switch (slug) {
    case "printing-guide":
      return (
        <>
          <p>
            A great printable starts with the right paper size. Every free design has a US Letter
            and an A4 PDF, with the same illustration and a small ColorMyIdol watermark.
          </p>
          <ol>
            <li>
              <strong>Match your paper.</strong> Choose US Letter (8.5 × 11 inches) or A4 (210 × 297
              mm) on the artwork page.
            </li>
            <li>
              <strong>Download the PDF.</strong> Open it in your browser or your usual PDF viewer.
              If the Print button cannot open a dialog, use “Open PDF” and the viewer’s print
              control.
            </li>
            <li>
              <strong>Check the settings.</strong> Use portrait orientation, one page per sheet, and
              your selected paper size. Try “Actual size” first; use “Fit to printable area” if your
              printer needs wider margins.
            </li>
            <li>
              <strong>Keep it clean.</strong> Turn off optional headers and footers. Grayscale or
              black-and-white printing is usually enough for our line art.
            </li>
            <li>
              <strong>Try one sheet.</strong> Check the outlines and margins before printing
              additional copies. Use paper compatible with your printer, especially for markers.
            </li>
          </ol>
          <h2>Make the colors your own</h2>
          <p>
            Colored pencils work well for small details. Crayons suit broad areas. Put a spare sheet
            underneath if markers bleed through. Start lightly and build the color a little at a
            time.
          </p>
          <h2>Choosing a difficulty</h2>
          <p>
            Easy pages have broader shapes and fewer details. Medium pages add smaller areas.
            Detailed pages offer more intricate outlines. These labels describe artwork complexity,
            not an age recommendation or a developmental measure.
          </p>
          <Link href="/search?difficulty=Easy">Find an easy design →</Link>
        </>
      );
    case "for-parents":
      return <><p>Families can browse and print free coloring pages without an account. Adults should manage photo uploads, account creation and purchases for their family.</p><p>Choose private storage for family photos. Public sharing includes the original image and allows other visitors to download it.</p></>;
    case "about":
      return <><p>Color What You Love. Explore fictional K-pop performers, sports scenes, babies and pets, or turn your own photo into an AI coloring page.</p><p>Our studio samples use AI-generated references. Community artwork is shared by its creators.</p></>;
    case "contact":
      return <><p>For help, billing questions, privacy requests or a copyright report, contact {contact}.</p><p>Include the artwork URL and a short description. Keep payment details and private photos out of email.</p></>;
    case "privacy":
      return <><p>Vercel serves the site. Supabase stores account information, visibility choices, conversion records and point balances. AWS S3 stores the image files and printable versions. The image provider receives your photo and prompt when you request a conversion.</p><p>Private creations appear in your signed-in library. Choosing public sharing makes the original image, colored example and coloring page available to visitors. You can withdraw a public creation from your account. People who already downloaded it can keep their copies.</p><p>Stripe handles payments when billing is enabled. Optional Google Analytics measures visits to gallery pages and Google AdSense serves advertising when enabled. Use Privacy choices to change your selection. We use account cookies, short-lived abuse limits and aggregate download counts to operate the service.</p><p>Contact {contact} about access or deletion.</p></>;
    case "terms":
      return <><p>Use printables for personal coloring. Only upload photos you are entitled to process. For public sharing, make sure you have the necessary rights to distribute the photo and all derived versions.</p><p>Your first completed conversion is free. Each later conversion uses one point unless you have an active subscription. A one-point download unlock covers all versions of that artwork. Active subscriptions include watermark-free downloads. Stripe Checkout shows the price and renewal interval before purchase. Manage renewals from My account.</p></>;
    case "copyright":
      return <><p>Studio samples feature fictional subjects. A photo and the likeness of a person in it can carry separate rights. Transforming an image does not automatically grant permission to publish it.</p><p>Public sharing includes the original photo. Choose private storage if you lack permission to distribute any version. To report a work, send the artwork URL, the right involved and your contact information to {contact}.</p></>;
    default:
      return null;
  }
}
export default async function InfoPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  if (slug === "kpop-coloring-pages" || slug === "pop-star-coloring-pages") {
    const category = slug === "kpop-coloring-pages" ? "kpop" : "pop";
    const catalog = await getCatalog();
    const collections = catalog.collections.filter((c) => c.category === category);
    if (!collections.length) notFound();
    const query = await searchParams;
    const result = paginate(filterCatalog(catalog, { category }), query.page);
    if (result.page > result.pages || (query.page && !/^[1-9]\d{0,3}$/.test(query.page)))
      notFound();
    const title = category === "kpop" ? "K-pop coloring pages" : "Pop star coloring pages";
    return (
      <div className="container page-space">
        <Breadcrumbs items={[{ label: title }]} />
        <div className="page-heading">
          <p className="eyebrow">Pick your world</p>
          <h1>{title}</h1>
          <p>
            {category === "kpop"
              ? "Stage energy, expressive portraits, and tiny chibi performers. Explore a collection, then choose the amount of detail you enjoy."
              : "Acoustic afternoons, studio moments, and a little spotlight magic. Find a scene that sparks your next color palette."}
          </p>
          {site.demo && (
            <p className="demo-note">
              Studio samples use AI-generated reference images.
            </p>
          )}
        </div>
        <div className="collection-grid">
          {collections.map((c, i) => (
            <CollectionCard
              key={c.id}
              collection={c}
              index={i}
              count={catalog.pages.filter((p) => p.collectionSlugs.includes(c.slug)).length}
            />
          ))}
        </div>
        <section className="section">
          <div className="section-heading">
            <h2>Find your next printable</h2>
            <span>{result.total} pages</span>
          </div>
          <ArtworkGrid pages={result.items} />
          <Pagination base={`/${slug}`} filters={{}} page={result.page} pages={result.pages} />
        </section>
        <aside className="advice">
          <h2>Ready for a creative break?</h2>
          <p>
            Each illustration is available in US Letter and A4. Start with broad shapes for an easy
            page, or reach for a sharpened pencil and a detailed portrait.
          </p>
          <Link href="/printing-guide">See our printing tips →</Link>
        </aside>
      </div>
    );
  }
  if (!info[slug]) notFound();
  return (
    <div className="container page-space">
      <Breadcrumbs items={[{ label: slug.replaceAll("-", " ") }]} />
      <article className="prose">
        <p className="eyebrow">The ColorMyIdol studio</p>
        <h1>{info[slug].title}</h1>
        <Content slug={slug} />
      </article>
    </div>
  );
}
