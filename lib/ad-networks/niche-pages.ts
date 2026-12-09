// Which niche pages are published, so other pages link a niche only once its page exists.
import { getPublishedSlugs } from "../pages/registry.ts";
import { adNetworkNiches } from "./niches.ts";

/** Slugs of the niches whose /ad-networks/niches/<slug> page is published. One query. */
export async function publishedNichePages(): Promise<Set<string>> {
  const published = await getPublishedSlugs(
    adNetworkNiches.map((niche) => `ad-networks/niches/${niche.slug}`),
  );
  return new Set(
    adNetworkNiches
      .filter((niche) => published.has(`ad-networks/niches/${niche.slug}`))
      .map((niche) => niche.slug),
  );
}
