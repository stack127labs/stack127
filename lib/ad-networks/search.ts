// Site search entries for the ad network pages: one per network page and niche page that is
// built, plus the niche index and the stats page. Read on the server (at build time for the static
// pages) and passed to the search dialog as props.
import { getPublishedDirectoryCardNames, getPublishedDirectoryLabels } from "../pages/registry.ts";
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
  const [labels, cards] = await Promise.all([
    getPublishedDirectoryLabels(networks.map((network) => `ad-networks/${network.slug}`)),
    getPublishedDirectoryCardNames(["ad-networks/niches", "ad-networks/stats", ...nicheSlugs]),
  ]);
  const networkEntries = networks.flatMap((network) => {
    const label = labels.get(`ad-networks/${network.slug}`);
    return label
      ? [
          {
            title: label,
            href: `/ad-networks/${network.slug}`,
            kind: "Ad network",
            keywords: `${network.name} ${network.slug.replaceAll("-", " ")} ad network ads.txt sites`,
          },
        ]
      : [];
  });
  const nicheEntries = adNetworkNiches.flatMap((niche) => {
    const title = cards.get(`ad-networks/niches/${niche.slug}`);
    return title && niches.has(niche.slug)
      ? [
          {
            title,
            href: `/ad-networks/niches/${niche.slug}`,
            kind: "Niche",
            keywords: `${niche.name} ${niche.line} niche ad networks sites`,
          },
        ]
      : [];
  });
  const index = cards.get("ad-networks/niches");
  const stats = cards.get("ad-networks/stats");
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
  ];
}
