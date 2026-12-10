// One site for the ad network checker: its facts, every tracked network ever found on it, and its
// ads.txt summary. Read per request by /api/ad-networks/site; the request's domain only ever
// reaches the query values, never a cache key.
import { getDomain } from "tldts";
import { query } from "../db.ts";
import type { CheckNetwork, CheckRole, CheckStatus, SiteCheck } from "./checker-shared.ts";
import { networkLogo } from "./logos.ts";
import { publishedNichePages } from "./niche-pages.ts";
import { getAdNetworkNiche } from "./niches.ts";
import { deriveManagedBy, type ManagerRelationship } from "./site-facts.ts";
import {
  iso,
  loadNetworkIdentities,
  memo,
  PUBLIC_AD_NETWORKS,
  PUBLIC_RELATIONSHIPS,
} from "./sql.ts";

/** Domain dates some lookups return for thousands of sites (see realDomainDate in sql.ts). One
 * scan of the table, kept for ten minutes, so a check never runs it. */
const loadPlaceholderDates = memo(async () => {
  const result = await query<{ day: string }>(
    `select domain_created_on::text as day from public.ad_network_publishers
    where domain_created_on is not null group by 1 having count(*)>500`,
  );
  return new Set(result.rows.map((row) => row.day));
});

type SiteRow = {
  id: string;
  domain: string;
  favicon: string | null;
  checked_at: Date | string | null;
  traffic_group: string | null;
  domain_rating: number | null;
  domain_created_on: string | null;
  niche: string | null;
  platform: string | null;
  ads_txt_summary: {
    lines?: number;
    companies?: number;
    direct?: number;
    reseller?: number;
    top_sellers?: { name: string; lines: number }[];
    preview?: string;
  } | null;
  evidence: unknown;
};

type RelationshipRow = {
  slug: string;
  name: string;
  status: "confirmed" | "stale" | "ended";
  relationship_type: string;
  verification_method: string | null;
  first_confirmed_at: Date | string | null;
  last_confirmed_at: Date | string | null;
  ended_at: Date | string | null;
  evidence: unknown;
};

const statusOf: Record<RelationshipRow["status"], CheckStatus> = {
  confirmed: "live",
  stale: "stale",
  ended: "ended",
};
const statusOrder: Record<CheckStatus, number> = { live: 0, stale: 1, ended: 2 };

const isManagerType = (row: RelationshipRow) =>
  row.relationship_type === "primary_or_exclusive_manager";

/** Only the site's one resolved manager is "manager"; other manager rows were named, not chosen. */
function roleOf(row: RelationshipRow, managerSlug: string | null): CheckRole {
  if (isManagerType(row)) return row.slug === managerSlug ? "manager" : "named";
  return row.verification_method === "page_signature" ? "code" : "seller";
}

/** The stored row for this host, or for its registrable domain when the host is a subdomain we
 * don't list ("blog.example.com" finds "example.com"). Null when neither is listed. */
export async function getSiteCheck(host: string): Promise<SiteCheck | null> {
  // Private suffixes count as domains, so "me.blogspot.com" never falls back to "blogspot.com".
  const registrable = getDomain(host, { allowPrivateDomains: true });
  const candidates = registrable && registrable !== host ? [host, registrable] : [host];
  const site = (
    await query<SiteRow>(
      `select p.id::text, p.normalized_domain as domain, p.favicon,
        p.last_successful_check_at as checked_at, p.traffic_group, p.domain_rating,
        p.domain_created_on::text, p.niche, p.platform, p.ads_txt_summary,
        jsonb_build_object('manager_domains',p.last_check_evidence->'manager_domains') as evidence
      from public.ad_network_publishers p where p.normalized_domain = any($1::text[])
      order by array_position($1::text[], p.normalized_domain) limit 1`,
      [candidates],
    )
  ).rows[0];
  if (!site) return null;

  const [relationships, identities, placeholders, nichePages] = await Promise.all([
    query<RelationshipRow>(
      `select n.slug, n.name, r.status, r.relationship_type, r.verification_method,
        r.first_confirmed_at, r.last_confirmed_at, r.ended_at,
        jsonb_build_object('manager_domain',r.evidence->'manager_domain',
          'matched_signal',r.evidence->'matched_signal') as evidence
      from ${PUBLIC_RELATIONSHIPS} r join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id
      where r.publisher_id=$1::bigint and r.status in ('confirmed','stale','ended')`,
      [site.id],
    ),
    loadNetworkIdentities(),
    loadPlaceholderDates(),
    publishedNichePages(),
  ]);

  // The same manager rule as every other page: the site's MANAGERDOMAIN line, or one confirmed
  // manager relationship's evidence.
  const managers: ManagerRelationship[] = relationships.rows
    .filter((row) => row.status === "confirmed" && isManagerType(row))
    .map((row) => ({
      slug: row.slug,
      status: row.status,
      relationship_type: row.relationship_type,
      evidence: row.evidence,
    }));
  const resolved = deriveManagedBy(site.evidence, identities, managers);
  const manager = resolved.managed_by;

  const networks: CheckNetwork[] = relationships.rows
    .map((row) => ({
      slug: row.slug,
      name: row.name,
      logo: networkLogo(row.slug),
      role: roleOf(row, manager?.slug ?? null),
      status: statusOf[row.status],
      firstSeen: iso(row.first_confirmed_at),
      lastSeen: iso(row.last_confirmed_at),
      endedAt: iso(row.ended_at),
    }))
    .sort(
      (a, b) =>
        Number(b.slug === manager?.slug) - Number(a.slug === manager?.slug) ||
        statusOrder[a.status] - statusOrder[b.status] ||
        a.name.localeCompare(b.name),
    );

  const niche = getAdNetworkNiche(site.niche);
  const summary = site.ads_txt_summary;
  const registered =
    site.domain_created_on && !placeholders.has(site.domain_created_on)
      ? site.domain_created_on
      : null;

  return {
    domain: site.domain,
    // Only a web address can be an image source on the page.
    favicon: site.favicon && /^https:\/\//.test(site.favicon) ? site.favicon : null,
    checkedAt: iso(site.checked_at),
    traffic: site.traffic_group,
    domainRating: site.domain_rating,
    registered,
    niche: niche
      ? {
          slug: niche.slug,
          name: niche.name,
          href: nichePages.has(niche.slug) ? `/ad-networks/niches/${niche.slug}` : null,
        }
      : null,
    platform: site.platform,
    manager: manager ? { slug: manager.slug, name: manager.name } : null,
    managerDomain: resolved.manager_domain,
    networks,
    adsTxt:
      summary && typeof summary.lines === "number"
        ? {
            lines: summary.lines,
            companies: summary.companies ?? 0,
            direct: summary.direct ?? 0,
            reseller: summary.reseller ?? 0,
            top: (summary.top_sellers ?? []).slice(0, 5),
            preview: summary.preview ?? null,
          }
        : null,
  };
}
