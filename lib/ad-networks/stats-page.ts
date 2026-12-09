// /ad-networks/stats, the market report. SQL is stack127's, unchanged.
import { query } from "../db.ts";
import { ahrefsAttribution } from "./ahrefs.ts";
import { getAdNetworkNichesPageData } from "./niches-page.ts";
import {
  adNetworkMonthEnds,
  adNetworkMovementTotals,
  adNetworkUtcWindow,
  hasAdNetworkDomainRatingCoverage,
} from "./report.ts";
import {
  domainRatingSummaries,
  getAdNetworkDomainAgeByNetwork,
  getAdNetworkDomainAgeStrip,
  getAdNetworkDomainRatings,
  getAdNetworkManagerStatistics,
  joiningRules,
  loadHistory,
  loadMovements,
  loadReportMetadata,
  loadSwitches,
  loadTrafficShares,
  networkShares,
} from "./shared.ts";
import {
  memo,
  PUBLIC_AD_NETWORKS,
  PUBLIC_EVENTS,
  PUBLIC_RELATIONSHIPS,
  ref,
  share,
} from "./sql.ts";
import type { AdNetworkCount, AdNetworkRef, AdNetworkStatsPageData } from "./types.ts";

type Weekly = AdNetworkStatsPageData["freshness"]["weekly"];

/** New sites per week for the last 12 full weeks, split into found by our scans and added
 * through the checker. Scan each partial source-ID index once instead of probing per site. */
async function loadWeeklyDiscoveries(): Promise<Weekly> {
  return (
    await query<Weekly[number]>(`with first_listed as (
      select publisher_id,min(observed_at) as first_seen_at from ${PUBLIC_EVENTS} e
      where event='newly_found' group by publisher_id
    ), checker_sources as materialized (
      select id from public.ad_network_publishers where discovery_sources @> '[{"source_key":"checker"}]'
    ), attributed_sources as materialized (
      select id from public.ad_network_publishers where jsonb_array_length(discovery_sources)>0
    ) select date_trunc('week',f.first_seen_at at time zone 'UTC')::date::text as week,
      count(*) filter(where checker.id is null)::int as discovered,
      count(*) filter(where checker.id is not null)::int as checker
      from first_listed f left join checker_sources checker on checker.id=f.publisher_id
      left join attributed_sources attributed on attributed.id=f.publisher_id
      where f.first_seen_at>=date_trunc('week',now() at time zone 'UTC')-interval '12 weeks'
      and f.first_seen_at<date_trunc('week',now() at time zone 'UTC') group by 1
      having bool_and(attributed.id is not null) order by 1 limit 12`)
  ).rows;
}

