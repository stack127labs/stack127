import type { MetadataRoute } from "next";
import { allNav, sitePages } from "@/lib/navigation";
import { absoluteUrl } from "@/lib/site";

// For now: the pages in the navigation. Moved stack127 pages add their own entries here.
export default function sitemap(): MetadataRoute.Sitemap {
  const hrefs = [
    ...allNav.flatMap((item) => [item.href, ...(item.also ?? [])]),
    ...sitePages.map((page) => page.href),
  ];
  return [...new Set(hrefs)].map((href) => ({ url: absoluteUrl(href) }));
}
