// Parses the query string of the sites table and checker lookups (stack127's /api/ad-networks
// routes). Anything outside these rules is refused before it reaches the database.
import { isIP } from "node:net";
import { domainToASCII } from "node:url";
import { parse } from "tldts";
import { type AdNetworkNicheSlug, getAdNetworkNiche } from "./niches.ts";
import { AD_NETWORK_DR_FILTER_STEPS, AD_NETWORK_SITES_PAGE_SIZE } from "./report.ts";
import type { AdNetworkDrFilter, AdNetworkSitesQuery, AdNetworkSitesSort } from "./types.ts";

export class AdNetworkInputError extends Error {}

const sorts = new Set([
  "domain",
  "traffic",
  "oldest",
  "newest",
  "checked",
  "highest-dr",
  "lowest-dr",
]);
// Only the select's exact steps, so each DR view has one cache key (`dr=30`, never `dr=030` or `dr=31`).
const drSteps = new Map(AD_NETWORK_DR_FILTER_STEPS.map((step) => [String(step), step]));
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** `network`, `niche`, `q`, `sort`, `page`, `pageSize` and `dr` into a sites query. */
export function parseAdNetworkSitesParams(params: URLSearchParams): AdNetworkSitesQuery {
  const allowed = new Set(["network", "niche", "q", "sort", "page", "pageSize", "dr"]);
  for (const key of params.keys()) {
    if (!allowed.has(key) || params.getAll(key).length > 1)
      throw new AdNetworkInputError(`Invalid parameter: ${key}`);
  }
  const network = params.get("network") || null;
  const niche = params.get("niche") || null;
  const q = (params.get("q") ?? "").trim().toLowerCase();
  const sort = params.get("sort") ?? (network || niche ? "traffic" : "domain");
  if (network && (network.length > 100 || !slug.test(network)))
    throw new AdNetworkInputError("Invalid network.");
  if (niche && !getAdNetworkNiche(niche)) throw new AdNetworkInputError("Invalid niche.");
  // biome-ignore lint/suspicious/noControlCharactersInRegex: refusing control characters is the point.
  if (q.length > 100 || /[\x00-\x1f\x7f]/.test(q))
    throw new AdNetworkInputError("Search must be at most 100 characters.");
  if (!sorts.has(sort)) throw new AdNetworkInputError("Invalid sort.");
  const dr = params.get("dr");
  const minDr = dr === null ? null : drSteps.get(dr);
  if (minDr === undefined) throw new AdNetworkInputError("Invalid dr.");
  function integer(key: string, fallback: number, max: number) {
    const raw = params.get(key);
    if (raw === null) return fallback;
    if (!/^[1-9]\d*$/.test(raw) || Number(raw) > max)
      throw new AdNetworkInputError(`Invalid ${key}.`);
    return Number(raw);
  }
  return {
    network,
    niche: niche as AdNetworkNicheSlug | null,
    q,
    sort: sort as AdNetworkSitesSort,
    page: integer("page", 1, 10000),
    pageSize: integer("pageSize", AD_NETWORK_SITES_PAGE_SIZE, 100),
    minDr: minDr as AdNetworkDrFilter | null,
  };
}

/** One `domain` (a domain or URL) into a normalized public domain, `www.` removed. */
export function parseAdNetworkSiteParams(params: URLSearchParams): string {
  if ([...params.keys()].some((key) => key !== "domain") || params.getAll("domain").length !== 1) {
    throw new AdNetworkInputError("Supply one domain.");
  }
  const input = params.get("domain")?.trim() ?? "";
  // Userinfo (`@`) and any port, even a default one the URL parser would drop, are refused.
  const authority = input.replace(/^https?:\/\//i, "").split(/[/?#]/)[0] ?? "";
  if (!input || input.length > 2048 || /[\s@*\\]/.test(input) || authority.includes(":"))
    throw new AdNetworkInputError("Enter a public website domain.");
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
  } catch {
    throw new AdNetworkInputError("Enter a valid domain.");
  }
  const domain = domainToASCII(url.hostname.toLowerCase().replace(/\.$/, "")).replace(/^www\./, "");
  const labels = domain.split(".");
  // A suffix on the public suffix list only (not `.lan` or `.corp`), and a registrable domain
  // under it, never the bare suffix (`co.uk`).
  const suffix = parse(domain, { allowPrivateDomains: true });
  if (
    !/^https?:$/.test(url.protocol) ||
    url.username ||
    url.password ||
    url.port ||
    isIP(domain) ||
    domain.length > 253 ||
    labels.length < 2 ||
    labels.some((label) => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) ||
    !(suffix.isIcann || suffix.isPrivate) ||
    !suffix.domain ||
    /\.(?:local|localhost|internal|invalid|test|example)$/.test(domain)
  ) {
    throw new AdNetworkInputError("Enter a public website domain.");
  }
  return domain;
}