/** Everything the market report shows. */
export const getAdNetworkStatsPageData = memo(async (): Promise<AdNetworkStatsPageData> => {
  const observedDay = new Date();
  const asOf = observedDay.toISOString().slice(0, 10);
  const active = `with active as materialized (select p.last_successful_check_at as last_checked_at from public.ad_network_publishers p where exists(
    select 1 from ${PUBLIC_RELATIONSHIPS} r where r.publisher_id=p.id and r.status in ('confirmed','stale')))`;
  const activeAds = `with active as materialized (select p.report_ads_txt_lines as lines,
    p.report_ads_txt_invalid as invalid from public.ad_network_publishers p
    where p.report_has_ads_txt_summary and exists(select 1 from ${PUBLIC_RELATIONSHIPS} r
      where r.publisher_id=p.id and r.status in ('confirmed','stale')))`;
  const [
    niches,
    market_share,
    traffic,
    switches,
    networkCounts,
    pairs,
    ages,
    wordpress,
    ads,
    sizes,
    freshness,
    weekly,
    movements,
    managerStats,
    metadata,
    queue,
    domain_age_strip,
    domain_age_by_network,
  ] = await Promise.all([
    getAdNetworkNichesPageData(),
    networkShares(null),
    loadTrafficShares(null),
    loadSwitches(null, null, asOf),
    query<AdNetworkCount>(`with counts as (select publisher_id,count(*) as n from ${PUBLIC_RELATIONSHIPS} r
      where status in ('confirmed','stale') group by publisher_id)
      select case when n>=4 then '4+' else n::text end as key,case when n>=4 then '4+' else n::text end as label,count(*)::int as count from counts group by 1,2 order by min(n)`),
    query<
      AdNetworkStatsPageData["pairs"][number]
    >(`select jsonb_build_object('slug',a.slug,'name',a.name) as first,
      jsonb_build_object('slug',b.slug,'name',b.name) as second,count(*)::int as count
      from ${PUBLIC_RELATIONSHIPS} r join ${PUBLIC_RELATIONSHIPS} s
        on s.publisher_id=r.publisher_id and s.ad_network_id>r.ad_network_id and s.status in ('confirmed','stale')
      join ${PUBLIC_AD_NETWORKS} a on a.id=r.ad_network_id join ${PUBLIC_AD_NETWORKS} b on b.id=s.ad_network_id
      where r.status in ('confirmed','stale') group by a.id,a.slug,a.name,b.id,b.slug,b.name order by count(*) desc,a.slug,b.slug limit 100`),
    query<AdNetworkStatsPageData["median_domain_age"][number]>(`select n.slug,n.name,
      percentile_cont(0.5) within group(order by extract(epoch from age(current_date,p.domain_created_on))/31557600)::float8 as years
      from public.ad_network_publishers p join ${PUBLIC_RELATIONSHIPS} r on r.publisher_id=p.id
      join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id where r.status in ('confirmed','stale') and p.domain_created_on is not null
      group by n.id,n.slug,n.name order by years desc,n.name`),
    query<AdNetworkRef & { count: number; total: number }>(`select n.slug,n.name,
      count(*) filter(where lower(p.platform)='wordpress')::int as count,count(p.platform)::int as total
      from public.ad_network_publishers p join ${PUBLIC_RELATIONSHIPS} r on r.publisher_id=p.id
      join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id where r.status in ('confirmed','stale')
      group by n.id,n.slug,n.name having count(p.platform)>0 order by count(*) filter(where lower(p.platform)='wordpress')::float/count(p.platform) desc,n.name`),
    query<{ median_lines: number | null; with_broken_lines: number }>(`${activeAds}
      select percentile_cont(0.5) within group(order by lines)::float8 as median_lines,
      count(*) filter(where invalid>0)::int as with_broken_lines from active`),
    query<AdNetworkCount>(`${activeAds} select bucket as key,bucket as label,count(*)::int as count from (
      select case when lines<20 then '<20' when lines<50 then '20–49'
        when lines<100 then '50–99' when lines<200 then '100–199'
        when lines<500 then '200–499' else '500+' end as bucket from active
      ) x group by bucket order by min(case bucket when '<20' then 0 when '20–49' then 1 when '50–99' then 2 when '100–199' then 3 when '200–499' then 4 else 5 end)`),
    query<{ checked_last_7_days: number; new_last_week: number }>(`${active}, first_listed as (
      select publisher_id,min(observed_at) as first_seen_at from ${PUBLIC_EVENTS} e
      where event='newly_found' group by publisher_id)
      select count(*) filter(where last_checked_at>=now()-interval '7 days')::int as checked_last_7_days,
      (select count(*)::int from first_listed where first_seen_at>=date_trunc('week',now() at time zone 'UTC')-interval '7 days'
        and first_seen_at<date_trunc('week',now() at time zone 'UTC')) as new_last_week from active`),
    loadWeeklyDiscoveries(),
    loadMovements(null, asOf),
    getAdNetworkManagerStatistics(),
    loadReportMetadata(null),
    query<{ total: number; checked: number; waiting: number }>(`select count(*)::int as total,
      count(*) filter(where last_checked_at is not null)::int as checked,
      count(*) filter(where last_checked_at is null)::int as waiting from public.ad_network_publishers`),
    getAdNetworkDomainAgeStrip(),
    getAdNetworkDomainAgeByNetwork(),
  ]);
  // data-gate: only networks with enough rated sites enter the DR comparison.
  const domain_rating_by_network = domainRatingSummaries(await getAdNetworkDomainRatings())
    .filter((row) => hasAdNetworkDomainRatingCoverage(row.rated, row.listed))
    .sort((a, b) => b.average - a.average || a.slug.localeCompare(b.slug));
  const history = await Promise.all(
    market_share.slice(0, 5).map(async (n) => ({
      ...ref(n),
      history: adNetworkMonthEnds(await loadHistory(n.slug)),
    })),
  );
  const net_change: AdNetworkStatsPageData["net_change"] = [];
  const cutoff = adNetworkUtcWindow(90, observedDay).baseline;
  const allHistories = await Promise.all(market_share.map((n) => loadHistory(n.slug)));
  for (const [index, network] of market_share.entries()) {
    const earlier = allHistories[index].filter((row) => row.date <= cutoff).at(-1);
    // data-gate: daily snapshots establish 90-day observation coverage; only real events count as gains/losses.
    if (earlier) {
      const events = adNetworkMovementTotals(await loadMovements(network.slug, asOf));
      net_change.push({ ...ref(network), change: events.joined - events.left });
    }
  }
  const multiple = networkCounts.rows
    .filter((row) => row.key !== "1")
    .reduce((sum, row) => sum + row.count, 0);
  // data-gate: summary run must populate at least one measured file before any ads.txt block is shown.
  const ads_txt_metrics = managerStats.measured
    ? {
        manager_share: share(managerStats.with_manager, managerStats.measured),
        broken_share: share(ads.rows[0].with_broken_lines, managerStats.measured),
        median_lines: ads.rows[0].median_lines,
      }
    : null;
  const queueCount = queue.rows[0];
  return {
    ...ahrefsAttribution(domain_rating_by_network.map((row) => row.average)),
    domain_rating_by_network,
    domain_age_strip,
    domain_age_by_network,
    confirmed_share: niches.listed ? share(niches.confirmed, niches.listed) : null,
    multiple_networks_share: niches.listed ? share(multiple, niches.listed) : null,
    ...metadata,
    joining_rules: joiningRules(market_share.filter((n) => n.count > 0)).map((n) => ({
      ...n,
      sites: market_share.find((row) => row.slug === n.slug)?.count ?? 0,
    })),
    check_queue: queueCount.total
      ? { ...queueCount, checked_share: share(queueCount.checked, queueCount.total) }
      : null,
    ads_txt_metrics,
    movements,
    movement_totals: adNetworkMovementTotals(movements),
    listed: niches.listed,
    confirmed: niches.confirmed,
    networks_tracked: market_share.length,
    multiple_networks: multiple,
    market_share,
    history: history.filter((n) => n.history.length > 0),
    net_change,
    switches,
    traffic,
    networks_per_site: networkCounts.rows.map((row) => ({
      ...row,
      share: share(row.count, niches.listed),
    })),
    pairs: pairs.rows,
    median_domain_age: ages.rows,
    wordpress_share: wordpress.rows.map(({ total, ...row }) => ({
      ...row,
      share: share(row.count, total),
    })),
    ads_txt: {
      ...ads.rows[0],
      with_manager: managerStats.with_manager,
      measured: managerStats.measured,
      file_sizes: sizes.rows.map((row) => ({
        ...row,
        share: share(row.count, managerStats.measured),
      })),
    },
    freshness: {
      ...freshness.rows[0],
      checked_share: niches.listed
        ? share(freshness.rows[0].checked_last_7_days, niches.listed)
        : null,
      // data-gate: real new-site observations populate the weekly count; imported baselines are excluded.
      new_last_week: movements.some((row) => (row.newly_found ?? 0) > 0)
        ? freshness.rows[0].new_last_week
        : null,
      // data-gate: every site in a week needs source attribution before scan/checker stacks are shown.
      weekly,
    },
  };
});
