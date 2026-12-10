// Site search entries for the ad network pages: one per network page and niche page that is
// built, plus the niche index and the stats page. Read on the server (at build time for the static
// pages) and passed to the search dialog as props.
import { getPublishedSlugs } from "../pages/registry.ts";
import type { SearchEntry } from "../search.ts";
import { listAdNetworks } from "./networks.ts";
import { publishedNichePages } from "./niche-pages.ts";
import { adNetworkNiches } from "./niches.ts";

export async function adNetworkSearchEntries(): Promise<SearchEntry[]> {
  // The same checks the pages make: a published network or niche, and its published directory row.
  const [networks, niches] = await Promise.all([listAdNetworks(), publishedNichePages()]);
  const nicheSlugs = adNetworkNiches
    .filter((niche) => niches.has(niche.slug))
    .map((niche) => `ad-networks/niches/${niche.slug}`);
  const published = await getPublishedSlugs([
    ...networks.map((network) => `ad-networks/${network.slug}`),
    "ad-networks/niches",
    "ad-networks/stats",
    "ad-network-checker",
    "ad-network-requirements-checker",
    "ad-revenue-calculator",
    ...nicheSlugs,
  ]);
  const networkEntries = networks.flatMap((network) => {
    return published.has(`ad-networks/${network.slug}`)
      ? [
          {
            title: network.name,
            href: `/ad-networks/${network.slug}`,
            kind: "Ad network",
            keywords: `${network.name} ${network.slug.replaceAll("-", " ")} ad network ads.txt sites`,
          },
        ]
      : [];
  });
  const nicheEntries = adNetworkNiches.flatMap((niche) => {
    return published.has(`ad-networks/niches/${niche.slug}`) && niches.has(niche.slug)
      ? [
          {
            title: `${niche.name} ad networks`,
            href: `/ad-networks/niches/${niche.slug}`,
            kind: "Niche",
            keywords: `${niche.name} ${niche.line} niche ad networks sites`,
          },
        ]
      : [];
  });
  const index = published.has("ad-networks/niches") ? "Ad networks by niche" : null;
  const stats = published.has("ad-networks/stats") ? "Ad network stats" : null;
  const checker = published.has("ad-network-checker");
  const requirements = published.has("ad-network-requirements-checker");
  const revenue = published.has("ad-revenue-calculator");
  return [
    ...networkEntries,
    ...(index
      ? [
          {
            title: index,
            href: "/ad-networks/niches",
            kind: "Directory",
            keywords: "niches niche ad networks by topic",
          },
        ]
      : []),
    ...nicheEntries,
    ...(stats
      ? [
          {
            title: stats,
            href: "/ad-networks/stats",
            kind: "Report",
            keywords: "stats statistics market share ad networks growth ads.txt",
          },
        ]
      : []),
    ...(checker
      ? [
          {
            title: "Ad network checker",
            href: "/ad-network-checker",
            kind: "Tool",
            keywords: "check site domain lookup which ad network ads.txt manager",
          },
        ]
      : []),
    ...(requirements
      ? [
          {
            title: "Ad network requirements",
            href: "/ad-network-requirements-checker",
            kind: "Tool",
            keywords:
              "requirements eligibility qualify minimum traffic pageviews tier 1 ad network finder",
          },
        ]
      : []),
    ...(revenue
      ? [
          {
            title: "Ad revenue calculator",
            href: "/ad-revenue-calculator",
            kind: "Tool",
            keywords: "ad revenue calculator rpm cpm pageviews sessions earnings display ads",
          },
        ]
      : []),
  ];
}
