import Link from "next/link";
import { getCatalog } from "@/lib/catalog";
import { ArtworkGrid, CollectionCard } from "@/components/catalog";
import { SearchForm } from "@/components/filters";
import { Icon } from "@/components/icons";
import { site } from "@/lib/config";
import { metadata } from "@/lib/seo";
export const dynamic = "force-dynamic";
export const generateMetadata = () => ({
  ...metadata(
    "K-pop & Pop Star Coloring Pages — ColorMyIdol",
    "Find a favorite style, choose your difficulty, and print a free coloring page in US Letter or A4.",
    "/",
  ),
  title: { absolute: "K-pop & Pop Star Coloring Pages — ColorMyIdol" },
});
export default async function Home() {
  const catalog = await getCatalog();
  const easy = catalog.pages.filter((p) => p.difficulty === "Easy").slice(0, 4);
  return (
    <div className="container">
      <section className="home-intro">
        <div>
          <p className="eyebrow violet">
            <Icon name="spark" size={15} /> K-pop & Pop Star Coloring Pages
          </p>
          <h1>
            Your favorite kind of
            <br />
            <span>creative break.</span>
            <span className="title-star" aria-hidden="true">
              ✳
            </span>
          </h1>
          <p className="intro-copy">
            Color your favorite stars. Pick a page, grab your colors,
            <br className="desktop-only" /> and make the spotlight your own.
          </p>
        </div>
        <div className="intro-note">
          <span className="note-star" aria-hidden="true">
            ✧
          </span>
          <p>
            Big imagination.
            <br />A fresh sheet of paper.
            <br />
            <em>That’s all you need.</em>
          </p>
          <span className="note-line" aria-hidden="true">
            ↳
          </span>
        </div>
      </section>
      <SearchForm compact />
      <div className="quick-links">
        <span>A little inspiration:</span>
        <Link href="/search?difficulty=Easy">Easy designs</Link>
        <Link href="/search?style=Chibi">Chibi characters</Link>
        <Link href="/search?style=Portrait">Portraits</Link>
        <Link href="/search?style=Stage+Scene">On stage</Link>
      </div>
      <section className="section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">FRESH FROM THE STUDIO</p>
            <h2>Meet your next coloring page</h2>
          </div>
          <Link className="text-link" href="/search">
            View all pages <Icon name="arrow" size={18} />
          </Link>
        </div>
        {site.demo && (
          <p className="section-note">
            Meet our fictional demo artists — each one is an original character, ready for your
            color palette.
          </p>
        )}
        <ArtworkGrid pages={catalog.pages.slice(0, 8)} />
      </section>
      {catalog.collections.length > 0 && (
        <section className="section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">FIND YOUR VIBE</p>
              <h2>A collection for every mood</h2>
            </div>
          </div>
          <div className="collection-grid">
            {catalog.collections.map((c, i) => (
              <CollectionCard
                key={c.id}
                collection={c}
                index={i}
                count={catalog.pages.filter((p) => p.collectionSlugs.includes(c.slug)).length}
              />
            ))}
          </div>
        </section>
      )}
      <section className="how-strip">
        <div className="how-title">
          <Icon name="spark" size={27} />
          <h2>
            From screen
            <br />
            to sketchbook.
          </h2>
        </div>
        {[
          ["01", "Find your favorite", "A style and difficulty that feels right."],
          ["02", "Print your page", "Free PDFs, sized for US Letter or A4."],
          ["03", "Make it your own", "Pencils, markers, or a brand-new palette."],
        ].map(([n, title, desc]) => (
          <div key={n}>
            <span className="step-number">{n}</span>
            <h3>{title}</h3>
            <p>{desc}</p>
          </div>
        ))}
      </section>
      {easy.length > 0 && (
        <section className="section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">LESS DETAIL, MORE POSSIBILITY</p>
              <h2>Start with something easy</h2>
            </div>
            <Link className="text-link" href="/search?difficulty=Easy">
              All easy pages <Icon name="arrow" size={18} />
            </Link>
          </div>
          <ArtworkGrid pages={easy} />
        </section>
      )}
      <section className="parent-strip">
        <div>
          <p className="eyebrow">A NOTE FOR THE GROWN-UPS</p>
          <h2>Simple to print. Space to create.</h2>
          <p>No account needed. No public uploads. Just a little time away from the screen.</p>
        </div>
        <Link className="button secondary" href="/for-parents">
          For parents <Icon name="arrow" size={18} />
        </Link>
      </section>
    </div>
  );
}
