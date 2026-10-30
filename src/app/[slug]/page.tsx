import { notFound } from "next/navigation";
import Link from "next/link";
import { site } from "@/lib/config";
import { getCatalog } from "@/lib/catalog";
import { ArtworkGrid, Breadcrumbs, CollectionCard, Pagination } from "@/components/catalog";
import { filterCatalog, paginate } from "@/lib/search";
import { metadata } from "@/lib/seo";
const info: Record<string, { title: string; description: string }> = {
  "printing-guide": {
    title: "A happy little guide to printing",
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
      return (
        <>
          <p>
            ColorMyIdol offers printable coloring pages for music fans, including children and
            families. Pick an illustration, choose a paper size, and download a free PDF. You do not
            need an account.
          </p>
          <h2>Choose the page together</h2>
          <p>
            Browse the preview to see whether its style and amount of detail feel right. Difficulty
            means illustration complexity. It is not a claim about health, learning, or development.
          </p>
          <h2>A quiet, simple experience</h2>
          <p>
            There are no public photo uploads, comments, social profiles, newsletter gates, or live
            ads in Phase 1. We do not ask children for their names, birthdays, schools, photos, or
            email addresses.
          </p>
          <h2>What is in a free PDF?</h2>
          <p>
            A single coloring page, correctly sized for US Letter or A4. It includes a small
            flattened ColorMyIdol watermark and any attribution the artwork requires. You can print
            it without waiting for an image to be generated.
          </p>
          <h2>Have a concern?</h2>
          <p>
            A parent or guardian can report a content or rights concern on our{" "}
            <Link href="/contact">contact page</Link>. Please do not include a child’s personal
            information.
          </p>
          {site.demo && (
            <div className="callout">
              This development gallery uses original fictional performers. They are not real K-pop
              idols or pop stars.
            </div>
          )}
        </>
      );
    case "about":
      return (
        <>
          <p>
            ColorMyIdol brings a love of music to a blank sheet of paper. Our idea is simple: find a
            favorite collection, choose the amount of detail you enjoy, and print something you can
            make your own.
          </p>
          <p>
            Our studio prepares illustrations before they appear in the catalog. Every published
            work needs a rights review, a human content review, and ready-to-print files. Clicking
            Download never starts image generation.
          </p>
          <h2>Color your favorite stars.</h2>
          <p>
            Portraits, chibi characters, and stage scenes leave room for an imagined outfit, a new
            palette, or a colorful background. Whether you call it coloring or colouring, the
            creative choices are yours.
          </p>
          {site.demo && (
            <div className="callout">
              You are viewing our development collection of 12 original fictional music-themed
              illustrations. Real artist collections will be added only after suitable rights
              review.
            </div>
          )}
          <h2>The operator</h2>
          <p>{site.operator || "Operator information will be configured before public launch."}</p>
          <Link href="/contact">Get in touch →</Link>
        </>
      );
    case "contact":
      return (
        <>
          <p>
            Parents, guardians, and rights holders can contact the operator about a printable, an
            accessibility issue, or content that should be reviewed.
          </p>
          <div className="callout">
            {site.operator && (
              <p>
                <strong>Operator:</strong> {site.operator}
              </p>
            )}
            {contact}
          </div>
          <h2>Help us find the right page</h2>
          <p>
            Include the page URL, a brief explanation, and the information needed to understand the
            concern. For a rights report, describe the work and your relationship to it. Please do
            not send child names, schools, birthdays, or photographs of children.
          </p>
          <p>
            This page does not submit messages. If a contact email is configured, its link opens
            your email app. A message is sent only when you choose to send it there.
          </p>
          <h2>Printing trouble?</h2>
          <p>
            Check the <Link href="/printing-guide">printing guide</Link> for paper sizing and
            browser PDF tips.
          </p>
        </>
      );
    case "privacy":
      return (
        <>
          <p>
            This notice describes Phase 1 as implemented. The operator is{" "}
            {site.operator || "not yet configured"}. Questions can be directed to {contact}.
          </p>
          <h2>Public browsing</h2>
          <p>
            The public site does not require accounts or collect names, schools, birthdays, selfies,
            email addresses, or precise locations. There are no public upload forms, comments,
            advertising identifiers, marketing pixels, cross-site trackers, session replay, or
            Google Analytics.
          </p>
          <h2>Download security and counters</h2>
          <p>
            The server applies short-term abuse limits. Behind a configured trusted proxy, an IP
            address is transiently used to create a keyed hash that changes daily. Raw IPs are not
            stored in our aggregate counters. Rate-limit entries expire after 10 minutes (login
            limits after 15 minutes); expired entries are deleted on the next security check and
            during worker recovery. If the service is idle, expired records can remain until that
            next cleanup. Without a trusted proxy, a shared bucket is used instead of trusting
            visitor-supplied IP headers.
          </p>
          <p>
            Aggregate daily counters record successful download authorizations and PDF responses
            prepared by the server. They do not identify visitors or prove a completed download or
            print. Counters have no automatic deletion schedule in Phase 1.
          </p>
          <h2>Infrastructure and logs</h2>
          <p>
            The hosting provider and Supabase may process request information, including IP
            addresses, timestamps, authentication events, and technical errors, under their own
            logging and retention settings. The operator must review those settings and publish the
            configured retention before launch. Application code avoids putting source photos,
            permission evidence, credentials, or visitor IP addresses into logs.
          </p>
          <h2>Studio administration</h2>
          <p>
            Only invited administrators can sign in. Supabase Auth uses session cookies for the
            protected studio. Admin email addresses, account identifiers, review history, source
            material, and permission evidence are held privately for content operations. The public
            site does not create visitor accounts.
          </p>
          <h2>Image generation</h2>
          <p>
            When an operator explicitly queues generation, the permitted source image and
            transformation instructions are sent to the configured OpenAI image-editing API. This
            never happens during public downloads. Provider data handling and retention depend on
            the operator’s account and settings; the operator must verify permission for this
            processing and applicable provider terms before enabling it. Private source and job
            records are retained until the operator removes them under an established retention
            process.
          </p>
          <h2>Contact and children</h2>
          <p>
            Email you send is handled by your and the operator’s email providers. Please do not
            include children’s personal information. A parent or guardian can request review or
            deletion of information through the contact route.
          </p>
          <p>
            This document is an implementation description. It is not a claim of automatic legal
            compliance. Operator details, infrastructure retention, and provider settings remain
            launch requirements.
          </p>
        </>
      );
    case "terms":
      return (
        <>
          <p>
            Use ColorMyIdol to browse and print the available coloring pages for personal, family,
            or noncommercial classroom coloring. Keep the small watermark and any required
            attribution intact.
          </p>
          <h2>Respect the artwork</h2>
          <p>
            Do not resell the downloads, claim them as your own, remove required attribution, or
            distribute them as your own catalog. Artist names and marks, where reviewed for use,
            belong to their respective owners. Publication does not imply an endorsement.
          </p>
          <h2>Availability</h2>
          <p>
            Pages may be corrected or withdrawn. Previously downloaded copies cannot be recalled. A
            watermark identifies the free version; it does not prevent every form of copying or
            redistribution.
          </p>
          <h2>Use the service considerately</h2>
          <p>
            Do not bypass access controls, automate abusive downloading, or attempt to access
            private source files. There are no paid subscriptions or public accounts in Phase 1.
          </p>
          <h2>Questions</h2>
          <p>
            Contact the operator through <Link href="/contact">Contact & report a concern</Link>.
            These draft operational terms must be reviewed by the operator before public launch.
          </p>
        </>
      );
    case "copyright":
      return (
        <>
          <p>
            Artwork is published only after recorded rights and content reviews. A fan-art
            disclaimer is not a substitute for permission. Source-photo permission is considered
            separately from recognizable likenesses, names, logos, and trademarks.
          </p>
          <h2>How our studio reviews a work</h2>
          <p>
            The operator records the source and owner, permission or license evidence, permitted
            transformations and distribution, monetization limits, attribution, expiry, territory,
            and a reviewer. The original photo and review evidence remain private.
          </p>
          <p>
            Every illustration is checked for recognizable subject details, anatomy, appropriate
            clothing, usable coloring areas, printable margins, and print quality before it can be
            approved. Required attribution stays in all exports.
          </p>
          <h2>Development artwork</h2>
          <p>
            The included demonstration set contains original fictional music-themed characters and
            scenes. It does not depict or claim to depict real artists. No scraped album covers,
            social-media photographs, competitor art, or official logos are used as seed content.
          </p>
          <h2>Report a concern</h2>
          <p>
            Provide the artwork URL and a concise explanation of the right or work involved via our{" "}
            <Link href="/contact">contact route</Link>. Include enough information to evaluate the
            claim without sending unnecessary personal data.
          </p>
        </>
      );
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
          <p className="eyebrow violet">FIND YOUR VIBE</p>
          <h1>{title}</h1>
          <p>
            {category === "kpop"
              ? "Stage energy, expressive portraits, and tiny chibi performers. Explore a collection, then choose the amount of detail you enjoy."
              : "Acoustic afternoons, studio moments, and a little spotlight magic. Find a scene that sparks your next color palette."}
          </p>
          {site.demo && (
            <p className="demo-note">
              These development collections feature fictional performers, not real celebrities.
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
        <p className="eyebrow violet">THE COLORMYIDOL STUDIO</p>
        <h1>{info[slug].title}</h1>
        <Content slug={slug} />
      </article>
    </div>
  );
}
