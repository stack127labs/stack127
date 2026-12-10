// Report loaders shared by the network, niche and stats pages. SQL is stack127's, unchanged.
import { query } from "../db.ts";
import { ahrefsAttribution } from "./ahrefs.ts";
import { adNetworkFacts } from "./facts.ts";
import { adNetworkUtcWindow } from "./report.ts";
import {
  aggregateAdNetworkManagers,
  aggregateAdNetworkTrafficShares,
  type ManagerGroup,
  type TrafficManagerGroup,
} from "./site-facts.ts";
import {
  iso,
  memo,
  PUBLIC_AD_NETWORKS,
  PUBLIC_EVENTS,
  PUBLIC_RELATIONSHIPS,
  queryNetworkIdentities,
  ref,
  reportManagerEvidence,
  reportMemberships,
  share,
} from "./sql.ts";
import type {
  AdNetworkCount,
  AdNetworkDailyCount,
  AdNetworkDomainAgeStrip,
  AdNetworkDomainRatingSummary,
  AdNetworkJoiningRule,
  AdNetworkMovement,
  AdNetworkRef,
  AdNetworkShare,
  AdNetworkSwitch,
  AdNetworkTrafficShare,
} from "./types.ts";

const today = () => new Date().toISOString().slice(0, 10);

/** Each network's listed sites and share of all listed sites (optionally in one niche), most first. */
export const networkShares = memo(async (niche: string | null): Promise<AdNetworkShare[]> => {
  const result = await query<AdNetworkRef & { count: number; total: number }>(
    `
    with sites as (select p.id from public.ad_network_publishers p where ($1::text is null or p.niche=$1)
      and exists(select 1 from ${PUBLIC_RELATIONSHIPS} r where r.publisher_id=p.id and r.status in ('confirmed','stale')))
    select n.slug,n.name,count(r.publisher_id)::int as count,(select count(*)::int from sites) as total
    from ${PUBLIC_AD_NETWORKS} n left join ${PUBLIC_RELATIONSHIPS} r on r.ad_network_id=n.id
      and r.status in ('confirmed','stale') and r.publisher_id in (select id from sites)
    group by n.id,n.slug,n.name order by count(r.publisher_id) desc,n.name`,
    [niche],
  );
  return result.rows.map(({ total, ...row }) => ({ ...row, share: share(row.count, total) }));
});

/** A network's daily snapshot counts for the last two years. */
export const loadHistory = memo(async (network: string): Promise<AdNetworkDailyCount[]> => {
  const result = await query<AdNetworkDailyCount>(
    `select snapshot_on::text as date,listed_count as listed,
    confirmed_count as confirmed,stale_count as stale from public.ad_network_daily_counts d
    join ${PUBLIC_AD_NETWORKS} n on n.id=d.ad_network_id where n.slug=$1 and snapshot_on >= current_date-730
    order by snapshot_on limit 731`,
    [network],
  );
  return result.rows;
});

/** Joined, left and newly found sites per day over the last 90 days. */
export async function loadAdNetworkMovements(
  network: string | null,
  asOf = today(),
): Promise<AdNetworkMovement[]> {
  const window = adNetworkUtcWindow(90, new Date(asOf));
  // data-gate: verifier observations supply real joined/left/newly-found events; baseline imports never count.
  return (
    await query<AdNetworkMovement>(
      `select (e.observed_at at time zone 'UTC')::date::text as date,
      count(*) filter(where event='joined')::int as joined,count(*) filter(where event='left')::int as left,
      count(distinct e.publisher_id) filter(where event='newly_found')::int as newly_found,0::int as baseline
    from ${PUBLIC_EVENTS} e join ${PUBLIC_AD_NETWORKS} n on n.id=e.ad_network_id
    where ($1::text is null or n.slug=$1) and e.observed_at >= ($2::date::timestamp at time zone 'UTC')
      and e.observed_at < ($3::date::timestamp at time zone 'UTC') and e.event<>'baseline'
    group by 1 order by 1 limit 90`,
      [network, window.start, window.until],
    )
  ).rows;
}
export const loadMovements = memo(loadAdNetworkMovements);

