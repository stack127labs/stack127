// Data for the stats page charts after the first three: what sites at each level run, which
// networks gain and lose sites, which networks sites run together, and platforms.
import { query } from "../db.ts";
import { memo } from "../memo.ts";
import { loadDrShares, loadSwitches, loadTrafficShares } from "./shared.ts";
import { trafficSizeLists } from "./size-bars.ts";
import { PUBLIC_AD_NETWORKS, PUBLIC_EVENTS, PUBLIC_RELATIONSHIPS } from "./sql.ts";

/** Fewer managed sites than this and a platform is left out, so a handful can't swing a list. */
export const PLATFORM_MIN_SITES = 50;
/** Days of joins and departures in the movement chart. */
export const MOVE_DAYS = 30;

/** Each Domain Rating bracket and Chrome rank group's top networks, across all sites. */
export const getLevelLists = memo(async () => {
  const [traffic, dr] = await Promise.all([loadTrafficShares(null), loadDrShares(null)]);
  return { traffic: trafficSizeLists(traffic), dr: trafficSizeLists(dr, { by: "dr" }) };
});

export type MoveRow = { slug: string; name: string; joined: number; left: number };

/** Managed sites that joined or left each network lately, busiest first, plus clear switches. */
export const getNetworkMoves = memo(async () => {
  const [moves, switches] = await Promise.all([
    query<MoveRow>(
      `select n.slug,n.name,
        count(distinct e.publisher_id) filter (where e.event in ('joined','newly_found'))::int as joined,
        count(distinct e.publisher_id) filter (where e.event='left')::int as "left"
      from ${PUBLIC_EVENTS} e join ${PUBLIC_AD_NETWORKS} n on n.id=e.ad_network_id
      where e.relationship_type='primary_or_exclusive_manager' and e.event in ('joined','newly_found','left')
        and e.observed_at >= now()-make_interval(days => $1)
      group by n.slug,n.name order by count(distinct e.publisher_id) desc,n.slug limit 12`,
      [MOVE_DAYS],
    ),
    loadSwitches(null, null),
  ]);
  return { rows: moves.rows, switches };
});

export type PairRow = { a: string; aSlug: string; b: string; bSlug: string; sites: number };

/** How many tracked networks each live site runs, and the pairs that show up together most. */
export const getStacking = memo(async () => {
  const live = `select distinct r.publisher_id,n.id,n.slug,n.name from ${PUBLIC_RELATIONSHIPS} r
    join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id where r.status in ('confirmed','stale')`;
  const pairs = (skip: string | null) =>
    query<PairRow>(
      `with live as (${live} and ($1::text is null or n.slug<>$1))
      select a.name as a,a.slug as "aSlug",b.name as b,b.slug as "bSlug",count(*)::int as sites
      from live a join live b on a.publisher_id=b.publisher_id and a.id<b.id
      group by 1,2,3,4 order by 5 desc,1,3 limit 10`,
      [skip],
    );
  const [counts, all, noAdsense] = await Promise.all([
    query<{ networks: number; sites: number }>(
      `with live as (${live}), per as (select publisher_id,count(*) as k from live group by 1)
      select least(k,4)::int as networks,count(*)::int as sites from per group by 1 order by 1`,
    ),
    pairs(null),
    pairs("google-adsense"),
  ]);
  return { counts: counts.rows, pairs: all.rows, pairsWithoutAdsense: noAdsense.rows };
});

export type PlatformList = {
  platform: string;
  sites: number;
  rows: { slug: string; name: string; sites: number }[];
};

/** Each platform with enough managed sites, biggest first, with its top managers. */
export const getPlatformLists = memo(async (): Promise<PlatformList[]> => {
  // Grouping sets give each network's sites per platform, and (slug null) each platform's own
  // count of distinct sites, so a site with two managers counts once in the total.
  const result = await query<{
    platform: string;
    slug: string | null;
    name: string | null;
    sites: number;
  }>(
    `select p.platform,n.slug,n.name,count(distinct p.id)::int as sites
    from ${PUBLIC_RELATIONSHIPS} r join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id
    join public.ad_network_publishers p on p.id=r.publisher_id
    where r.status in ('confirmed','stale') and r.relationship_type='primary_or_exclusive_manager'
      and p.platform is not null
    group by grouping sets ((p.platform,n.slug,n.name),(p.platform))`,
  );
  const byPlatform = new Map<string, PlatformList>();
  for (const row of result.rows) {
    const list = byPlatform.get(row.platform) ?? { platform: row.platform, sites: 0, rows: [] };
    byPlatform.set(row.platform, list);
    if (row.slug === null || row.name === null) {
      list.sites = row.sites;
      continue;
    }
    list.rows.push({ slug: row.slug, name: row.name, sites: row.sites });
  }
  return [...byPlatform.values()]
    .filter((list) => list.sites >= PLATFORM_MIN_SITES)
    .map((list) => ({ ...list, rows: list.rows.sort((a, b) => b.sites - a.sites).slice(0, 4) }))
    .sort((a, b) => b.sites - a.sites);
});
