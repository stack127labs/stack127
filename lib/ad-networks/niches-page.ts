// /ad-networks/niches and /ad-networks/niches/[niche]. SQL is stack127's, unchanged.
import { query } from "../db.ts";
import { type AdNetworkNicheSlug, adNetworkNiches, getAdNetworkNiche } from "./niches.ts";
import { hasAdNetworkNicheCoverage } from "./report.ts";
import {
  getAdNetworkDomainAgeStrip,
  joiningRules,
  loadDrShares,
  loadReportMetadata,
  loadSwitches,
  loadTrafficShares,
  networkShares,
} from "./shared.ts";
import { defaultAdNetworkSitesQuery, getAdNetworkSites } from "./sites.ts";
import {
  iso,
  loadNetworkIdentities,
  memo,
  PUBLIC_AD_NETWORKS,
  PUBLIC_EVENTS,
  PUBLIC_RELATIONSHIPS,
  ref,
  type SiteRecord,
  share,
  siteProjection,
  toSite,
} from "./sql.ts";
import type {
  AdNetworkJoiningRule,
  AdNetworkNichePageData,
  AdNetworkNicheRow,
  AdNetworkNichesPageData,
  AdNetworkRef,
} from "./types.ts";

// Aggregate relationships once. A correlated EXISTS in an aggregate FILTER can
// rescan the relationship table for every site as the directory grows.
const nichePopulation = `with listed_publishers as (
  select publisher_id,bool_or(status='confirmed') as is_confirmed
  from ${PUBLIC_RELATIONSHIPS} r where status in ('confirmed','stale') group by publisher_id
), population as (
  select p.niche,l.is_confirmed from listed_publishers l
  join public.ad_network_publishers p on p.id=l.publisher_id
)`;

/** Listed, confirmed and sorted site counts, and every niche with its networks. Niches stay
 * empty until at least 100 sites are sorted into one. */
export const getAdNetworkNichesPageData = memo(async (): Promise<AdNetworkNichesPageData> => {
  const counts = (
    await query<{ listed: number; confirmed: number; classified: number }>(`${nichePopulation}
    select count(*)::int as listed,count(*) filter(where is_confirmed)::int as confirmed,
    count(niche)::int as classified from population`)
  ).rows[0];
  const rows = (
    await query<{
      niche: AdNetworkNicheSlug;
      listed: number;
      confirmed: number;
    }>(`${nichePopulation}
    select niche,count(*)::int as listed,count(*) filter(where is_confirmed)::int as confirmed
    from population where niche is not null group by niche`)
  ).rows;
  const ready = hasAdNetworkNicheCoverage(counts.listed, counts.classified);
  // data-gate: hide niche groups and their controls until the classification run reaches coverage.
  if (!ready)
    return {
      ...counts,
      unclassified: counts.listed - counts.classified,
      niches: [],
      networks: [],
      niche_coverage: null,
      updated_at: (await loadReportMetadata(null)).updated_at,
    };
  // Read the niche/network matrix once, rather than scanning membership for
  // each of the twenty niches when classification first becomes available.
  const memberships = (
    await query<AdNetworkRef & { niche: AdNetworkNicheSlug; count: number }>(`
    with classified as materialized (
      select id,niche from public.ad_network_publishers where niche is not null
    ) select p.niche,n.slug,n.name,count(*)::int as count from classified p
      join ${PUBLIC_RELATIONSHIPS} r on r.publisher_id=p.id and r.status in ('confirmed','stale')
      join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id
      group by p.niche,n.id,n.slug,n.name order by p.niche,count(*) desc,n.name`)
  ).rows;
  const niches: AdNetworkNicheRow[] = adNetworkNiches
    .filter((n) => rows.some((row) => row.niche === n.slug))
    .map((niche) => {
      const count = rows.find((row) => row.niche === niche.slug);
      const networks = memberships
        .filter((row) => row.niche === niche.slug)
        .map(({ niche: _, ...network }) => ({
          ...network,
          share: share(network.count, count?.listed ?? 0),
        }));
      return {
        ...niche,
        listed: count?.listed ?? 0,
        confirmed: count?.confirmed ?? 0,
        share: share(count?.listed ?? 0, counts.listed),
        networks,
        easiest_to_join: null as AdNetworkJoiningRule | null,
      };
    });
  const visible = niches
    .filter((niche) => niche.listed > 0)
    .sort((a, b) => b.listed - a.listed || a.slug.localeCompare(b.slug));
  for (const niche of visible)
    niche.easiest_to_join = joiningRules(niche.networks.slice(0, 3))[0] ?? null;
  return {
    ...counts,
    unclassified: counts.listed - counts.classified,
    niches: visible,
    niche_coverage: share(counts.classified, counts.listed),
    updated_at: (await loadReportMetadata(null)).updated_at,
    networks: (await networkShares(null)).filter((n) => n.count > 0).map(ref),
  };
});

