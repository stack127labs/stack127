import { ChartColumn } from "@/components/icons";
import { Page, PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { StackBars } from "@/components/ui/bars";
import { PageMeta } from "@/components/ui/page-parts";
import { formatPercent, shortNetworkName } from "@/lib/ad-networks/format";
import { getReachLadder, REACH_MIN_SITES } from "@/lib/ad-networks/reach";
import {
  getPublicationState,
  getRegistryMetadata,
  getRegistryStructuredData,
  requireDirectoryPage,
} from "@/lib/pages/registry";

const path = "/ad-networks/stats";

// Chrome rank steps as shades of one color, strongest for the top 10k.
const rankSeries = [
  { label: "Top 10K", color: "var(--accent-text)" },
  { label: "Top 100K", color: "color-mix(in srgb, var(--accent-text) 62%, transparent)" },
  { label: "Top 1M", color: "color-mix(in srgb, var(--accent-text) 34%, transparent)" },
  { label: "Not ranked", muted: true },
];

export function generateMetadata() {
  return getRegistryMetadata(path);
}

// Rebuilt one chart at a time (dev-space/stats-tracker.md).
export default async function AdNetworkStatsPage() {
  const [page, state, ladder] = await Promise.all([
    requireDirectoryPage("ad-networks/stats"),
    getPublicationState(path),
    getReachLadder(),
  ]);
  const structuredData = await getRegistryStructuredData(state);

  return (
    <Page width="full">
      <RegistryJsonLd data={structuredData} />
      <PageHeader
        below={<PageMeta updated={page.updated_at} />}
        description="How the ad networks we track compare, based on the sites that actually run them."
        icon={<ChartColumn strokeWidth={2.2} />}
        title={<MarkedTitle title={page.title} />}
      />
      <div className="flex flex-col gap-14 md:gap-16">
        {/* data-gate: networks with at least REACH_MIN_SITES managed sites. */}
        {ladder.length ? (
          <section aria-labelledby="reach">
            <h2 className="mb-1 text-xl" id="reach">
              Which networks run on big sites?
            </h2>
            <p className="mb-5 max-w-prose text-sm text-muted">
              Each network's managed sites (the site's ads.txt names it as the manager), split by
              their place in Chrome's list of the most visited sites. The number is the share in the
              top 1M. Not ranked means a site isn't on that list, not that it has no traffic.
              Networks with fewer than {REACH_MIN_SITES} managed sites are left out.
            </p>
            <StackBars
              className="max-w-4xl"
              label="Share of each network's managed sites in each Chrome rank group"
              look="thin"
              rows={ladder.map((row) => ({
                label: shortNetworkName(row.name),
                href: `/ad-networks/${row.slug}`,
                values: [row.top10k, row.top100k, row.top1m, row.notRanked],
                display: formatPercent(row.reach),
              }))}
              series={rankSeries}
            />
          </section>
        ) : null}
      </div>
    </Page>
  );
}
