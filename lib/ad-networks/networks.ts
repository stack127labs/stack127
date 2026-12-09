// The published networks, and the /ad-networks directory. SQL is stack127's, unchanged.
import { query } from "../db.ts";
import { type AdNetworkNicheSlug, getAdNetworkNiche } from "./niches.ts";
import { getAdNetworkNichesPageData } from "./niches-page.ts";
import { joiningRules } from "./shared.ts";
import { memo, PUBLIC_AD_NETWORKS, PUBLIC_RELATIONSHIPS, share } from "./sql.ts";
import type { AdNetworkDirectoryData, AdNetworkListRow } from "./types.ts";

const loadAdNetworks = memo(async (): Promise<AdNetworkListRow[]> => {
  const result = await query<AdNetworkListRow>(`
    select n.id, n.slug, n.name, n.official_url, n.summary,
      count(r.publisher_id) filter (where r.status = 'confirmed')::int as verified_count,
      count(r.publisher_id) filter (where r.status in ('confirmed','stale'))::int as listed_count,
      count(r.publisher_id) filter (where r.status = 'stale')::int as stale_count,
      count(r.publisher_id) filter (where r.status = 'ended')::int as ended_count
    from ${PUBLIC_AD_NETWORKS} n
    left join ${PUBLIC_RELATIONSHIPS} r on r.ad_network_id = n.id
    group by n.id,n.slug,n.name,n.official_url,n.summary
    order by n.name, n.id
  `);
  return result.rows.map((row) => ({ ...row, verified_count: Number(row.verified_count) }));
});

/** Published networks with their site counts, by name. `search` matches name or slug. */
export async function listAdNetworks(search = ""): Promise<AdNetworkListRow[]> {
  const needle = search.toLowerCase();
  return (await loadAdNetworks()).filter(
    (network) =>
      network.name.toLowerCase().includes(needle) || network.slug.toLowerCase().includes(needle),
  );
}

/** One published network, or null when it doesn't exist or its page isn't published. */
export async function getAdNetwork(slug: string): Promise<AdNetworkListRow | null> {
  return (await loadAdNetworks()).find((network) => network.slug === slug) ?? null;
}

/** The directory: every network ranked by listed sites, the easiest to join, and networks by niche. */
export const getAdNetworkDirectoryData = memo(async (): Promise<AdNetworkDirectoryData> => {
  const [networks, niches] = await Promise.all([loadAdNetworks(), getAdNetworkNichesPageData()]);
  const most_sites = networks
    .map((network) => ({
      ...network,
      confirmed_share: network.listed_count
        ? share(network.verified_count, network.listed_count)
        : null,
      minTraffic: joiningRules([network])[0] ?? null,
      rank: null as number | null,
    }))
    .sort((a, b) => b.listed_count - a.listed_count || a.slug.localeCompare(b.slug));
  for (const [index, network] of most_sites.entries())
    network.rank = network.listed_count ? index + 1 : null;
  const easiest_to_join = most_sites
    .flatMap((n) => (n.minTraffic ? [{ card: n, rule: n.minTraffic }] : []))
    .sort(
      (a, b) =>
        a.rule.amount - b.rule.amount ||
        a.rule.unit.localeCompare(b.rule.unit) ||
        b.card.listed_count - a.card.listed_count ||
        a.card.slug.localeCompare(b.card.slug),
    )
    .map(({ card }) => card);
  // data-gate: niche classification coverage; zero-count networks have no niche group.
  const by_niche = niches.niches.map((niche) => ({
    niche,
    networks: niche.networks.flatMap((n) => {
      const network = most_sites.find((row) => row.slug === n.slug);
      return network ? [{ ...network, niche_count: n.count, niche_share: n.share }] : [];
    }),
  }));
  return {
    networks: most_sites,
    most_sites,
    easiest_to_join,
    by_niche,
    listed: niches.listed,
    confirmed: niches.confirmed,
    networks_tracked: networks.length,
    confirmed_share: niches.listed ? share(niches.confirmed, niches.listed) : null,
    updated_at: niches.updated_at,
    availableSorts: [
      "most-sites",
      ...(easiest_to_join.length ? (["easiest-to-join"] as const) : []),
      ...(by_niche.length ? (["by-niche"] as const) : []),
    ],
    availableFilters: by_niche.length ? ["niche"] : [],
  };
});

export type AdNetworkDirectoryCardFacts = {
  /** Mean Domain Rating over the network's listed sites that have one; null when none are rated. */
  average_dr: number | null;
  /** Up to three niches with the most listed sites. Share is of all listed sites, unsorted ones included. */
  top_niches: { slug: AdNetworkNicheSlug; name: string; share: number }[];
};

/** Each directory card's average DR and top niches, keyed by network slug. */
export const getAdNetworkDirectoryCardFacts = memo(
  async (): Promise<Record<string, AdNetworkDirectoryCardFacts>> => {
    const [rows, niches] = await Promise.all([
      query<{
        slug: string;
        listed: number;
        rated: number;
        average: number | null;
        niches: { niche: AdNetworkNicheSlug; count: number }[];
      }>(`
      with records as materialized (
        select r.ad_network_id as id,p.niche,p.domain_rating from ${PUBLIC_RELATIONSHIPS} r
        join public.ad_network_publishers p on p.id=r.publisher_id where r.status in ('confirmed','stale')
      ), niche_counts as (
        select id,niche,count(*)::int as count,row_number() over(partition by id order by count(*) desc,niche) as place
        from records where niche is not null group by id,niche
      ) select n.slug,count(r.id)::int as listed,count(r.domain_rating)::int as rated,avg(r.domain_rating)::float8 as average,
        coalesce((select jsonb_agg(jsonb_build_object('niche',c.niche,'count',c.count) order by c.place)
          from niche_counts c where c.id=n.id and c.place<=3),'[]'::jsonb) as niches
      from ${PUBLIC_AD_NETWORKS} n left join records r on r.id=n.id group by n.id,n.slug`),
      getAdNetworkNichesPageData(),
    ]);
    // data-gate: niche rows wait for the same classification coverage as the niche pages.
    const nichesReady = niches.niches.length > 0;
    return Object.fromEntries(
      rows.rows.map((row) => [
        row.slug,
        {
          average_dr: row.rated && row.average !== null ? Math.round(row.average) : null,
          top_niches: nichesReady
            ? row.niches.flatMap(({ niche, count }) => {
                const known = getAdNetworkNiche(niche);
                return known && row.listed
                  ? [{ slug: niche, name: known.name, share: share(count, row.listed) }]
                  : [];
              })
            : [],
        },
      ]),
    );
  },
);
