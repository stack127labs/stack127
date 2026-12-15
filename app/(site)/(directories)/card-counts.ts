import type { PageCardCount } from "@/app/ui/cards/page-card";
import { appDirectoryCardCountLoaders } from "@/app/ui/directories/app-directory/card-counts";
import { cardCounts as adNetworks } from "./ad-networks/card-counts";
import { cardCounts as launchDirectories } from "./launch-directories/card-counts";
import { cardCounts as platformFees } from "./platform-fees/card-counts";
import { cardCounts as selfHostApps } from "./self-host-apps/card-counts";
import { cardCounts as softwareLicenses } from "./software-licenses-for-self-hosting/card-counts";

/** Live homepage card counts. Each directory computes its own from its records. */
const counts: Record<string, () => Promise<PageCardCount[]>> = {
  "ad-networks": adNetworks,
  "launch-directories": launchDirectories,
  "platform-fees": platformFees,
  "self-host-apps": selfHostApps,
  "software-licenses-for-self-hosting": softwareLicenses,
  // The 12 app directories: /payment-providers, /hosting, /file-storage, ...
  ...appDirectoryCardCountLoaders,
};

export function directoryCardCounts(slug: string) {
  const load = counts[slug];
  if (!load) throw new Error(`Directory card counts are missing for ${slug}`);
  return load();
}
