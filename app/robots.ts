import type { MetadataRoute } from "next";
import { absoluteUrl, siteIndexing } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  if (!siteIndexing) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
