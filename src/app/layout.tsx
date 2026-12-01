import type { Metadata } from "next";
import Link from "next/link";
import localFont from "next/font/local";
import { site } from "@/lib/config";
import { GoogleServices } from "@/components/google-services";
import { SiteNavigation } from "@/components/site-navigation";
import "./globals.css";
import "./discover.css";
const bricolage = localFont({
  src: "./fonts/bricolage-grotesque-latin.woff2",
  variable: "--font-bricolage",
  weight: "400 600",
  display: "swap",
});
export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.seoTitle, template: "%s | ColorMyIdol" },
  description: site.tagline,
  openGraph: { siteName: site.name },
  verification: { google: site.verification },
  robots: site.demo ? { index: false, follow: true } : undefined,
};
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={bricolage.variable}>
      <body>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <header className="site-header">
          <div className="container header-inner">
            <Link href="/" className="wordmark" aria-label="ColorMyIdol home">
              ColorMy<span>Idol</span>
            </Link>
            <SiteNavigation />
          </div>
        </header>
        <main id="main-content">{children}</main>
        {!site.demo && (
          <GoogleServices
            ga={
              /^G-[A-Z0-9]+$/.test(process.env.GA4_MEASUREMENT_ID || "")
                ? process.env.GA4_MEASUREMENT_ID
                : undefined
            }
            publisher={site.features.ads ? process.env.ADSENSE_CLIENT_ID : undefined}
            slot={site.features.ads ? process.env.ADSENSE_SLOT_ID : undefined}
          />
        )}
        <footer className="simple-footer">
          <div className="container simple-footer-inner">
            <span>© {new Date().getFullYear()} ColorMyIdol</span>
            <nav aria-label="Footer">
              <Link href="/printing-guide">Printing guide</Link>
              <Link href="/for-parents">For parents</Link>
              <Link href="/copyright">Copyright</Link>
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
              <Link href="/contact">Contact</Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
