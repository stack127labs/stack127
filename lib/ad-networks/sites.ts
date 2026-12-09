// The sites table and the ad network checker. Both are read per request (the table pages and
// searches, the checker looks up one domain). Per-request input (search, page, domain) only ever
// reaches React's per-request cache; the per-scope availability and the network identities come
// from a fixed set, so they are kept for ten minutes in lib/memo.ts.
import { cache } from "react";
import { query } from "../db.ts";
import { memo } from "../memo.ts";
import { ahrefsAttribution } from "./ahrefs.ts";
import type { AdNetworkNicheSlug } from "./niches.ts";
import {
  AD_NETWORK_DR_FILTER_STEPS,
  AD_NETWORK_SITES_PAGE_SIZE,
  type AdNetworkSiteCoverage,
  adNetworkCheckerEvents,
  adNetworkObservedDomainAge,
  adNetworkSiteAvailability,
} from "./report.ts";
import { buildAdsTxtPreview, deriveManagedBy } from "./site-facts.ts";
import {
  iso,
  loadNetworkIdentities,
  PUBLIC_AD_NETWORKS,
  PUBLIC_EVENTS,
  PUBLIC_RELATIONSHIPS,
  queryNetworkIdentities,
  reportManagerEvidence,
  type SiteRecord,
  scopedReportMemberships,
  share,
  siteProjection,
  siteWhere,
  toSite,
} from "./sql.ts";
import type {
  AdNetworkAdsTxtSummary,
  AdNetworkCheckerSiteView,
  AdNetworkRef,
  AdNetworkSiteRelationship,
  AdNetworkSiteResponse,
  AdNetworkSiteRow,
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

/** Everything the checker shows for one listed domain, or null when the domain is not listed.
 * `domain` must already be normalized (see parseAdNetworkSiteParams). */
export const getAdNetworkCheckerSite = cache(
  async (domain: string): Promise<AdNetworkCheckerSiteView | null> => {
    const [records, identities] = await Promise.all([
      query<SiteRecord & { id: string; ads_txt_summary: AdNetworkAdsTxtSummary | null }>(
        `select p.id,${siteProjection},p.ads_txt_summary
      from public.ad_network_publishers p where p.normalized_domain=$1
      and exists(select 1 from ${PUBLIC_RELATIONSHIPS} r where r.publisher_id=p.id and r.status in ('confirmed','stale','ended'))`,
        [domain],
      ),
      queryNetworkIdentities(),
    ]);
    const row = records.rows[0];
    if (!row) return null;
    // Both read only this site's id, so they run together.
    const [relationshipRows, historyRows] = await Promise.all([
      query<AdNetworkSiteRelationship>(
        `select n.slug,n.name,r.status,r.relationship_type,r.verification_method,
    r.first_confirmed_at::text,r.last_confirmed_at::text,r.ended_at::text from ${PUBLIC_RELATIONSHIPS} r
    join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id where r.publisher_id=$1 and r.status in ('confirmed','stale','ended')
    order by case r.status when 'confirmed' then 0 when 'stale' then 1 else 2 end,n.name`,
        [row.id],
      ),
      query<AdNetworkCheckerSiteView["history"][number]>(
        `select e.observed_at::text as date,e.event,e.relationship_type,
    jsonb_build_object('slug',n.slug,'name',n.name) as network from ${PUBLIC_EVENTS} e
    join ${PUBLIC_AD_NETWORKS} n on n.id=e.ad_network_id where e.publisher_id=$1 order by e.observed_at,e.event,n.slug`,
        [row.id],
      ),
    ]);
    const relationships = relationshipRows.rows;
    const history = historyRows.rows;
    const { id: _, ads_txt_summary, ...siteRecord } = row;
    const site = toSite(siteRecord, identities);
    let similar_sites: AdNetworkSiteRow[] = [];
    const activeNetworks = relationships.filter((r) => r.status === "confirmed").map((r) => r.slug);
    const similarNetworks =
      site.managed_by && activeNetworks.includes(site.managed_by.slug)
        ? [site.managed_by.slug]
        : activeNetworks;
    let basis: "niche" | "network" = "network";
    if (similarNetworks.length) {
      const findSimilar = (niche: string | null) =>
        query<SiteRecord>(
          `select ${siteProjection} from public.ad_network_publishers p
      where ($1::text is null or p.niche=$1) and p.normalized_domain<>$2
      and exists(select 1 from ${PUBLIC_RELATIONSHIPS} r join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id
        where r.publisher_id=p.id and r.status='confirmed' and n.slug=any($3::text[]))
      order by case when $4::text is not null and p.traffic_group=$4 then 0 else 1 end,md5($2::text || ':' || p.normalized_domain),p.normalized_domain,p.id limit 6`,
          [niche, domain, similarNetworks, site.traffic_group],
        );
      let similar = await findSimilar(site.niche);
      if (site.niche && similar.rows.length) basis = "niche";
      else if (site.niche) similar = await findSimilar(null);
      similar_sites = similar.rows.map((record) => toSite(record, identities));
    }
    const ads_txt_preview = buildAdsTxtPreview(ads_txt_summary?.preview);
    const summary = ads_txt_summary ? { ...ads_txt_summary, preview: ads_txt_preview } : null;
    const direct = summary?.direct ?? 0;
    const reseller = summary?.reseller ?? 0;
    const denominator = direct + reseller;
    // data-gate: RDAP, ads-txt-summary, niche/traffic/platform/name enrichment fill per-site values.
    const domain_age_years = adNetworkObservedDomainAge(
      site.domain_created_on,
      site.last_checked_at,
    );
    const similar_available_columns: AdNetworkSitesAvailability["availableColumns"] = [
      "domain",
      ...(similar_sites.some((s) => s.traffic_group !== null) ? (["traffic"] as const) : []),
    ];
    // data-gate: a complete seller-company list (not the bounded top_sellers list) must be saved by the summary run.
    const companies = summary?.seller_domains;
    const other_sellers = companies
      ? [...new Set(companies)].filter(
          (company) => !identities.some((n) => n.ad_system_domains.includes(company)),
        ).length
      : null;
    return {
      events: adNetworkCheckerEvents(history, site.last_checked_at),
      history: history.slice(0, 200).map((e) => ({ ...e, date: iso(e.date) ?? e.date })),
      other_sellers,
      direct_share: denominator ? share(direct, denominator) : null,
      reseller_share: denominator ? share(reseller, denominator) : null,
      domain_age_years,
      similar_available_columns,
      site,
      relationships: relationships.map((r) => ({
        ...r,
        verification_method: r.verification_method ?? null,
        ad_system_domains: identities.find((n) => n.slug === r.slug)?.ad_system_domains ?? [],
        first_confirmed_at: iso(r.first_confirmed_at),
        last_confirmed_at: iso(r.last_confirmed_at),
        ended_at: iso(r.ended_at),
      })),
      ads_txt_summary: summary,
      ads_txt_preview,
      similar_sites,
      basis,
      history_source: "observed",
    };
  },
);

/** The checker's response body: the domain, whether it is listed, the site view and the DR credit. */
export function adNetworkSiteResponse(
  domain: string,
  site: AdNetworkCheckerSiteView | null,
): AdNetworkSiteResponse {
  return {
    domain,
    found: site !== null,
    site,
    ...ahrefsAttribution([
      site?.site.domain_rating,
      ...(site?.similar_sites ?? []).map((row) => row.domain_rating),
    ]),
  };
}
