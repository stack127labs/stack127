// /ad-networks/[slug]. SQL is stack127's, unchanged.
import { getPublicSuffix } from "tldts";
import { query } from "../db.ts";
import { getAdNetwork } from "./networks.ts";
import {
  AD_NETWORK_PAGE_SITES_PAGE_SIZE,
  adNetworkDomainRatingReport,
  adNetworkManagerBreakdown,
  adNetworkMonthEnds,
  adNetworkMovementPeriods,
  adNetworkMovementTotals,
  adNetworkNicheShares,
  adNetworkPlatformMix,
  adNetworkSwitchFlow,
  adNetworkUtcWindow,
  adNetworkYearChange,
  domainAgeOrder,
  trafficOrder,
} from "./report.ts";
import {
  domainRatingSummaries,
  getAdNetworkDomainAgeStrip,
  getAdNetworkDomainRatings,
  getAdNetworkManagerStatistics,
  loadHistory,
  loadMovements,
  loadReportMetadata,
  loadSwitches,
  networkShares,
} from "./shared.ts";
import { defaultAdNetworkSitesQuery, getAdNetworkSites } from "./sites.ts";
import { memo, PUBLIC_AD_NETWORKS, PUBLIC_RELATIONSHIPS, ref, share, siteWhere } from "./sql.ts";
import type {
  AdNetworkCount,
  AdNetworkPageData,
  AdNetworkRef,
  AdNetworkStatsReport,
} from "./types.ts";

const scopedSites = `with sites as materialized (select p.id,p.normalized_domain,p.niche,p.publisher_name,p.traffic_group,p.platform,p.domain_created_on
  from public.ad_network_publishers p where ${siteWhere})`;

type Breakdowns = Pick<
  AdNetworkStatsReport,
  | "niches"
  | "traffic"
  | "publishers"
  | "domain_age"
  | "median_domain_age"
  | "median_domain_registered_year"
  | "platforms"
  | "domain_endings"
  | "managers"
  | "also_runs"
  | "platform_mix"
>;

const managerOrder = ["this-network", "another-network", "not-listed"];

const loadBreakdowns = memo(async (network: string): Promise<Breakdowns> => {
  const base = [network, null, ""];
  async function groups(
    expression: string,
    condition: string,
    limit = 50,
  ): Promise<AdNetworkCount[]> {
    return (
      await query<AdNetworkCount>(
        `${scopedSites} select ${expression} as key,${expression} as label,count(*)::int as count
      from sites p where ${condition} group by 1,2 order by count(*) desc,1 limit ${limit}`,
        base,
      )
    ).rows;
  }
  // data-gate: traffic, platform and RDAP runs supply measured groups; null fields never enter a bucket.
  const [
    niches,
    traffic,
    publishers,
    platforms,
    domain_age,
    domain_endings,
    median,
    managers,
    alsoRuns,
  ] = await Promise.all([
    groups("p.niche", "p.niche is not null"),
    groups("p.traffic_group", "p.traffic_group is not null"),
    // data-gate: publisher-names run; business suffixes only, excluding personal/ambiguous names.
    groups(
      "p.publisher_name",
      "p.publisher_name ~* '( LLC| Ltd\\.?| Inc\\.?| Limited| GmbH| Corporation| Corp\\.?)$'",
      20,
    ),
    groups("p.platform", "p.platform is not null"),
    groups(
      "case when extract(year from age(current_date,p.domain_created_on))<3 then '0–2 years' when extract(year from age(current_date,p.domain_created_on))<6 then '3–5 years' when extract(year from age(current_date,p.domain_created_on))<11 then '6–10 years' when extract(year from age(current_date,p.domain_created_on))<16 then '11–15 years' else '16+ years' end",
      "p.domain_created_on is not null",
    ),
    // TLD statistics use the public suffix list, including multi-label endings, below.
    query<{ domain: string }>(
      `${scopedSites} select p.normalized_domain as domain from sites p order by p.id`,
      base,
    ),
    query<{ median: number | null; registered_year: number | null }>(
      `${scopedSites} select percentile_cont(0.5) within group(order by extract(epoch from age(current_date,domain_created_on))/31557600)::float8 as median,
      extract(year from to_timestamp(percentile_cont(0.5) within group(order by extract(epoch from domain_created_on::timestamp))))::int as registered_year from sites where domain_created_on is not null`,
      base,
    ),
    getAdNetworkManagerStatistics(),
    query<AdNetworkRef & { count: number }>(
      `${scopedSites} select n.slug,n.name,count(*)::int as count from sites p
      join ${PUBLIC_RELATIONSHIPS} r on r.publisher_id=p.id and r.status in ('confirmed','stale')
      join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id where n.slug<>$1 group by n.id,n.slug,n.name order by count(*) desc,n.name limit 50`,
      base,
    ),
  ]);
  const suffixes = new Map<string, number>();
  for (const row of domain_endings.rows) {
    const suffix = getPublicSuffix(row.domain);
    if (suffix) suffixes.set(`.${suffix}`, (suffixes.get(`.${suffix}`) ?? 0) + 1);
  }
  const currentNetwork = await getAdNetwork(network);
  const total = currentNetwork?.listed_count ?? 0;
  // Per-network shares use only sorted sites. Broad comparison gates stay in their loaders.
  const percentages = (rows: AdNetworkCount[]) =>
    rows.map((row) => ({ ...row, share: share(row.count, total) }));
  const managerLabel = (key: string) =>
    key === "this-network"
      ? (currentNetwork?.name ?? key)
      : key === "another-network"
        ? "Another network"
        : "Not listed";
  return {
    niches: adNetworkNicheShares(niches),
    traffic: percentages(traffic.sort((a, b) => trafficOrder(a.key) - trafficOrder(b.key))),
    publishers,
    platforms: percentages(platforms),
    platform_mix: adNetworkPlatformMix(platforms, total),
    domain_age: percentages(
      domain_age.sort((a, b) => domainAgeOrder(a.key) - domainAgeOrder(b.key)),
    ),
    domain_endings: [...suffixes]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 50)
      .map(([key, count]) => ({ key, label: key, count, share: share(count, total) })),
    median_domain_age: median.rows[0].median,
    median_domain_registered_year: median.rows[0].registered_year,
    managers: percentages(adNetworkManagerBreakdown(managers.network_counts[network] ?? []))
      .map((row) => ({ ...row, label: managerLabel(row.key) }))
      .sort((a, b) => managerOrder.indexOf(a.key) - managerOrder.indexOf(b.key)),
    also_runs: alsoRuns.rows.map((row) => ({ ...row, share: share(row.count, total) })),
  };
});

