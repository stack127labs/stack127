// Each network's managed sites on the stats page: split by Chrome rank (the reach ladder), and
// their median domain age and Domain Rating.
import { query } from "../db.ts";
import { memo } from "../memo.ts";
import { PUBLIC_AD_NETWORKS, PUBLIC_RELATIONSHIPS, realDomainDate } from "./sql.ts";

/** Networks with fewer managed sites are left out, so a handful of sites can't swing a row. */
export const REACH_MIN_SITES = 50;

export type ReachRow = {
  slug: string;
  name: string;
  /** Managed sites: the site's ads.txt names this network as its manager. */
  sites: number;
  top10k: number;
  top100k: number;
  top1m: number;
  notRanked: number;
  /** Share of sites in Chrome's top 1M, 0 to 100. */
  reach: number;
  /** Median years since the domain was registered (RDAP), over sites with a date. */
  medianAge: number | null;
  /** Median Domain Rating by Ahrefs, over rated sites. */
  medianDr: number | null;
};

/** Every network with enough managed sites, most reach first. */
export const getReachLadder = memo(async (): Promise<ReachRow[]> => {
  const result = await query<Omit<ReachRow, "reach">>(
    `select n.slug,n.name,count(*)::int as sites,
      count(*) filter (where p.traffic_group='top-10k')::int as "top10k",
      count(*) filter (where p.traffic_group='top-100k')::int as "top100k",
      count(*) filter (where p.traffic_group='top-1m')::int as "top1m",
      count(*) filter (where p.traffic_group is null or p.traffic_group not in ('top-10k','top-100k','top-1m'))::int as "notRanked",
      round((percentile_cont(0.5) within group (order by extract(epoch from age(now(),p.domain_created_on::timestamp))/31557600) filter (where ${realDomainDate("p")}))::numeric,1)::float as "medianAge",
      (percentile_disc(0.5) within group (order by p.domain_rating))::int as "medianDr"
    from ${PUBLIC_RELATIONSHIPS} r join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id
    join public.ad_network_publishers p on p.id=r.publisher_id
    where r.status in ('confirmed','stale') and r.relationship_type='primary_or_exclusive_manager'
    group by n.slug,n.name having count(*)>=$1`,
    [REACH_MIN_SITES],
  );
  return result.rows
    .map((row) => ({
      ...row,
      reach: ((row.top10k + row.top100k + row.top1m) / row.sites) * 100,
    }))
    .sort((a, b) => b.reach - a.reach || b.sites - a.sites);
});
