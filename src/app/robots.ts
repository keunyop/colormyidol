import type { MetadataRoute } from "next";
import { site, canonical } from "@/lib/config";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: site.demo
      ? { userAgent: "*", disallow: "/" }
      : {
          userAgent: "*",
          allow: "/",
          disallow: ["/admin", "/api/admin/", "/api/downloads/", "/print/","/account","/creations/","/api/billing/","/api/creations/"],
        },
    sitemap: site.demo ? undefined : canonical("/sitemap.xml"),
  };
}
