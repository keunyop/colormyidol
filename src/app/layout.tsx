import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/config";
import { getCatalog } from "@/lib/catalog";
import { Icon } from "@/components/icons";
import "./globals.css";
export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "K-pop & Pop Star Coloring Pages — ColorMyIdol", template: "%s | ColorMyIdol" },
  description: site.tagline,
  openGraph: { siteName: site.name },
  verification: { google: site.verification },
  robots: site.demo ? { index: false, follow: true } : undefined,
};
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { collections } = await getCatalog();
  const categories = new Set(collections.map((c) => c.category));
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        {site.demo && (
          <div className="demo-banner">
            DEVELOPMENT GALLERY{" "}
            <span>Original fictional performers. Real printables, ready to try.</span>
          </div>
        )}
        <header className="site-header">
          <div className="container header-inner">
            <Link href="/" className="wordmark" aria-label="ColorMyIdol home">
              <span className="brand-icon">
                <Icon name="spark" size={25} />
              </span>
              ColorMy<span>Idol</span>
            </Link>
            <nav className="desktop-nav" aria-label="Main navigation">
              <Link href="/search">All coloring pages</Link>
              {categories.has("kpop") && <Link href="/kpop-coloring-pages">K-pop</Link>}
              {categories.has("pop") && <Link href="/pop-star-coloring-pages">Pop stars</Link>}
              <Link href="/printing-guide">Printing guide</Link>
            </nav>
            <Link href="/search" className="header-search" aria-label="Search coloring pages">
              <Icon name="search" />
            </Link>
            <details className="mobile-menu">
              <summary>Menu</summary>
              <nav aria-label="Mobile navigation">
                <Link href="/search">All coloring pages</Link>
                {categories.has("kpop") && <Link href="/kpop-coloring-pages">K-pop</Link>}
                {categories.has("pop") && <Link href="/pop-star-coloring-pages">Pop stars</Link>}
                <Link href="/printing-guide">Printing guide</Link>
                <Link href="/for-parents">For parents</Link>
              </nav>
            </details>
          </div>
        </header>
        <main id="main-content">{children}</main>
        <footer className="site-footer">
          <div className="container footer-top">
            <div>
              <Link href="/" className="wordmark">
                ColorMy<span>Idol</span>
              </Link>
              <p>Color your favorite stars.</p>
              <p className="footer-note">A little creative time, one page at a time.</p>
            </div>
            <div className="footer-links">
              <div>
                <h2>Make something yours</h2>
                <Link href="/search">Explore coloring pages</Link>
                <Link href="/printing-guide">Printing guide</Link>
                <Link href="/for-parents">For parents</Link>
              </div>
              <div>
                <h2>Our studio</h2>
                <Link href="/about">About ColorMyIdol</Link>
                <Link href="/contact">Contact & report a concern</Link>
                <Link href="/copyright">Copyright & permissions</Link>
              </div>
            </div>
          </div>
          <div className="container footer-bottom">
            <span>© {new Date().getFullYear()} ColorMyIdol</span>
            <div>
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
              <Link href="/admin">Studio admin</Link>
            </div>
            <span>Made for music. Made for coloring.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
