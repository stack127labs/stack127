// The sites table, read per request (pages and searches). Per-request input (search, page) only
// ever reaches the queries; the per-scope availability and the network identities come from a
// fixed set, so they are kept for ten minutes in lib/memo.ts. The checker has its own loader in
// checker.ts.
import { query } from "../db.ts";
import { memo } from "../memo.ts";
import { ahrefsAttribution } from "./ahrefs.ts";
import type { AdNetworkNicheSlug } from "./niches.ts";
import {
  AD_NETWORK_DR_FILTER_STEPS,
  AD_NETWORK_SITES_PAGE_SIZE,
  type AdNetworkSiteCoverage,
  adNetworkSiteAvailability,
} from "./report.ts";
import { deriveManagedBy } from "./site-facts.ts";
import {
  loadNetworkIdentities,
  PUBLIC_AD_NETWORKS,
  PUBLIC_RELATIONSHIPS,
  reportManagerEvidence,
  type SiteRecord,
  scopedReportMemberships,
  siteProjection,
  siteWhere,
  toSite,
} from "./sql.ts";
import type {
  AdNetworkRef,
  AdNetworkSitesAvailability,
  AdNetworkSitesQuery,
  AdNetworkSitesResponse,
} from "./types.ts";

/** The sites table adds its DR filter as $4. Unrated sites never pass a DR filter. */
const siteListWhere = `${siteWhere} and ($4::int is null or p.domain_rating>=$4)`;
const coverageWhere = `exists(select 1 from ${PUBLIC_RELATIONSHIPS} r join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id
    where r.publisher_id=p.id and r.status in ('confirmed','stale') and ($1::text is null or n.slug=$1))
    and ($2::text is null or p.niche=$2)`;
const scopedCoverageSites = `with sites as materialized (select p.id,p.niche,p.traffic_group,p.domain_created_on,p.platform,p.publisher_name,p.last_successful_check_at as last_checked_at,
  p.domain_rating from public.ad_network_publishers p where ${coverageWhere})`;
const scopedManagerSites = `with sites as materialized (select p.id,
  jsonb_build_object('manager_domains',p.report_manager_domains) as last_check_evidence
  from public.ad_network_publishers p
  where exists(select 1 from ${PUBLIC_RELATIONSHIPS} r join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id
    where r.publisher_id=p.id and r.status in ('confirmed','stale') and ($1::text is null or n.slug=$1))
    and ($2::text is null or p.niche=$2))`;

/** Which columns, sorts and filters the table can offer for a network/niche scope, independent
 * of search and page. A column shows only once some site in scope has the value. Kept per scope
 * for ten minutes: callers pass only a published network slug and a known niche (the API route
 * checks both before calling), so the keys stay within the fixed set of scopes. */
export const getAdNetworkSitesAvailability = memo(
  async (network: string | null, niche: string | null): Promise<AdNetworkSitesAvailability> => {
    const [coverage, networks, managerGroups, identities] = await Promise.all([
      query<Omit<AdNetworkSiteCoverage, "networks">>(
        `${scopedCoverageSites}
      select count(*)::int as listed,count(p.niche)::int as classified,count(p.traffic_group)::int as traffic,
        count(p.domain_created_on)::int as age,count(p.platform)::int as platform,count(p.publisher_name)::int as publisher,
        count(p.last_checked_at)::int as checked,count(p.domain_rating)::int as rated,
        0::int as manager,
        coalesce(array_agg(distinct p.niche) filter(where p.niche is not null),'{}') as niches from sites p`,
        [network, niche],
      ),
      query<AdNetworkRef>(
        `${scopedCoverageSites} select distinct n.slug,n.name from sites p
      join ${PUBLIC_RELATIONSHIPS} r on r.publisher_id=p.id and r.status in ('confirmed','stale')
      join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id order by n.name,n.slug`,
        [network, niche],
      ),
      query<{
        evidence: unknown;
        manager_relationships: SiteRecord["manager_relationships"];
        count: number;
      }>(
        `${scopedManagerSites},
      memberships as materialized (${scopedReportMemberships}),
      records as (select ${reportManagerEvidence} from sites p join memberships m on m.publisher_id=p.id)
      select evidence,manager_relationships,count(*)::int as count from records group by 1,2`,
        [network, niche],
      ),
      loadNetworkIdentities(),
    ]);
    // data-gate: use the same resolver as rows so ambiguous evidence cannot expose an empty manager column.
    const manager = managerGroups.rows.reduce((sum, row) => {
      const resolved = deriveManagedBy(row.evidence, identities, row.manager_relationships);
      return sum + (resolved.managed_by || resolved.manager_domain ? row.count : 0);
    }, 0);
    return adNetworkSiteAvailability({ ...coverage.rows[0], manager, networks: networks.rows });
  },
  // Every network alone and with each niche, plus each niche alone, with room to spare.
  { limit: 1_200 },
);

