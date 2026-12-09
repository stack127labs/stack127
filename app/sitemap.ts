import type { MetadataRoute } from "next";
import { listAdNetworks } from "@/lib/ad-networks/networks";
import { publishedNichePages } from "@/lib/ad-networks/niche-pages";
import { allNav, sitePages } from "@/lib/navigation";
import { getSitemapPages } from "@/lib/pages/registry";
import { absoluteUrl } from "@/lib/site";

/** stack127 pages moved over so far. Listed only while the registry has them published and indexable. */
async function movedSlugs() {
  const [networks, niches] = await Promise.all([listAdNetworks(), publishedNichePages()]);
  return [
    "ad-networks",
    ...networks.map((network) => `ad-networks/${network.slug}`),
    "ad-networks/niches",
    ...[...niches].map((niche) => `ad-networks/niches/${niche}`),
    "ad-networks/stats",
    "ad-network-checker",
  ];
}

// The pages in the navigation, plus moved stack127 pages with their registry update date.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const registrySlugs = await movedSlugs();
  const registry = await getSitemapPages(registrySlugs);
  const entries = new Map<string, MetadataRoute.Sitemap[number]>();
  for (const href of [
    ...allNav.flatMap((item) => [item.href, ...(item.also ?? [])]),
    ...sitePages.map((page) => page.href),
  ]) {
    if (!registrySlugs.includes(href.slice(1))) entries.set(href, { url: absoluteUrl(href) });
  }
  for (const page of registry) {
    const href = `/${page.slug}`;
    entries.set(href, { url: absoluteUrl(href), lastModified: page.updated_at });
  }
  return [...entries.values()];
}
