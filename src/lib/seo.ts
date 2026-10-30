import type { Metadata } from "next";
import { canonical, site } from "./config";
export function metadata(
  title: string,
  description: string,
  path: string,
  image?: string,
  noindex = false,
): Metadata {
  return {
    title,
    description,
    alternates: { canonical: canonical(path) },
    robots: site.demo || noindex ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      title,
      description,
      siteName: site.name,
      type: "website",
      url: canonical(path),
      locale: "en_US",
      ...(image
        ? { images: [{ url: canonical(image), width: 1200, height: 630, alt: title }] }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(image ? { images: [canonical(image)] } : {}),
    },
  };
}
export function jsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
