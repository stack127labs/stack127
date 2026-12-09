// Which niche pages exist, so other pages, search and the sitemap list a niche only once its
// page is live.
import { getPublishedSlugs } from "../pages/registry.ts";
import { adNetworkNiches } from "./niches.ts";
import { getAdNetworkNichesPageData } from "./niches-page.ts";

/** Slugs of the niches whose /ad-networks/niches/<slug> page is published and passes the page's
 * data gate (the same niche list the page reads), so none of them is a 404. */
export async function publishedNichePages(): Promise<Set<string>> {
  const [published, data] = await Promise.all([
    getPublishedSlugs(adNetworkNiches.map((niche) => `ad-networks/niches/${niche.slug}`)),
    getAdNetworkNichesPageData(),
  ]);
  const ready = new Set(data.niches.map((niche) => niche.slug));
  return new Set(
    adNetworkNiches
      .filter((niche) => ready.has(niche.slug) && published.has(`ad-networks/niches/${niche.slug}`))
      .map((niche) => niche.slug),
  );
}
