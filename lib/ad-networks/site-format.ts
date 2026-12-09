// How a site's facts read in the sites table, the same rules as stack127's site-format.ts.
// Pure, so the server and the browser print the same words. Fixed en-US formats and UTC dates.
import { getAdNetworkNiche } from "./niches.ts";
import type { AdNetworkSiteRow, AdNetworkSitesResponse } from "./types.ts";

const dayFormat = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const fullDayFormat = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "Dec 9", or "Dec 9, 2026" with the year. Null for a missing or broken date. */
export function formatDay(iso: string | null | undefined, withYear = false) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return (withYear ? fullDayFormat : dayFormat).format(date);
}

/** Chrome's popularity groups, most visited first, as steps out of five. */
const trafficSteps: Record<string, number> = {
  "top-1k": 5,
  "top-10k": 4,
  "top-100k": 3,
  "top-1m": 2,
  "not-ranked": 1,
};
const trafficKey = (group: string) => group.toLowerCase().replace(/\s+/g, "-");

/** `top-100k` reads "Top 100k", `top-1m` "Top 1M", `not-ranked` "Not ranked". */
export function trafficText(group: string) {
  const text = trafficKey(group)
    .replace(/-/g, " ")
    .replace(/(\d)m\b/, "$1M");
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

/** 1 (not ranked) to 5 (top 1k), or null for an unknown group. */
export function trafficStep(group: string | null) {
  return group ? (trafficSteps[trafficKey(group)] ?? null) : null;
}

/** Registration year, and whole years old at the last check. The age needs both dates. */
export function domainAge(row: Pick<AdNetworkSiteRow, "domain_created_on" | "last_checked_at">) {
  if (!row.domain_created_on) return null;
  const created = new Date(row.domain_created_on);
  if (Number.isNaN(created.getTime())) return null;
  const year = created.getUTCFullYear();
  const checked = row.last_checked_at ? new Date(row.last_checked_at) : null;
  if (!checked || Number.isNaN(checked.getTime())) return { year, years: null };
  let years = checked.getUTCFullYear() - year;
  if (
    checked.getUTCMonth() < created.getUTCMonth() ||
    (checked.getUTCMonth() === created.getUTCMonth() && checked.getUTCDate() < created.getUTCDate())
  )
    years -= 1;
  return { year, years: Math.max(0, years) };
}

export function nicheName(slug: string | null) {
  return getAdNetworkNiche(slug)?.name ?? null;
}

/** The company the site's ads.txt names as its ad manager, or that domain when it isn't one of ours. */
export function managerName(row: Pick<AdNetworkSiteRow, "managed_by" | "manager_domain">) {
  return row.managed_by?.name ?? row.manager_domain ?? null;
}

/** The fields the sites table shows for one site. */
export type SitesTableRow = Pick<
  AdNetworkSiteRow,
  | "domain"
  | "publisher_name"
  | "niche"
  | "traffic_group"
  | "domain_created_on"
  | "platform"
  | "last_checked_at"
  | "managed_by"
  | "manager_domain"
> & {
  domain_rating: number | null;
  /** Niche tables only: the networks the site runs. */
  networks?: { slug: string; name: string }[];
};

/** One page of the sites table: only what it draws, so the page's HTML stays small. */
export type SitesTablePage = Pick<
  AdNetworkSitesResponse,
  | "total"
  | "page"
  | "pageSize"
  | "totalPages"
  | "effectiveSort"
  | "availableColumns"
  | "availableSorts"
  | "availableFilters"
> & {
  rows: SitesTableRow[];
  /** Niches some site in scope has, for the niche filter. */
  niches: { slug: string; name: string }[];
};

/** The sites API's answer (or the loader's) cut down to what the table draws. `networks` keeps
 * each site's networks, for niche tables. */
export function toSitesTablePage(
  response: AdNetworkSitesResponse,
  { networks = false }: { networks?: boolean } = {},
): SitesTablePage {
  return {
    rows: response.rows.map((row) => ({
      domain: row.domain,
      publisher_name: row.publisher_name,
      niche: row.niche,
      traffic_group: row.traffic_group,
      domain_created_on: row.domain_created_on,
      platform: row.platform,
      last_checked_at: row.last_checked_at,
      managed_by: row.managed_by ? { slug: row.managed_by.slug, name: row.managed_by.name } : null,
      manager_domain: row.manager_domain,
      domain_rating: row.domain_rating ?? null,
      ...(networks
        ? { networks: (row.networks ?? []).map(({ slug, name }) => ({ slug, name })) }
        : {}),
    })),
    total: response.total,
    page: response.page,
    pageSize: response.pageSize,
    totalPages: response.totalPages,
    effectiveSort: response.effectiveSort,
    availableColumns: response.availableColumns,
    availableSorts: response.availableSorts,
    availableFilters: response.availableFilters,
    niches: response.filters.niches.map(({ slug, name }) => ({ slug, name })),
  };
}
