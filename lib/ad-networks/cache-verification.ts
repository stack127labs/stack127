import { getPool } from "../db.ts";
import { clearAllMemos } from "../memo.ts";
import type { SiteCheckResponse } from "./checker-shared.ts";
import { getAdNetworkNiche } from "./niches.ts";
import { AD_NETWORK_SITES_PAGE_SIZE } from "./report.ts";
import { getSiteCheck } from "./site-check.ts";
import { getAdNetworkSites } from "./sites.ts";
import { PUBLIC_AD_NETWORKS } from "./sql.ts";

/** Reports have their own sources; they are never network identity slugs. */
export function adNetworkPageKind(path: string) {
  if (path === "/ad-networks/stats") return "stats";
  if (path === "/ad-networks/niches") return "niches";
  if (path.startsWith("/ad-networks/niches/")) {
    return getAdNetworkNiche(path.slice("/ad-networks/niches/".length)) ? "niche" : "missing";
  }
  return /^\/ad-networks\/[^/]+$/.test(path) ? "network" : "missing";
}

/**
 * Resolve a real request for each ad-network API route and load its expected value directly
 * from PostgreSQL (after clearing in-process memos so verification reads fresh database state).
 */
export async function getAdNetworkApiVerification(
  path: string,
): Promise<{ requestPath: string; expected: unknown | null }> {
  const checker = path === "/api/ad-networks/site";
  if (!checker && path !== "/api/ad-networks/sites") {
    throw new Error("Unsupported ad-network API verification");
  }
  clearAllMemos();
  const parent = checker ? "ad-network-checker" : "ad-networks";
  const visible = (
    await getPool().query<{ is_published: boolean }>(
      "select is_published from public.stack127_pages where slug=$1",
      [parent],
    )
  ).rows[0]?.is_published;
  if (!visible)
    return { requestPath: checker ? `${path}?domain=stack127.com` : path, expected: null };

  // Inspect a recently changed site on a published network.
  const sample = (
    await getPool().query<{ domain: string; network: string }>(`
      select p.normalized_domain as domain, n.slug as network
      from public.ad_network_publishers p
      join public.ad_network_publisher_relationships r on r.publisher_id = p.id
      join ${PUBLIC_AD_NETWORKS} n on n.id = r.ad_network_id
      where r.status in (${checker ? "'confirmed','stale','ended'" : "'confirmed','stale'"})
      order by greatest(p.updated_at, r.updated_at, n.updated_at) desc, p.normalized_domain, n.slug
      limit 1`)
  ).rows[0];

  if (checker) {
    const domain = sample?.domain ?? "stack127.com";
    const requestPath = `${path}?${new URLSearchParams({ domain })}`;
    const site = await getSiteCheck(domain);
    const expected: SiteCheckResponse = site ? { found: true, site } : { found: false, domain };
    return { requestPath, expected };
  }

  const network =
    sample?.network ??
    (
      await getPool().query<{ slug: string }>(
        `select slug from ${PUBLIC_AD_NETWORKS} order by slug limit 1`,
      )
    ).rows[0]?.slug ??
    null;
  if (!network) return { requestPath: path, expected: null };

  const q = sample ? sample.domain.slice(0, 100) : "";
  const params = new URLSearchParams({ network });
  if (q) params.set("q", q);
  const expected = await getAdNetworkSites({
    network,
    niche: null,
    q,
    sort: "traffic",
    page: 1,
    pageSize: AD_NETWORK_SITES_PAGE_SIZE,
    minDr: null,
  });
  return { requestPath: `${path}?${params}`, expected };
}
