import { AhrefsCredit } from "@/components/ad-networks/ahrefs-credit";
import { ChartColumn } from "@/components/icons";
import { Page, PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { ColumnBars, StackBars } from "@/components/ui/bars";
import { PageMeta } from "@/components/ui/page-parts";
import { Scatter } from "@/components/ui/scatter";
import { DOMAIN_YEAR_FLOOR, getManagedByYear } from "@/lib/ad-networks/domain-years";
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

// Names written beside their bubble in the age vs DR chart: the biggest networks and the ones at
// the edges. The rest show on hover.
const namedOnScatter = new Set([
  "journey-by-mediavine",
  "ezoic",
  "mediavine",
  "raptive",
  "newor-media",
  "freestar",
  "aditude",
  "opti-digital",
  "nitropay",
  "playwire",
  "publift",
  "the-moneytizer",
  "snack-media",
]);

export function generateMetadata() {
  return getRegistryMetadata(path);
}

// Rebuilt one chart at a time (dev-space/stats-tracker.md).
export default async function AdNetworkStatsPage() {
  const [page, state, ladder, years] = await Promise.all([
    requireDirectoryPage("ad-networks/stats"),
    getPublicationState(path),
    getReachLadder(),
    getManagedByYear(),
  ]);
  const structuredData = await getRegistryStructuredData(state);
  const aged = ladder
    .flatMap((row) =>
      row.medianAge === null || row.medianDr === null
        ? []
        : [{ ...row, age: row.medianAge, dr: row.medianDr }],
    )
    .sort((a, b) => b.dr - a.dr || b.age - a.age);
  const oldest = Math.max(1, ...aged.map((row) => row.age));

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

        {aged.length ? (
          <section aria-labelledby="age-dr">
            <h2 className="mb-1 text-xl" id="age-dr">
              Which networks are for starter sites, and which for established ones?
            </h2>
            <p className="mb-5 max-w-prose text-sm text-muted">
              The typical managed site of each network: how many years ago its domain was
              registered, and its Domain Rating. Both are medians, so half the sites sit above and
              half below. A bigger bubble means more managed sites.
            </p>
            <Scatter
              className="max-w-4xl max-md:hidden"
              corners={{ low: "Starter", high: "Established" }}
              label="Median domain age and median Domain Rating of each network's managed sites"
              points={aged.map((row) => ({
                key: row.slug,
                name: shortNetworkName(row.name),
                href: `/ad-networks/${row.slug}`,
                x: row.age,
                y: row.dr,
                size: row.sites,
                labelled: namedOnScatter.has(row.slug),
                details: [
                  `${row.age.toFixed(1)} years old`,
                  `DR ${row.dr}`,
                  `${row.sites.toLocaleString("en-US")} sites`,
                ],
              }))}
              xMax={30}
              xTicks={[0, 5, 10, 15, 20, 25, 30].map((value) => ({ value, label: `${value}y` }))}
              xTitle="Median domain age"
              yMax={80}
              yTicks={[0, 20, 40, 60, 80].map((value) => ({ value, label: String(value) }))}
              yTitle="Median DR"
            />
            <p className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted md:hidden">
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-(--data-2)" /> Median domain age
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-accent-text" /> Median DR
              </span>
            </p>
            {/* Phones: the same numbers as two thin bars per network, most DR first. */}
            <ul className="flex flex-col gap-3 md:hidden">
              {aged.map((row) => (
                <li className="text-sm" key={row.slug}>
                  <a className="font-medium text-fg" href={`/ad-networks/${row.slug}`}>
                    {shortNetworkName(row.name)}
                  </a>
                  <span className="mt-1 grid grid-cols-[minmax(0,1fr)_3.25rem] items-center gap-x-2 gap-y-1">
                    <span className="h-1.5 rounded-full bg-line">
                      <span
                        className="block h-full rounded-full bg-(--data-2)"
                        style={{ width: `${(row.age / oldest) * 100}%` }}
                      />
                    </span>
                    <span className="tabular text-right font-mono text-xs text-muted">
                      {row.age.toFixed(1)}y
                    </span>
                    <span className="h-1.5 rounded-full bg-line">
                      <span
                        className="block h-full rounded-full bg-accent-text"
                        style={{ width: `${row.dr}%` }}
                      />
                    </span>
                    <span className="tabular text-right font-mono text-xs text-muted">
                      DR {row.dr}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            <AhrefsCredit className="mt-4" />
          </section>
        ) : null}

        {years.rows.length ? (
          <section aria-labelledby="domain-year">
            <h2 className="mb-1 text-xl" id="domain-year">
              Do newer sites get into managed ad networks?
            </h2>
            <p className="mb-6 max-w-prose text-sm text-muted">
              A managed site hands its ads to one company, like Mediavine, Raptive or Ezoic. That
              company sets up the ads, finds the buyers and pays the site each month, and the site's
              ads.txt names it as the manager. The rest run their own ads, through AdSense or a few
              networks side by side. Each column is the share of sites with a manager, by the year
              their domain was registered. Sites with no known domain date are left out.
            </p>
            <ColumnBars
              className="max-w-4xl"
              height={180}
              items={years.rows.map((row) => {
                const share = (row.managed / row.sites) * 100;
                const year =
                  row.year === DOMAIN_YEAR_FLOOR ? `${row.year} or before` : String(row.year);
                return {
                  label: `Registered ${year}`,
                  tick:
                    row.year === DOMAIN_YEAR_FLOOR
                      ? `≤${row.year}`
                      : row.year % 5 === 0
                        ? String(row.year)
                        : undefined,
                  value: share,
                  display: `${formatPercent(share)} managed`,
                  highlight: share < years.share,
                  details: [
                    `${row.managed.toLocaleString("en-US")} of ${row.sites.toLocaleString("en-US")} sites`,
                  ],
                };
              })}
              label="Share of sites with a manager, by the year their domain was registered"
              look="dense"
              max={
                Math.ceil(
                  Math.max(...years.rows.map((row) => (row.managed / row.sites) * 100)) / 10,
                ) * 10
              }
              reference={{ value: years.share, label: `All sites ${formatPercent(years.share)}` }}
            />
          </section>
        ) : null}
      </div>
    </Page>
  );
}
