import type { MetadataRoute } from "next";
import { site, canonical } from "@/lib/config";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: site.demo
      ? { userAgent: "*", disallow: "/" }
      : {
          userAgent: "*",
          allow: "/",
          disallow: ["/admin", "/api/admin/", "/api/downloads/", "/print/"],
        },
    sitemap: site.demo ? undefined : canonical("/sitemap.xml"),
  };
}
