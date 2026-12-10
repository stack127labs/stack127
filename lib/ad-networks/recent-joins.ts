// The "Recently joined" table on network pages: sites that joined a network lately next to all
// of its sites.
import { query } from "../db.ts";
import { memo } from "../memo.ts";
import { PUBLIC_AD_NETWORKS, PUBLIC_EVENTS, PUBLIC_RELATIONSHIPS, realDomainDate } from "./sql.ts";

/** Fewer recent joins than this and the table is left out. */
export const RECENT_MIN_SITES = 50;
export const RECENT_DAYS = 30;

export type JoinGroup = {
  sites: number;
  medianDr: number | null;
  medianAge: number | null;
  /** Shares, 0 to 100. */
  top1m: number;
  lowDr: number;
};

/** Managed sites that joined (or were first found on) the network in the last RECENT_DAYS days,
 * and all its managed sites. Null when too few joined. */
export const getRecentJoins = memo(async (slug: string) => {
  const result = await query<JoinGroup & { group: "recent" | "all" }>(
    `with recent as (
      select distinct e.publisher_id from ${PUBLIC_EVENTS} e join ${PUBLIC_AD_NETWORKS} n on n.id=e.ad_network_id
      where n.slug=$1 and e.event in ('joined','newly_found') and e.relationship_type='primary_or_exclusive_manager'
        and e.observed_at >= now()-make_interval(days => $2)
    ), everyone as (
      select r.publisher_id from ${PUBLIC_RELATIONSHIPS} r join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id
      where n.slug=$1 and r.status in ('confirmed','stale') and r.relationship_type='primary_or_exclusive_manager'
    ), grouped as (
      select 'recent' as "group",publisher_id from recent union all select 'all',publisher_id from everyone
    )
    select g."group",count(*)::int as sites,
      (percentile_disc(0.5) within group (order by p.domain_rating))::int as "medianDr",
      round((percentile_cont(0.5) within group (order by extract(epoch from age(now(),p.domain_created_on::timestamp))/31557600) filter (where ${realDomainDate("p")}))::numeric,1)::float as "medianAge",
      (100.0*count(*) filter (where p.traffic_group in ('top-10k','top-100k','top-1m'))/count(*))::float as top1m,
      (100.0*count(*) filter (where p.domain_rating<=10)/nullif(count(p.domain_rating),0))::float as "lowDr"
    from grouped g join public.ad_network_publishers p on p.id=g.publisher_id group by 1`,
    [slug, RECENT_DAYS],
  );
  const recent = result.rows.find((row) => row.group === "recent");
  const all = result.rows.find((row) => row.group === "all");
  if (!recent || !all || recent.sites < RECENT_MIN_SITES) return null;
  return { recent, all };
});
