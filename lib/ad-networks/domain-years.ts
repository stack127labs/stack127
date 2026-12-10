// Managed share by domain registration year, on the stats page.
import { query } from "../db.ts";
import { memo } from "../memo.ts";
import { PUBLIC_AD_NETWORKS, PUBLIC_RELATIONSHIPS, realDomainDate } from "./sql.ts";

/** Domains registered in this year or before share one column; earlier years have few sites. */
export const DOMAIN_YEAR_FLOOR = 1995;

export type DomainYearRow = {
  year: number;
  /** Sites live on any network whose domain was registered that year. */
  sites: number;
  /** Of those, sites whose ads.txt names a manager. */
  managed: number;
};

/** One row per registration year, oldest first, plus the managed share across all of them. */
export const getManagedByYear = memo(async () => {
  const result = await query<DomainYearRow>(
    `with live as (
      select p.id, greatest(extract(year from p.domain_created_on)::int, $1) as year,
        bool_or(r.relationship_type='primary_or_exclusive_manager') as managed
      from ${PUBLIC_RELATIONSHIPS} r join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id
      join public.ad_network_publishers p on p.id=r.publisher_id
      where r.status in ('confirmed','stale') and ${realDomainDate("p")}
      group by p.id, year)
    select year, count(*)::int as sites, count(*) filter (where managed)::int as managed
    from live group by year order by year`,
    [DOMAIN_YEAR_FLOOR],
  );
  const rows = result.rows;
  const sites = rows.reduce((sum, row) => sum + row.sites, 0);
  const managed = rows.reduce((sum, row) => sum + row.managed, 0);
  return { rows, share: sites ? (managed / sites) * 100 : 0 };
});
