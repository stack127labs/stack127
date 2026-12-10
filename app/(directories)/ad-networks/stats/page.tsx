import { AhrefsCredit } from "@/components/ad-networks/ahrefs-credit";
import { SizeLists } from "@/components/ad-networks/size-lists";
import { ChartColumn } from "@/components/icons";
import { Page, PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { BarList, ColumnBars, SplitBars, StackBars } from "@/components/ui/bars";
import { Prose } from "@/components/ui/content";
import { PageMeta } from "@/components/ui/page-parts";
import { Scatter } from "@/components/ui/scatter";
import { SwitchViews } from "@/components/ui/switch-views";
import { DOMAIN_YEAR_FLOOR, getManagedByYear } from "@/lib/ad-networks/domain-years";
import { formatPercent, shortNetworkName } from "@/lib/ad-networks/format";
import { getReachLadder, REACH_MIN_SITES } from "@/lib/ad-networks/reach";
import { loadReportMetadata } from "@/lib/ad-networks/shared";
import {
  getLevelLists,
  getNetworkMoves,
  getPlatformLists,
  getStacking,
  MOVE_DAYS,
  type PairRow,
  PLATFORM_MIN_SITES,
} from "@/lib/ad-networks/stats-charts";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import { adNetworksCrumb, statsCopy } from "../copy";
import { Block } from "./block";
import Article from "./content/article.mdx";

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

// Sites by how many tracked networks they run: one quiet, then stronger for more.
const stackSeries = [
  { label: "1 network", muted: true },
  { label: "2", color: "var(--accent-text)" },
  { label: "3", color: "var(--data-2)" },
  { label: "4 or more", color: "var(--data-4)" },
];

const count = (value: number) => value.toLocaleString("en-US");

function pairRows(pairs: PairRow[]) {
  return pairs.map((pair) => ({
    label: `${shortNetworkName(pair.a)} + ${shortNetworkName(pair.b)}`,
    value: pair.sites,
    display: count(pair.sites),
  }));
}

/** Every site live on a network we track, the number in the title. */
const liveSites = (counts: { sites: number }[]) => counts.reduce((sum, row) => sum + row.sites, 0);

export async function generateMetadata() {
  const [state, stacking] = await Promise.all([getPublicationState(path), getStacking()]);
  return registryPageMetadata(state, statsCopy(liveSites(stacking.counts)));
}

// Rebuilt one chart at a time (dev-space/stats-tracker.md).
export default async function AdNetworkStatsPage() {
  const [state, ladder, years, levels, moves, stacking, platforms] = await Promise.all([
    requirePageState(path),
    getReachLadder(),
    getManagedByYear(),
    getLevelLists(),
    getNetworkMoves(),
    getStacking(),
    getPlatformLists(),
  ]);
  const report = await loadReportMetadata(null);
  const copy = statsCopy(liveSites(stacking.counts));
  const updated = updatedDate(state, report.updated_at);
  const structuredData = pageStructuredData(state, copy, {
    updated,
    crumbs: [adNetworksCrumb, { label: "Stats", href: path }],
  });
  const aged = ladder
    .flatMap((row) =>
      row.medianAge === null || row.medianDr === null
        ? []
        : [{ ...row, age: row.medianAge, dr: row.medianDr }],
    )
    .sort((a, b) => b.dr - a.dr || b.age - a.age);
  const oldest = Math.max(1, ...aged.map((row) => row.age));
  const stackTotal = stacking.counts.reduce((sum, row) => sum + row.sites, 0);
  const sitesRunning = (networks: number) =>
    stacking.counts.find((row) => row.networks === networks)?.sites ?? 0;

  const jumps = [
    ladder.length && { id: "reach", label: "Big sites" },
    aged.length && { id: "age-dr", label: "Starter or established" },
    years.rows.length && { id: "domain-year", label: "Newer sites" },
    levels.traffic.groups.length && { id: "levels", label: "Sites at your level" },
    moves.rows.length && { id: "moves", label: "Gaining and losing" },
    stackTotal && { id: "together", label: "Run together" },
    platforms.length && { id: "platforms", label: "Platforms" },
  ].filter((jump) => !!jump);

  return (
    <Page width="full">
      <RegistryJsonLd data={structuredData} />
      <PageHeader
        below={<PageMeta updated={updated} />}
        description="I read the ads.txt file and ad code of every site here, so these charts show who each network really works with, not who it says it wants. Use them to see where a site like yours fits before you apply."
        icon={<ChartColumn strokeWidth={2.2} />}
        title={<MarkedTitle title={copy.h1} />}
      />
      {jumps.length > 1 ? (
        <nav aria-label="Charts on this page" className="-mt-2 mb-10 md:mb-12">
          <ol className="flex gap-x-5 gap-y-2 overflow-x-auto text-sm whitespace-nowrap [scrollbar-width:none] md:flex-wrap">
            {jumps.map((jump, index) => (
              <li key={jump.id}>
                <a className="group text-muted hover:text-fg" href={`#${jump.id}`}>
                  <span className="tabular mr-1.5 font-mono text-xs text-faint group-hover:text-accent-text">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {jump.label}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      ) : null}
      <div className="flex flex-col gap-14 md:gap-20">
        {/* data-gate: networks with at least REACH_MIN_SITES managed sites. */}
        {ladder.length ? (
          <Block
            id="reach"
            intro={
              <>
                <p>
                  Each network's managed sites (the site's ads.txt names it as the manager), split
                  by their place in Chrome's list of the most visited sites. The number is the share
                  in the top 1M.
                </p>
                <p>
                  Not ranked means a site isn't on that list, not that it has no traffic. Networks
                  with fewer than {REACH_MIN_SITES} managed sites are left out.
                </p>
              </>
            }
            layout="side"
            number={jumps.findIndex((jump) => jump.id === "reach") + 1}
            title="Which networks run on big sites?"
          >
            <StackBars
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
          </Block>
        ) : null}

        {aged.length ? (
          <Block
            id="age-dr"
            intro={
              <p>
                The typical managed site of each network: how many years ago its domain was
                registered, and its Domain Rating. Both are medians, so half the sites sit above and
                half below. A bigger bubble means more managed sites.
              </p>
            }
            layout="wide"
            number={jumps.findIndex((jump) => jump.id === "age-dr") + 1}
            title="Which networks are for starter sites, and which for established ones?"
          >
            <Scatter
              className="max-md:hidden"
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
          </Block>
        ) : null}

        {years.rows.length ? (
          <Block
            id="domain-year"
            intro={
              <>
                <p>
                  A managed site hands its ads to one company, like Mediavine, Raptive or Ezoic.
                  That company sets up the ads, finds the buyers and pays the site each month, and
                  the site's ads.txt names it as the manager. The rest run their own ads, through
                  AdSense or a few networks side by side.
                </p>
                <p>
                  Each column is the share of sites with a manager, by the year their domain was
                  registered. Sites with no known domain date are left out.
                </p>
              </>
            }
            layout="side-end"
            number={jumps.findIndex((jump) => jump.id === "domain-year") + 1}
            title="Do newer sites get into managed ad networks?"
          >
            <ColumnBars
              className="lg:mt-10"
              height={240}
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
          </Block>
        ) : null}

        {levels.traffic.groups.length ? (
          <Block
            id="levels"
            intro={
              <p>
                Find your site's level, by Domain Rating or by its place in Chrome's list of the
                most visited sites, and see which managers sites like yours use. Each site counts
                once, under its main network.
              </p>
            }
            layout="wide"
            number={jumps.findIndex((jump) => jump.id === "levels") + 1}
            title="What do sites at your level run?"
          >
            <SizeLists
              dr={levels.dr.groups.length ? levels.dr : null}
              notes={{
                dr: "Sites grouped by Domain Rating.",
                traffic:
                  "Sites grouped by Chrome rank. Not ranked means a site isn't on Chrome's list.",
              }}
              traffic={levels.traffic}
            />
          </Block>
        ) : null}

        {moves.rows.length || stackTotal ? (
          <div className="grid gap-x-12 gap-y-14 lg:grid-cols-2">
            {moves.rows.length ? (
              <Block
                id="moves"
                intro={
                  <>
                    <p>
                      Managed sites that joined or left each network in the last {MOVE_DAYS} days.
                      Joined includes sites we found on a network for the first time. Left includes
                      some sites that went offline or stopped running ads.
                    </p>
                    <p>The number is the net change.</p>
                  </>
                }
                layout="compact"
                number={jumps.findIndex((jump) => jump.id === "moves") + 1}
                title="Which networks are gaining sites, and which are losing them?"
              >
                <SplitBars
                  label={`Managed sites that left and joined each network in the last ${MOVE_DAYS} days`}
                  rows={moves.rows.map((row) => {
                    const net = row.joined - row.left;
                    return {
                      label: shortNetworkName(row.name),
                      href: `/ad-networks/${row.slug}`,
                      left: row.left,
                      right: row.joined,
                      display: net > 0 ? `+${net}` : String(net),
                    };
                  })}
                  series={["Left", "Joined"]}
                />
                {moves.switches.length ? (
                  <p className="mt-5 text-sm text-muted">
                    Clear switches from one manager straight to another are rare. In the last 90
                    days I saw{" "}
                    {moves.switches.slice(0, 4).map((move, index) => (
                      <span key={`${move.from.slug}-${move.to.slug}`}>
                        {index ? ", " : ""}
                        <span className="text-fg">
                          {shortNetworkName(move.from.name)} → {shortNetworkName(move.to.name)}
                        </span>
                      </span>
                    ))}
                    {moves.switches.length > 4 ? ` and ${moves.switches.length - 4} more` : ""}.
                  </p>
                ) : null}
              </Block>
            ) : null}

            {stackTotal ? (
              <Block
                id="together"
                intro={
                  <p>
                    How many of the networks we track each site runs, and the pairs that show up
                    together most. AdSense is in most pairs, so you can also see them without it.
                  </p>
                }
                layout="compact"
                number={jumps.findIndex((jump) => jump.id === "together") + 1}
                title="How many networks does a site run, and which go together?"
              >
                <StackBars
                  label="Sites by how many tracked networks they run"
                  rows={[
                    {
                      label: "",
                      values: [1, 2, 3, 4].map((networks) => sitesRunning(networks)),
                    },
                  ]}
                  series={stackSeries.map((series, index) => ({
                    ...series,
                    label: `${series.label} ${formatPercent((sitesRunning(index + 1) / stackTotal) * 100)}`,
                  }))}
                />
                <SwitchViews
                  className="mt-8"
                  label="Show pairs"
                  views={[
                    {
                      value: "all",
                      label: "All pairs",
                      content: <BarList rows={pairRows(stacking.pairs)} />,
                    },
                    {
                      value: "no-adsense",
                      label: "Without AdSense",
                      content: <BarList rows={pairRows(stacking.pairsWithoutAdsense)} />,
                    },
                  ]}
                />
              </Block>
            ) : null}
          </div>
        ) : null}

        {platforms.length ? (
          <Block
            id="platforms"
            intro={
              <p>
                Managed sites by the platform they're built on, and the managers they use most.
                Platforms with fewer than {PLATFORM_MIN_SITES} managed sites are left out.
              </p>
            }
            layout="wide"
            number={jumps.findIndex((jump) => jump.id === "platforms") + 1}
            title="Which managers run on each platform?"
          >
            <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-3">
              {platforms.map((platform) => (
                <div className="min-w-0" key={platform.platform}>
                  <h3 className="text-sm font-semibold">{platform.platform}</h3>
                  <p className="tabular mb-3 font-mono text-xs text-muted">
                    {count(platform.sites)} managed sites
                  </p>
                  <BarList
                    max={100}
                    rows={platform.rows.map((row) => {
                      const share = (row.sites / platform.sites) * 100;
                      return {
                        label: shortNetworkName(row.name),
                        href: `/ad-networks/${row.slug}`,
                        value: share,
                        display: formatPercent(share),
                      };
                    })}
                  />
                </div>
              ))}
            </div>
          </Block>
        ) : null}
      </div>
      <Prose className="mt-16 md:mt-20">
        <Article />
      </Prose>
    </Page>
  );
}