const siteSort: Record<AdNetworkSitesQuery["sort"], string> = {
  domain: "p.normalized_domain",
  traffic:
    "case p.traffic_group when 'top-1k' then 0 when 'top-10k' then 1 when 'top-100k' then 2 when 'top-1m' then 3 when 'not-ranked' then 4 else 5 end,p.domain_created_on asc nulls last,p.normalized_domain,p.id",
  oldest: "p.domain_created_on asc nulls last,p.normalized_domain",
  newest: "p.domain_created_on desc nulls last,p.normalized_domain",
  checked: "p.last_successful_check_at desc nulls last,p.normalized_domain",
  // Unrated sites sort last both ways.
  "highest-dr": "p.domain_rating desc nulls last,p.normalized_domain",
  "lowest-dr": "p.domain_rating asc nulls last,p.normalized_domain",
};

/** One page of the sites table: rows, totals, the sort actually used, and what the table can offer. */
export async function getAdNetworkSites(
  input: AdNetworkSitesQuery,
): Promise<AdNetworkSitesResponse> {
  // Apply bounds here too: server page callers do not go through the input parser.
  if (
    !Object.hasOwn(siteSort, input.sort) ||
    !Number.isInteger(input.pageSize) ||
    input.pageSize < 1 ||
    input.pageSize > 100 ||
    !Number.isInteger(input.page) ||
    input.page < 1 ||
    input.page > 10000 ||
    input.q.length > 100 ||
    (input.minDr !== null && !AD_NETWORK_DR_FILTER_STEPS.includes(input.minDr))
  )
    throw new Error("Invalid sites query");
  const availability = await getAdNetworkSitesAvailability(input.network, input.niche);
  // data-gate: unavailable traffic/age sorts fall back to domain until enrichment lands.
  const effectiveSort = availability.availableSorts.includes(input.sort) ? input.sort : "domain";
  const values = [input.network, input.niche, input.q.trim().toLowerCase(), input.minDr];
  const count = await query<{ total: number }>(
    `select count(*)::int as total from public.ad_network_publishers p where ${siteListWhere}`,
    values,
  );
  const total = count.rows[0].total;
  const totalPages = Math.max(1, Math.ceil(total / input.pageSize));
  const page = Math.min(input.page, totalPages);
  const [result, identities] = await Promise.all([
    // Filter and page using the small indexed facts before reading full evidence.
    // Sparse searches must not walk every evidence-heavy heap row in domain order.
    query<SiteRecord>(
      `with matches as materialized (
      select p.id,p.normalized_domain,p.traffic_group,p.domain_created_on,p.last_successful_check_at,p.domain_rating
      from public.ad_network_publishers p where ${siteListWhere}
    ), selected as materialized (
      select p.id from matches p order by ${siteSort[effectiveSort]} limit $5 offset $6
    ) select ${siteProjection} from selected s join public.ad_network_publishers p on p.id=s.id
      order by ${siteSort[effectiveSort]}`,
      [...values, input.pageSize, (page - 1) * input.pageSize],
    ),
    loadNetworkIdentities(),
  ]);
  return {
    ...ahrefsAttribution(result.rows.map((row) => row.domain_rating)),
    rows: result.rows.map((row) => toSite(row, identities)),
    total,
    page,
    pageSize: input.pageSize,
    totalPages,
    effectiveSort,
    ...availability,
  };
}

/** The first page of the table as a page shows it before any search or sort. */
export function defaultAdNetworkSitesQuery(
  network: string | null = null,
  niche: AdNetworkNicheSlug | null = null,
  pageSize = AD_NETWORK_SITES_PAGE_SIZE,
): AdNetworkSitesQuery {
  return {
    network,
    niche,
    q: "",
    sort: network || niche ? "traffic" : "domain",
    page: 1,
    pageSize,
    minDr: null,
  };
}