/** Observed manager replacements over the last 90 days. */
export async function loadAdNetworkSwitches(
  network: string | null,
  niche: string | null,
  asOf = today(),
): Promise<AdNetworkSwitch[]> {
  const window = adNetworkUtcWindow(90, new Date(asOf));
  // data-gate: successive verifier observations must establish a real manager replacement.
  // Count a manager replacement only when exactly one departed and one arrived within 7 days.
  // Concurrent selling relationships never imply a switch. The 14-day context retains
  // competing departures near a report boundary before the final 90-day filter.
  // Competing moves count every network, including unpublished ones, so hiding a network
  // never turns an ambiguous move into a switch; only the reported pairs must be published.
  return (
    await query<AdNetworkSwitch>(
      `
    with moves as (
      select l.publisher_id,l.ad_network_id as from_id,j.ad_network_id as to_id,l.observed_at,
        count(*) over(partition by l.publisher_id,l.ad_network_id,l.observed_at) as candidates,
        count(*) over(partition by j.publisher_id,j.ad_network_id,j.observed_at) as departure_candidates
      from public.ad_network_relationship_events l
      join public.ad_network_relationship_events j on j.publisher_id=l.publisher_id and j.event='joined'
        and j.ad_network_id<>l.ad_network_id and j.relationship_type='primary_or_exclusive_manager'
        and j.observed_at between l.observed_at-interval '7 days' and l.observed_at+interval '7 days'
      join public.ad_network_publishers p on p.id=l.publisher_id
      where l.event='left' and l.relationship_type='primary_or_exclusive_manager'
        and l.observed_at >= (($3::date::timestamp at time zone 'UTC')-interval '14 days')
        and l.observed_at < (($4::date::timestamp at time zone 'UTC')+interval '14 days') and ($2::text is null or p.niche=$2)
    ) select jsonb_build_object('slug',a.slug,'name',a.name) as "from",
      jsonb_build_object('slug',b.slug,'name',b.name) as "to",count(distinct m.publisher_id)::int as count
      from moves m join ${PUBLIC_AD_NETWORKS} a on a.id=m.from_id join ${PUBLIC_AD_NETWORKS} b on b.id=m.to_id
      where m.candidates=1 and m.departure_candidates=1
        and m.observed_at >= ($3::date::timestamp at time zone 'UTC')
        and m.observed_at < ($4::date::timestamp at time zone 'UTC')
        and ($1::text is null or a.slug=$1 or b.slug=$1)
      group by a.id,a.slug,a.name,b.id,b.slug,b.name order by count(distinct m.publisher_id) desc,a.slug,b.slug limit 100`,
      [network, niche, window.start, window.until],
    )
  ).rows;
}
export const loadSwitches = memo(loadAdNetworkSwitches);

type DomainAgeRecord = {
  scope_key: string;
  name: string;
  measured: number;
  p25_year: number;
  median_year: number;
  p75_year: number;
  oldest_domain: string;
  oldest_on: string;
  newest_domain: string;
  newest_on: string;
  bins: { year: number; count: number }[];
};

/** DISTINCT makes the market/niche strip count a multi-network site once.
 * Percentiles use chronological registration years with continuous interpolation.
 * Exact dates select the endpoint domains, with domain order breaking ties. */
async function queryDomainAgeStrips(
  network: string | null,
  niche: string | null,
  byNetwork: boolean,
): Promise<DomainAgeRecord[]> {
  return (
    await query<DomainAgeRecord>(
      `with records as materialized (
    select distinct case when $3::boolean then n.slug else '' end as scope_key,
      case when $3::boolean then n.name else '' end as name,
      p.normalized_domain as domain,p.domain_created_on as registered_on,
      extract(year from p.domain_created_on)::int as year
    from public.ad_network_publishers p
    join ${PUBLIC_RELATIONSHIPS} r on r.publisher_id=p.id and r.status in ('confirmed','stale')
    join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id
    where p.domain_created_on is not null and ($1::text is null or n.slug=$1) and ($2::text is null or p.niche=$2)
  ), summaries as (
    select scope_key,name,count(*)::int as measured,
      percentile_cont(0.25) within group(order by year)::float8 as p25_year,
      percentile_cont(0.5) within group(order by year)::float8 as median_year,
      percentile_cont(0.75) within group(order by year)::float8 as p75_year,
      (array_agg(domain order by registered_on,domain))[1] as oldest_domain,min(registered_on)::text as oldest_on,
      (array_agg(domain order by registered_on desc,domain))[1] as newest_domain,max(registered_on)::text as newest_on
    from records group by scope_key,name
  ), bins as (
    select scope_key,year,count(*)::int as count from records group by scope_key,year
  ), histograms as (
    select scope_key,jsonb_agg(jsonb_build_object('year',year,'count',count) order by year) as bins
    from bins group by scope_key
  ) select summaries.*,coalesce(histograms.bins,'[]'::jsonb) as bins
    from summaries left join histograms using (scope_key) order by scope_key`,
      [network, niche, byNetwork],
    )
  ).rows;
}

