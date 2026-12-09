import type { MetadataRoute } from "next";
import { allNav } from "@/lib/navigation";
import { absoluteUrl } from "@/lib/site";

// For now: the pages in the navigation. Moved stack127 pages add their own entries here.
export default function sitemap(): MetadataRoute.Sitemap {
  return allNav
    .flatMap((item) => [item.href, ...(item.also ?? [])])
    .map((href) => ({ url: absoluteUrl(href) }));
}