/** One niche page: its row, first table page, traffic by manager, switches, newest arrivals
 * and registration years. Null for an unknown niche or one below the coverage gate. */
export const getAdNetworkNichePageData = memo(
  async (slug: string): Promise<AdNetworkNichePageData | null> => {
    const asOf = new Date().toISOString().slice(0, 10);
    const definition = getAdNetworkNiche(slug);
    if (!definition) return null;
    const all = await getAdNetworkNichesPageData();
    const niche = all.niches.find((row) => row.slug === slug);
    if (!niche) return null;
    const [sites, traffic, dr, switches, identities, newestRows, recentRows, domain_age_strip] =
      await Promise.all([
        getAdNetworkSites(defaultAdNetworkSitesQuery(null, niche.slug)),
        loadTrafficShares(slug),
        loadDrShares(slug),
        loadSwitches(null, slug, asOf),
        loadNetworkIdentities(),
        query<SiteRecord & { network_slug: string }>(
          `with ranked as (
      select p.id,n.slug as network_slug,row_number() over(partition by n.id order by (select max(e.observed_at) from ${PUBLIC_EVENTS} e where e.publisher_id=p.id and e.ad_network_id=n.id and e.event in ('joined','newly_found')) desc,p.normalized_domain) as position
      from public.ad_network_publishers p join ${PUBLIC_RELATIONSHIPS} r on r.publisher_id=p.id
      join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id where p.niche=$1 and r.status in ('confirmed','stale')
      and exists(select 1 from ${PUBLIC_EVENTS} e where e.publisher_id=p.id and e.ad_network_id=n.id and e.event in ('joined','newly_found')))
      select ${siteProjection},ranked.network_slug from ranked join public.ad_network_publishers p on p.id=ranked.id
      where position<=5 order by ranked.network_slug,position`,
          [slug],
        ),
        query<SiteRecord & { first_confirmed_at: string; arrived_network: AdNetworkRef }>(
          `with recent as (
      select distinct on(e.publisher_id) e.publisher_id,e.ad_network_id,e.observed_at as arrived from ${PUBLIC_EVENTS} e
      join ${PUBLIC_RELATIONSHIPS} r on r.publisher_id=e.publisher_id and r.ad_network_id=e.ad_network_id
      join public.ad_network_publishers p on p.id=e.publisher_id where p.niche=$1 and r.status in ('confirmed','stale')
      and e.event in ('joined','newly_found') order by e.publisher_id,e.observed_at desc,e.ad_network_id),
      latest as (select * from recent order by arrived desc,publisher_id limit 5)
      select ${siteProjection},latest.arrived::text as first_confirmed_at,
        jsonb_build_object('slug',arrived_network.slug,'name',arrived_network.name) as arrived_network from latest
      join public.ad_network_publishers p on p.id=latest.publisher_id
      join ${PUBLIC_AD_NETWORKS} arrived_network on arrived_network.id=latest.ad_network_id
      order by latest.arrived desc,p.normalized_domain`,
          [slug],
        ),
        getAdNetworkDomainAgeStrip(null, slug),
      ]);
    // data-gate: newest lists use observed arrivals, excluding baseline import dates.
    return {
      niche,
      sites,
      traffic,
      dr,
      switches,
      domain_age_strip,
      newest_arrivals: recentRows.rows.map(
        ({ first_confirmed_at, arrived_network, ...record }) => ({
          site: toSite(record, identities),
          network: arrived_network,
          observed_at: iso(first_confirmed_at) ?? first_confirmed_at,
        }),
      ),
      newest_sites: recentRows.rows.map(
        ({ first_confirmed_at, arrived_network: _, ...record }) => ({
          ...toSite(record, identities),
          first_confirmed_at,
        }),
      ),
      newest: niche.networks
        .map((n) => ({
          ...ref(n),
          sites: newestRows.rows
            .filter((row) => row.network_slug === n.slug)
            .map(({ network_slug: _, ...row }) => toSite(row, identities)),
        }))
        .filter((n) => n.sites.length > 0),
    };
  },
);
