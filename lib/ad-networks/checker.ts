// The ad network checker: what /ad-network-checker shows for one domain, and nothing more.
// One query reads the site and its public networks; the network identities (for the manager)
// and the published niche pages come from memoized loaders. `domain` must already be normalized
// by parseAdNetworkSiteParams, so request text never reaches a memo key.
import { query } from "../db.ts";
import { publishedNichePages } from "./niche-pages.ts";
import { getAdNetworkNiche } from "./niches.ts";
import { deriveManagedBy, type ManagerRelationship } from "./site-facts.ts";
import { iso, loadNetworkIdentities, PUBLIC_AD_NETWORKS, PUBLIC_RELATIONSHIPS } from "./sql.ts";

export type CheckerNetwork = {
  slug: string;
  name: string;
  /** Live: confirmed by our latest check. Stale: the site still lists it, but recent checks
   * couldn't confirm it again. Ended: gone. */
  status: "live" | "stale" | "ended";
  /** When we first confirmed it. */
  since: string | null;
  ended: string | null;
  /** The network the site's ads.txt names as its manager. */
  manager: boolean;
};

export type CheckerSite = {
  domain: string;
  found: true;
  checked: string | null;
  /** Current networks first (the manager leads), then ended ones, latest first. */
  networks: CheckerNetwork[];
  /** A traffic group key like "top-100k" or "not-ranked"; null when unknown. */
  traffic: string | null;
  /** Domain Rating by Ahrefs; null when unknown. */
  dr: number | null;
  /** `page` is true when /ad-networks/niches/<slug> is published. */
  niche: { slug: string; name: string; page: boolean } | null;
};

export type CheckerResponse = CheckerSite | { domain: string; found: false };

type Row = {
  domain: string;
  checked: Date | string | null;
  traffic: string | null;
  dr: number | null;
  niche: string | null;
  evidence: unknown;
  relationships: {
    slug: string;
    name: string;
    status: "confirmed" | "stale" | "ended";
    relationship_type: string;
    first_confirmed_at: string | null;
    ended_at: string | null;
    evidence: unknown;
  }[];
};

const time = (value: string | null) => (value ? Date.parse(value) : 0);

export async function getCheckerSite(domain: string): Promise<CheckerResponse> {
  const [result, identities] = await Promise.all([
    query<Row>(
      `select p.normalized_domain as domain,p.last_successful_check_at as checked,
        p.traffic_group as traffic,p.domain_rating as dr,p.niche,
        jsonb_build_object('manager_domains',p.last_check_evidence->'manager_domains') as evidence,
        r.relationships
      from public.ad_network_publishers p
      cross join lateral (select jsonb_agg(jsonb_build_object('slug',n.slug,'name',n.name,
          'status',r.status,'relationship_type',r.relationship_type,
          'first_confirmed_at',r.first_confirmed_at,'ended_at',r.ended_at,
          'evidence',jsonb_build_object('manager_domain',r.evidence->'manager_domain',
            'matched_signal',r.evidence->'matched_signal'))) as relationships
        from ${PUBLIC_RELATIONSHIPS} r join ${PUBLIC_AD_NETWORKS} n on n.id=r.ad_network_id
        where r.publisher_id=p.id and r.status in ('confirmed','stale','ended')) r
      where p.normalized_domain=$1 and r.relationships is not null
      limit 1`,
      [domain],
    ),
    loadNetworkIdentities(),
  ]);
  const row = result.rows[0];
  if (!row) return { domain, found: false };

  const managers: ManagerRelationship[] = row.relationships.filter(
    (r) => r.status === "confirmed" && r.relationship_type === "primary_or_exclusive_manager",
  );
  const manager = deriveManagedBy(row.evidence, identities, managers).managed_by?.slug ?? null;
  const networks: CheckerNetwork[] = row.relationships.map((r) => ({
    slug: r.slug,
    name: r.name,
    status: r.status === "confirmed" ? "live" : r.status,
    since: r.first_confirmed_at ? iso(r.first_confirmed_at) : null,
    ended: r.status === "ended" && r.ended_at ? iso(r.ended_at) : null,
    manager: r.status !== "ended" && r.slug === manager,
  }));
  networks.sort(
    (a, b) =>
      Number(a.status === "ended") - Number(b.status === "ended") ||
      Number(b.manager) - Number(a.manager) ||
      time(b.ended) - time(a.ended) ||
      a.name.localeCompare(b.name),
  );

  const niche = getAdNetworkNiche(row.niche);
  const nichePages = niche ? await publishedNichePages() : null;
  return {
    domain: row.domain,
    found: true,
    checked: row.checked ? iso(row.checked) : null,
    networks,
    traffic: row.traffic,
    dr: typeof row.dr === "number" ? row.dr : null,
    niche: niche
      ? { slug: niche.slug, name: niche.name, page: nichePages?.has(niche.slug) ?? false }
      : null,
  };
}