function toDomainAgeStrip(row: DomainAgeRecord | undefined): AdNetworkDomainAgeStrip | null {
  // data-gate: RDAP dates must exist in this scope; unknown dates never enter percentiles or endpoints.
  if (!row?.measured) return null;
  return {
    measured: row.measured,
    p25_year: row.p25_year,
    median_year: row.median_year,
    p75_year: row.p75_year,
    middle_half: [row.p25_year, row.p75_year],
    bin_years: 1,
    bins: row.bins,
    oldest: {
      domain: row.oldest_domain,
      year: Number(row.oldest_on.slice(0, 4)),
      registered_on: row.oldest_on,
    },
    newest: {
      domain: row.newest_domain,
      year: Number(row.newest_on.slice(0, 4)),
      registered_on: row.newest_on,
    },
  };
}

/** Registration years of listed sites (whole market, one network or one niche). Null when none are known. */
export const getAdNetworkDomainAgeStrip = memo(
  async (
    network: string | null = null,
    niche: string | null = null,
  ): Promise<AdNetworkDomainAgeStrip | null> =>
    toDomainAgeStrip((await queryDomainAgeStrips(network, niche, false))[0]),
);

/** The registration-year strip for every network that has dated sites. */
export const getAdNetworkDomainAgeByNetwork = memo(
  async (
    niche: string | null = null,
  ): Promise<(AdNetworkRef & { strip: AdNetworkDomainAgeStrip })[]> =>
    (await queryDomainAgeStrips(null, niche, true)).flatMap((row) => {
      const strip = toDomainAgeStrip(row);
      return strip ? [{ slug: row.scope_key, name: row.name, strip }] : [];
    }),
);

export type DomainRatingRecord = AdNetworkDomainRatingSummary & {
  bands: { min: number; count: number }[];
};

/** Every network's Domain Rating over its listed sites, with 10-point band counts (70 and up in one).
 * Unrated sites count only in `listed`; median and average use rated sites only. */
export const getAdNetworkDomainRatings = memo(
  async (): Promise<DomainRatingRecord[]> =>
    (
      await query<DomainRatingRecord>(`with records as materialized (
    select n.id,n.slug,n.name,p.domain_rating from ${PUBLIC_RELATIONSHIPS} r
    join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id join public.ad_network_publishers p on p.id=r.publisher_id
    where r.status in ('confirmed','stale')
  ), bands as (
    select id,least(domain_rating/10,7)*10 as min,count(*)::int as count
    from records where domain_rating is not null group by 1,2
  ) select r.slug,r.name,count(*)::int as listed,count(r.domain_rating)::int as rated,
    coalesce(percentile_cont(0.5) within group(order by r.domain_rating),0)::float8 as median,
    coalesce(avg(r.domain_rating),0)::float8 as average,
    coalesce((select jsonb_agg(jsonb_build_object('min',b.min,'count',b.count) order by b.min)
      from bands b where b.id=r.id),'[]'::jsonb) as bands
    from records r group by r.id,r.slug,r.name order by r.slug`)
    ).rows.map((row) => ({ ...row, ...ahrefsAttribution(row.rated ? [row.average] : []) })),
);

export const domainRatingSummaries = (rows: DomainRatingRecord[]): AdNetworkDomainRatingSummary[] =>
  rows.map(({ bands: _, ...row }) => row);

/** Which listed sites name a manager in ads.txt, per network and overall. */
export const getAdNetworkManagerStatistics = memo(async () => {
  const [groups, identities] = await Promise.all([
    query<ManagerGroup>(`
      with memberships as (${reportMemberships}), publishers as (
        select p.id,jsonb_build_object('manager_domains',p.report_manager_domains) as last_check_evidence,
          p.report_has_ads_txt_summary as has_summary from public.ad_network_publishers p
      ), records as (
        select ${reportManagerEvidence},p.has_summary,m.network_slugs
        from memberships m join publishers p on p.id=m.publisher_id)
      select evidence,manager_relationships,has_summary,network_slugs,count(*)::int as count from records group by 1,2,3,4`),
    queryNetworkIdentities(),
  ]);
  return aggregateAdNetworkManagers(groups.rows, identities);
});

