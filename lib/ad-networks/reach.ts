// Each network's managed sites on the stats page: split by Chrome rank (the reach ladder), and
// their median domain age and Domain Rating.
import { getDomain } from "tldts";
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

const median = (values: number[], pick: "low" | "mean") => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = (sorted.length - 1) / 2;
  if (pick === "low" || Number.isInteger(middle)) return sorted[Math.floor(middle)];
  return (sorted[Math.floor(middle)] + sorted[Math.ceil(middle)]) / 2;
};

/**
 * Median domain age and DR per network, counting each registrable domain once. Subdomains share
 * their parent's DR and registration date (312 of one network's sites are subdomains of one
 * college sports host), so counting them one by one would pull the median to the parent.
 */
async function domainMedians() {
  const result = await query<{
    slug: string;
    domain: string;
    dr: number | null;
    age: number | null;
  }>(
    `select n.slug,p.normalized_domain as domain,p.domain_rating as dr,
      case when ${realDomainDate("p")} then extract(epoch from age(now(),p.domain_created_on::timestamp))/31557600 end::float as age
    from ${PUBLIC_RELATIONSHIPS} r join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id
    join public.ad_network_publishers p on p.id=r.publisher_id
    where r.status in ('confirmed','stale') and r.relationship_type='primary_or_exclusive_manager'`,
  );
  const byNetwork = new Map<string, Map<string, { dr: number | null; age: number | null }>>();
  for (const row of result.rows) {
    const domains = byNetwork.get(row.slug) ?? new Map();
    const key = getDomain(row.domain) ?? row.domain;
    if (!domains.has(key)) domains.set(key, { dr: row.dr, age: row.age });
    byNetwork.set(row.slug, domains);
  }
  return new Map(
    [...byNetwork].map(([slug, domains]) => {
      const values = [...domains.values()];
      const age = median(
        values.flatMap((value) => (value.age === null ? [] : [value.age])),
        "mean",
      );
      return [
        slug,
        {
          medianAge: age === null ? null : Math.round(age * 10) / 10,
          medianDr: median(
            values.flatMap((value) => (value.dr === null ? [] : [value.dr])),
            "low",
          ),
        },
      ];
    }),
  );
}

/** Every network with enough managed sites, most reach first. Reach counts only sites whose
 * Chrome rank we have checked. */
export const getReachLadder = memo(async (): Promise<ReachRow[]> => {
  const [result, medians] = await Promise.all([
    query<Omit<ReachRow, "reach" | "medianAge" | "medianDr">>(
      `select n.slug,n.name,count(*)::int as sites,
        count(*) filter (where p.traffic_group='top-10k')::int as "top10k",
        count(*) filter (where p.traffic_group='top-100k')::int as "top100k",
        count(*) filter (where p.traffic_group='top-1m')::int as "top1m",
        count(*) filter (where p.traffic_group='not-ranked')::int as "notRanked"
      from ${PUBLIC_RELATIONSHIPS} r join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id
      join public.ad_network_publishers p on p.id=r.publisher_id
      where r.status in ('confirmed','stale') and r.relationship_type='primary_or_exclusive_manager'
      group by n.slug,n.name having count(*)>=$1`,
      [REACH_MIN_SITES],
    ),
    domainMedians(),
  ]);
  return result.rows
    .map((row) => {
      const checked = row.top10k + row.top100k + row.top1m + row.notRanked;
      return {
        ...row,
        medianAge: medians.get(row.slug)?.medianAge ?? null,
        medianDr: medians.get(row.slug)?.medianDr ?? null,
        reach: checked ? ((row.top10k + row.top100k + row.top1m) / checked) * 100 : 0,
      };
    })
    .sort((a, b) => b.reach - a.reach || b.sites - a.sites);
});
