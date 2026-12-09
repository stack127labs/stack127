// Site search entries for the ad network pages, one per network page that is built. Read on the
// server (at build time for the static pages) and passed to the search dialog as props.
import { getPublishedDirectoryLabels } from "../pages/registry.ts";
import type { SearchEntry } from "../search.ts";
import { listAdNetworks } from "./networks.ts";

export async function adNetworkSearchEntries(): Promise<SearchEntry[]> {
  // The same two checks the page makes: a published network, and its published directory row.
  const networks = await listAdNetworks();
  const labels = await getPublishedDirectoryLabels(
    networks.map((network) => `ad-networks/${network.slug}`),
  );
  return networks.flatMap((network) => {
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
}
