import type { ReactNode } from "react";
import { AhrefsCredit } from "@/components/ad-networks/ahrefs-credit";
import { NicheIcon } from "@/components/ad-networks/niche-icon";
import { BarList, type BarListRow, ColumnBars } from "@/components/ui/bars";
import { formatCount, formatPercent } from "@/lib/ad-networks/format";
import { type AdNetworkNicheSlug, getAdNetworkNiche } from "@/lib/ad-networks/niches";
import {
  hasAdNetworkBreakdownCoverage,
  hasAdNetworkNicheCoverage,
  trafficLabel,
} from "@/lib/ad-networks/report";
import type { AdNetworkStatsReport } from "@/lib/ad-networks/types";

// Loader shares are 0 to 100.
const pct = (share: number | undefined) => formatPercent(share ?? 0);
const shareOf = (count: number, total: number) => (total ? (count / total) * 100 : 0);
const sum = (rows: readonly { count: number }[]) =>
  rows.reduce((total, row) => total + row.count, 0);
const joined = (parts: readonly string[]) => parts.join(" · ");

/** The loader's domain age buckets, in the order of `domainAgeOrder` in lib/ad-networks/report.ts. */
const ageBuckets = ["0–2 years", "3–5 years", "6–10 years", "11–15 years", "16+ years"];

/** The bucket holding the median: the first where the running count reaches half. */
function medianIndex(counts: readonly number[]) {
  const half = counts.reduce((total, count) => total + count, 0) / 2;
  let running = 0;
  return counts.findIndex((count) => {
    running += count;
    return running >= half;
  });
}

/** One card in the stats grid. */
function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mb-3 flex break-inside-avoid flex-col gap-3 rounded-lg border border-line bg-surface p-4">
      <h3 className="text-[0.9375rem]">{title}</h3>
      {children}
    </div>
  );
}

/** The panel's main number with a few words after it. */
function Figure({ value, words }: { value: ReactNode; words?: ReactNode }) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span className="tabular font-display text-[1.75rem] leading-none font-semibold tracking-tight">
        {value}
      </span>
      {words ? <span className="text-sm text-muted">{words}</span> : null}
    </p>
  );
}

/** A thin bar for one share of a whole. */
function ShareBar({ value }: { value: number }) {
  return (
    <span aria-hidden className="block h-1.5 overflow-hidden rounded-full bg-surface-2">
      <span
        className="block h-full rounded-full bg-accent-text"
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </span>
  );
}

function Detail({ children }: { children: ReactNode }) {
  return <p className="text-[0.8125rem] text-muted">{children}</p>;
}

/** A share of the network's sites: the number, the words, its bar and one detail line. */
function SharePanel({
  title,
  value,
  words,
  detail,
}: {
  title: string;
  value: number;
  words: ReactNode;
  detail?: string;
}) {
  return (
    <Panel title={title}>
      <Figure value={pct(value)} words={words} />
      <ShareBar value={value} />
      {detail ? <Detail>{detail}</Detail> : null}
    </Panel>
  );
}

/**
 * What a network's sites look like: niches, traffic, platform, domain endings, domain age,
 * Domain Rating, and what else their ads.txt names. Every panel hides when its data is missing
 * or too thin (the gates in lib/ad-networks/report.ts), and the section hides with no panels.
 */
