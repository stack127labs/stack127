// Shared SQL pieces and helpers for the ad network loaders. The SQL is stack127's, unchanged.
import { query } from "../db.ts";
import { ahrefsAttribution } from "./ahrefs.ts";
import { deriveManagedBy, type ManagerRelationship, type NetworkIdentity } from "./site-facts.ts";
import type { AdNetworkRef, AdNetworkSiteRow } from "./types.ts";

/** Public reads see a network only after its page `ad-networks/<slug>` is published,
 * so a new network never shows as a card, link, filter, ranking or count before its page. */
// Exclude the few unpublished networks rather than match the published ones: array(...) runs once
// per statement, and "<> all" keeps PostgreSQL's row estimates, and so its hash-join plans, unchanged.
const hiddenNetworks = `from public.ad_networks hidden where not exists(select 1 from public.stack127_pages page
  where page.slug='ad-networks/'||hidden.slug and page.is_published)`;
const notHidden = `<>all(array(select hidden.id ${hiddenNetworks}))`;
export const PUBLIC_AD_NETWORKS = `(select * from public.ad_networks where id${notHidden})`;
export const PUBLIC_RELATIONSHIPS = `(select * from public.ad_network_publisher_relationships where ad_network_id${notHidden})`;
export const PUBLIC_EVENTS = `(select * from public.ad_network_relationship_events where ad_network_id${notHidden})`;

// Data changes a few times a day, and pages are built once. Aggregates are kept per process for
// ten minutes so the dozens of pages in one build share them instead of re-running each query.
const memoMs = 10 * 60_000;

// Enough for every network, niche and their combinations; an old entry is dropped past this.
const memoLimit = 500;

/** Keep a loader's result per argument list for ten minutes. Only for loaders whose arguments
 * come from a fixed set (network slugs, niches); request input must never be a key. Expired
 * entries are dropped on the next call, and at most `memoLimit` are kept, so memory stays bounded. */
export function memo<Args extends unknown[], Result>(loader: (...args: Args) => Promise<Result>) {
  const entries = new Map<string, { at: number; value: Promise<Result> }>();
  return (...args: Args): Promise<Result> => {
    const now = Date.now();
    for (const [key, entry] of entries) {
      if (now - entry.at >= memoMs) entries.delete(key);
    }
    const key = JSON.stringify(args);
    const hit = entries.get(key);
    if (hit) return hit.value;
    const value = loader(...args);
    entries.set(key, { at: now, value });
    // Maps keep insertion order, so the first key is the oldest.
    if (entries.size > memoLimit) {
      const oldest = entries.keys().next().value;
      if (oldest !== undefined) entries.delete(oldest);
    }
    // A failed read is not kept, so the next call tries again.
    value.catch(() => {
      if (entries.get(key)?.value === value) entries.delete(key);
    });
    return value;
  };
}

export const iso = (value: Date | string | null): string | null =>
  value === null ? null : new Date(value).toISOString();
export const ref = (network: AdNetworkRef): AdNetworkRef => ({
  slug: network.slug,
  name: network.name,
});
export const share = (count: number, total: number) => (total ? (count / total) * 100 : 0);

export type Identity = NetworkIdentity & { ad_system_domains: string[] };

export async function queryNetworkIdentities() {
  return (
    await query<Identity>(
      `select slug,name,manager_domains,ad_system_domains from ${PUBLIC_AD_NETWORKS} n order by slug`,
    )
  ).rows;
}
export const loadNetworkIdentities = memo(queryNetworkIdentities);

export type SiteRecord = Omit<
  AdNetworkSiteRow,
  "managed_by" | "manager_domain" | "last_checked_at"
> & {
  last_checked_at: Date | string | null;
  evidence: unknown;
  manager_relationships: ManagerRelationship[];
};

const managerEvidenceProjection = `jsonb_build_object('manager_domains',p.last_check_evidence->'manager_domains') as evidence,
  coalesce((select jsonb_agg(jsonb_build_object('slug',n.slug,'status',r.status,
      'relationship_type',r.relationship_type,'evidence',jsonb_build_object(
        'manager_domain',r.evidence->'manager_domain','matched_signal',r.evidence->'matched_signal')) order by n.slug)
    from ${PUBLIC_RELATIONSHIPS} r join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id
    where r.publisher_id=p.id and r.status='confirmed' and r.relationship_type='primary_or_exclusive_manager'),
    '[]'::jsonb) as manager_relationships`;
export const siteProjection = `p.normalized_domain as domain, p.publisher_name, p.niche, p.traffic_group,
  p.domain_created_on::text, p.platform, p.last_successful_check_at as last_checked_at, p.favicon,
  p.domain_rating, p.domain_rating_checked_on::text,${managerEvidenceProjection},
  coalesce((select jsonb_agg(jsonb_build_object('slug',n.slug,'name',n.name) order by n.name)
    from ${PUBLIC_RELATIONSHIPS} r join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id
    where r.publisher_id=p.id and r.status in ('confirmed','stale')),'[]'::jsonb) as networks`;

// Reports need the same evidence as individual rows, but must aggregate the
// relationship table once instead of running JSON subqueries per publisher.
export const reportMemberships = `with relationship_facts as (
  select r.publisher_id,n.slug,r.status,r.relationship_type,
    case when r.status='confirmed' and r.relationship_type='primary_or_exclusive_manager'
      then jsonb_build_object('manager_domain',r.report_retained_manager) end as manager_evidence
  from ${PUBLIC_RELATIONSHIPS} r join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id
  where r.status in ('confirmed','stale')
) select r.publisher_id,array_agg(r.slug order by r.slug) as network_slugs,
  coalesce(jsonb_agg(jsonb_build_object('slug',r.slug,'status',r.status,'relationship_type',r.relationship_type,
    'evidence',r.manager_evidence) order by r.slug)
    filter(where r.status='confirmed' and r.relationship_type='primary_or_exclusive_manager'),'[]'::jsonb) as manager_relationships
  from relationship_facts r group by r.publisher_id`;
export const reportManagerEvidence = `jsonb_build_object('manager_domains',p.last_check_evidence->'manager_domains') as evidence,m.manager_relationships`;

/** Listed sites, optionally in one network ($1) and niche ($2), matching a search ($3). */
export const siteWhere = `exists(select 1 from ${PUBLIC_RELATIONSHIPS} r
  join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id where r.publisher_id=p.id
  and r.status in ('confirmed','stale') and ($1::text is null or n.slug=$1))
  and ($2::text is null or p.niche=$2)
  and ($3::text='' or position($3 in p.normalized_domain)>0 or position($3 in lower(coalesce(p.publisher_name,'')))>0)`;

export function toSite(row: SiteRecord, identities: readonly NetworkIdentity[]): AdNetworkSiteRow {
  const { evidence, manager_relationships, ...site } = row;
  return {
    ...site,
    ...ahrefsAttribution([site.domain_rating]),
    last_checked_at: iso(row.last_checked_at),
    ...deriveManagedBy(evidence, identities, manager_relationships),
  };
}