/** Each traffic group's sites split by their resolved manager network (optionally in one niche). */
export const loadTrafficShares = memo(
  async (niche: string | null): Promise<AdNetworkTrafficShare[]> => {
    const [groups, identities] = await Promise.all([
      query<TrafficManagerGroup>(
        `
      with memberships as (${reportMemberships}), publishers as (
        select p.id,p.traffic_group,jsonb_build_object('manager_domains',p.report_manager_domains) as last_check_evidence
        from public.ad_network_publishers p
        where p.traffic_group is not null and ($1::text is null or p.niche=$1)
      ), records as (select p.traffic_group,${reportManagerEvidence} from memberships m join publishers p on p.id=m.publisher_id)
      select traffic_group,evidence,manager_relationships,count(*)::int as count
      from records group by 1,2,3`,
        [niche],
      ),
      queryNetworkIdentities(),
    ]);
    // data-gate: traffic run plus resolved manager evidence; unknown groups/managers are excluded.
    return aggregateAdNetworkTrafficShares(groups.rows, identities);
  },
);

/** The latest successful check and the confirmed verification methods (whole market or one network). */
export const loadReportMetadata = memo(async (network: string | null) => {
  const [updated, methods] = await Promise.all([
    query<{ updated_at: Date | null }>(
      `select max(p.last_successful_check_at) as updated_at from public.ad_network_publishers p
      where exists(select 1 from ${PUBLIC_RELATIONSHIPS} r join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id
        where r.publisher_id=p.id and r.status in ('confirmed','stale') and ($1::text is null or n.slug=$1))`,
      [network],
    ),
    query<AdNetworkCount>(
      `select r.verification_method as key,r.verification_method as label,count(*)::int as count
      from ${PUBLIC_RELATIONSHIPS} r join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id
      where r.status='confirmed' and r.verification_method is not null and ($1::text is null or n.slug=$1)
      group by r.verification_method order by count(*) desc,r.verification_method`,
      [network],
    ),
  ]);
  return { updated_at: iso(updated.rows[0].updated_at), verification_methods: methods.rows };
});

/** The published traffic minimum of each network that has one, easiest first. */
export function joiningRules(networks: AdNetworkRef[]): AdNetworkJoiningRule[] {
  // Null is unknown or revenue-based, never an invented zero traffic minimum.
  return networks
    .flatMap((network) => {
      const minimum = adNetworkFacts[network.slug]?.minTraffic;
      return minimum ? [{ ...ref(network), ...minimum }] : [];
    })
    .sort(
      (a, b) => a.amount - b.amount || a.unit.localeCompare(b.unit) || a.slug.localeCompare(b.slug),
    );
}

/** Each Domain Rating bracket's sites split by their resolved manager network (optionally in one
 * niche). Same shape as loadTrafficShares; `traffic_group` holds the bracket key (DR_BRACKETS). */
export const loadDrShares = memo(async (niche: string | null): Promise<AdNetworkTrafficShare[]> => {
  const [groups, identities] = await Promise.all([
    query<TrafficManagerGroup>(
      `
      with memberships as (${reportMemberships}), publishers as (
        select p.id,case when p.domain_rating<=10 then 'dr-0-10' when p.domain_rating<=30 then 'dr-11-30'
          when p.domain_rating<=50 then 'dr-31-50' else 'dr-51-plus' end as traffic_group,
          jsonb_build_object('manager_domains',p.report_manager_domains) as last_check_evidence
        from public.ad_network_publishers p
        where p.domain_rating is not null and ($1::text is null or p.niche=$1)
      ), records as (select p.traffic_group,${reportManagerEvidence} from memberships m join publishers p on p.id=m.publisher_id)
      select traffic_group,evidence,manager_relationships,count(*)::int as count
      from records group by 1,2,3`,
      [niche],
    ),
    queryNetworkIdentities(),
  ]);
  // data-gate: rated sites with resolved manager evidence; unrated sites and unknown managers are excluded.
  return aggregateAdNetworkTrafficShares(groups.rows, identities);
});