export function NetworkStats({ name, stats }: { name: string; stats: AdNetworkStatsReport }) {
  const { listed } = stats;
  if (!listed) return null;
  const panels: ReactNode[] = [];

  // Top niches: shares of the sites sorted into a niche, once enough are sorted.
  const classified = sum(stats.niches);
  if (hasAdNetworkNicheCoverage(listed, classified)) {
    const top = stats.niches.slice(0, 6);
    const other = stats.niches.slice(6).reduce((total, row) => total + (row.share ?? 0), 0);
    const rows: BarListRow[] = [
      ...top.map((row) => {
        const niche = getAdNetworkNiche(row.key);
        return {
          label: niche?.name ?? row.label,
          value: row.share ?? 0,
          display: pct(row.share),
          icon: niche ? (
            <NicheIcon className="size-3.5" slug={niche.slug as AdNetworkNicheSlug} />
          ) : undefined,
        };
      }),
      ...(other > 0 ? [{ label: "Other", value: other, display: pct(other), muted: true }] : []),
    ];
    panels.push(
      <Panel key="niches" title="Top niches">
        <BarList rows={rows} />
        <Detail>Of {formatCount(classified)} sites sorted by niche.</Detail>
      </Panel>,
    );
  }

  // Traffic: every ranked group together, out of the sites with traffic data.
  const trafficTotal = sum(stats.traffic);
  if (hasAdNetworkBreakdownCoverage(trafficTotal)) {
    const ranked = stats.traffic.filter((row) => row.key.toLowerCase().startsWith("top-"));
    const label = (key: string) => {
      const text = trafficLabel(key);
      return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
    };
    panels.push(
      <SharePanel
        detail={joined(
          ranked
            .filter((row) => row.count > 0)
            .map((row) => `${label(row.key)}: ${formatCount(row.count)}`),
        )}
        key="traffic"
        title="Traffic"
        value={shareOf(sum(ranked), trafficTotal)}
        words={
          trafficTotal < listed
            ? `of ${formatCount(trafficTotal)} sites with traffic data are in Chrome's top 1 million sites`
            : "are in Chrome's top 1 million sites"
        }
      />,
    );
  }

  // Built with: the most used platform, out of every listed site (unknown included).
  const platforms = stats.platform_mix ?? [];
  const measured = platforms
    .filter((row) => row.key !== "unknown")
    .sort((a, b) => b.count - a.count);
  const [topPlatform, ...restPlatforms] = measured;
  if (topPlatform && hasAdNetworkBreakdownCoverage(sum(measured))) {
    const other = restPlatforms.slice(3).reduce((total, row) => total + (row.share ?? 0), 0);
    const unknown = platforms.find((row) => row.key === "unknown")?.share ?? 0;
    panels.push(
      <SharePanel
        detail={joined([
          ...restPlatforms.slice(0, 3).map((row) => `${row.label} ${pct(row.share)}`),
          ...(other > 0 ? [`Other ${pct(other)}`] : []),
          ...(unknown > 0 ? [`Unknown ${pct(unknown)}`] : []),
        ])}
        key="platforms"
        title="Built with"
        value={topPlatform.share ?? 0}
        words={`run on ${topPlatform.label}`}
      />,
    );
  }

  // Domain endings: the top ending, then the next three and the rest.
  const [topEnding, ...restEndings] = stats.domain_endings;
  if (topEnding && hasAdNetworkBreakdownCoverage(listed)) {
    const other = restEndings.slice(3).reduce((total, row) => total + (row.share ?? 0), 0);
    panels.push(
      <SharePanel
        detail={joined([
          ...restEndings.slice(0, 3).map((row) => `${row.label} ${pct(row.share)}`),
          ...(other > 0 ? [`Other ${pct(other)}`] : []),
        ])}
        key="endings"
        title="Domain endings"
        value={topEnding.share ?? 0}
        words={`end in ${topEnding.label}`}
      />,
    );
  }

  // Domain age: each bucket as a share of sites with a known age.
  const ageCounts = ageBuckets.map(
    (key) => stats.domain_age.find((row) => row.key === key)?.count ?? 0,
  );
  const aged = ageCounts.reduce((total, count) => total + count, 0);
  if (hasAdNetworkBreakdownCoverage(aged)) {
    const median = medianIndex(ageCounts);
    const medianAge = stats.median_domain_age === null ? null : Math.round(stats.median_domain_age);
    panels.push(
      <Panel key="age" title="Domain age">
        {medianAge !== null ? (
          <Figure value={`${medianAge} ${medianAge === 1 ? "yr" : "yrs"}`} words="median" />
        ) : null}
        <ColumnBars
          items={ageBuckets.map((key, index) => ({
            label: key,
            tick: key.replace(" years", ""),
            value: ageCounts[index],
            display: pct(shareOf(ageCounts[index], aged)),
            highlight: index === median,
          }))}
          label={`${name} sites by domain age, in years`}
        />
        <Detail>
          {pct(shareOf(ageCounts[0], aged))}
          {aged < listed ? ` of ${formatCount(aged)} sites with a known age` : ""} are under 3 years
          old.
        </Detail>
      </Panel>,
    );
  }

  // Domain Rating: the loader hides it until enough sites are rated (AD_NETWORK_DR_GATE).
  const dr = stats.domain_rating;
  if (dr) {
    const rated = sum(dr.bands) || dr.rated;
    const underTwenty = sum(dr.bands.filter((band) => band.min < 20));
    panels.push(
      <Panel key="dr" title="Domain Rating">
        <Figure value={Math.round(dr.average)} words="average" />
        <ColumnBars
          items={dr.bands.map((band) => ({
            label: `DR ${band.label}`,
            tick: band.min === 70 ? "70+" : String(band.min),
            value: band.count,
            display: pct(shareOf(band.count, rated)),
            highlight: band.key === dr.median_band,
          }))}
          label={`${name} sites by Domain Rating`}
        />
        <Detail>
          {pct(shareOf(underTwenty, rated))}
          {rated < dr.listed ? " of rated sites" : ""} are under DR 20. {formatCount(dr.rated)} of{" "}
          {formatCount(dr.listed)} sites rated.
        </Detail>
        <AhrefsCredit />
      </Panel>,
    );
  }

  // Ad manager: the share whose ads.txt names this network as manager.
  if (stats.managers.length && hasAdNetworkBreakdownCoverage(listed)) {
    const manager = (key: string) => stats.managers.find((row) => row.key === key);
    panels.push(
      <SharePanel
        detail={joined(
          ["another-network", "not-listed"]
            .map(manager)
            .flatMap((row) =>
              row && (row.share ?? 0) >= 1 ? [`${row.label} ${pct(row.share)}`] : [],
            ),
        )}
        key="manager"
        title="Ad manager"
        value={manager("this-network")?.share ?? 0}
        words={`name ${name} as their ad manager`}
      />,
    );
  }

  // Also runs: each other network's share. They overlap, so they are never summed.
  const alsoRuns = stats.also_runs.filter((row) => row.count > 0);
  if (alsoRuns.length && hasAdNetworkBreakdownCoverage(listed)) {
    const [topOther] = alsoRuns;
    panels.push(
      alsoRuns.some((row) => row.share >= 1) ? (
        <Panel key="also" title="Also runs">
          <BarList
            max={100}
            rows={alsoRuns.slice(0, 5).map((row) => ({
              label: row.name,
              value: row.share,
              display: pct(row.share),
              href: `/ad-networks/${row.slug}`,
            }))}
          />
        </Panel>
      ) : (
        <SharePanel
          key="also"
          title="Also runs"
          value={topOther.share}
          words={`also run ${topOther.name}, the most common other network`}
        />
      ),
    );
  }

  if (!panels.length) return null;
  return (
    <section aria-labelledby="stats">
      <h2 className="mb-4 text-xl" id="stats">
        What kind of sites use {name}?
      </h2>
      {/* Columns, so cards of different heights pack without gaps. */}
      <div className="columns-[17rem] gap-3">{panels}</div>
    </section>
  );
}
