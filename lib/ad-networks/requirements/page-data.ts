// Server-only data loader for /ad-network-requirements-checker: published networks with logos,
// plus real niche peer counts from confirmed ads.txt / ad-code checks.
import { query } from "../../db.ts";
import { networkLogo } from "../logos.ts";
import { listAdNetworks } from "../networks.ts";
import { adNetworkNiches } from "../niches.ts";
import { memo, PUBLIC_AD_NETWORKS, PUBLIC_RELATIONSHIPS } from "../sql.ts";
import { adNetworkProfiles } from "./profiles.ts";
import type { NicheSlug, RequirementsPageData } from "./types.ts";

const profileSlugs = adNetworkProfiles.map((profile) => profile.slug);

const loadPeers = memo(async (): Promise<RequirementsPageData["peers"]> => {
  const rows = (
    await query<{ niche: NicheSlug; slug: string; count: number }>(
      `select p.niche, n.slug, count(distinct p.id)::int as count
       from public.ad_network_publishers p
       join ${PUBLIC_RELATIONSHIPS} r on r.publisher_id = p.id and r.status = 'confirmed'
       join ${PUBLIC_AD_NETWORKS} n on n.id = r.ad_network_id
       where p.niche = any($1::text[]) and n.slug = any($2::text[])
       group by p.niche, n.slug
       order by p.niche, n.slug`,
      [adNetworkNiches.map((niche) => niche.slug), profileSlugs],
    )
  ).rows;

  const peers = Object.fromEntries(
    adNetworkNiches.map((niche) => [niche.slug, {}]),
  ) as RequirementsPageData["peers"];
  for (const row of rows) peers[row.niche][row.slug] = Number(row.count);
  return peers;
});

export const loadRequirementsPageData = memo(async (): Promise<RequirementsPageData> => {
  const [list, peers] = await Promise.all([listAdNetworks(), loadPeers()]);
  const bySlug = new Map(list.map((network) => [network.slug, network]));
  const networks = profileSlugs.flatMap((slug) => {
    const network = bySlug.get(slug);
    return network
      ? [
          {
            slug,
            name: network.name,
            logo: networkLogo(slug),
            directoryHref: `/ad-networks/${slug}`,
          },
        ]
      : [];
  });
  const activeCount = adNetworkProfiles.filter(
    (profile) => profile.lane !== "legacy" && bySlug.has(profile.slug),
  ).length;
  const peerTotals: Partial<Record<string, number>> = {};
  for (const nicheMap of Object.values(peers)) {
    for (const [slug, count] of Object.entries(nicheMap)) {
      if (count) peerTotals[slug] = (peerTotals[slug] ?? 0) + count;
    }
  }
  return { networks, activeCount, peers, peerTotals };
});