/** Everything a network page shows: the network, its first table page and its report.
 * Null when the network doesn't exist or its page isn't published. */
export const getAdNetworkPageData = memo(
  async (slug: string): Promise<AdNetworkPageData | null> => {
    const observedDay = new Date();
    const asOf = observedDay.toISOString().slice(0, 10);
    const network = await getAdNetwork(slug);
    if (!network) return null;
    const [
      sites,
      breakdowns,
      history,
      ranking,
      movements,
      switches,
      metadata,
      domain_age_strip,
      ratings,
    ] = await Promise.all([
      getAdNetworkSites(defaultAdNetworkSitesQuery(slug, null, AD_NETWORK_PAGE_SITES_PAGE_SIZE)),
      loadBreakdowns(slug),
      loadHistory(slug),
      networkShares(null),
      loadMovements(slug, asOf),
      loadSwitches(slug, null, asOf),
      loadReportMetadata(slug),
      getAdNetworkDomainAgeStrip(slug, null),
      getAdNetworkDomainRatings(),
    ]);
    const domain_rating = adNetworkDomainRatingReport(
      slug,
      domainRatingSummaries(ratings),
      ratings.find((row) => row.slug === slug)?.bands ?? [],
    );
    // data-gate: a 90-day-old snapshot establishes the observation span for real gains/losses.
    const older = history
      .filter((row) => row.date <= adNetworkUtcWindow(90, observedDay).baseline)
      .at(-1);
    const totals = adNetworkMovementTotals(movements);
    return {
      network,
      sites,
      stats: {
        domain_rating,
        domain_age_strip,
        switch_flow: adNetworkSwitchFlow(ref(network), switches),
        movement_periods: adNetworkMovementPeriods(movements, observedDay),
        confirmed_share: network.listed_count
          ? share(network.verified_count, network.listed_count)
          : null,
        change_year: adNetworkYearChange(history, network.listed_count, observedDay),
        networks_tracked: ranking.length,
        ...metadata,
        listed: network.listed_count,
        confirmed: network.verified_count,
        rank: network.listed_count ? ranking.findIndex((row) => row.slug === slug) + 1 : null,
        change_90_days: older ? totals.joined - totals.left : null,
        ...breakdowns,
        history: adNetworkMonthEnds(history),
        ranking,
        movements,
        movement_totals: totals,
        switches,
      },
    };
  },
);
