// The ad network checker's input rule, shared by the browser and the API so both accept the same
// addresses. Pure: no imports, safe in client code.

export type SiteInput = { ok: true; domain: string } | { ok: false; message: string };

const label = /^(?!-)[a-z0-9-]{1,63}(?<!-)$/;
const ending = /^(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/;
const invalid = "Enter a domain like example.com.";

/** A bare domain or any address on the site, as the host we store it under (no "www."). */
export function normalizeSite(raw: string): SiteInput {
  const text = raw.trim();
  if (!text) return { ok: false, message: "Enter a domain." };
  if (text.length > 2000) return { ok: false, message: invalid };
  let host: string;
  try {
    host = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `http://${text}`).hostname;
  } catch {
    return { ok: false, message: invalid };
  }
  host = host
    .toLowerCase()
    .replace(/\.$/, "")
    .replace(/^www\./, "");
  const labels = host.split(".");
  if (
    host.length > 253 ||
    labels.length < 2 ||
    !labels.every((part) => label.test(part)) ||
    !ending.test(labels[labels.length - 1])
  )
    return { ok: false, message: invalid };
  return { ok: true, domain: host };
}

/** How a network shows up on a site: its ad manager, named as a manager without being the site's
 * one manager (two managers listed, or an old manager), listed as a seller, or seen in its ad code. */
export type CheckRole = "manager" | "named" | "seller" | "code";
/** live: found on the latest check. stale: not found lately. ended: gone. */
export type CheckStatus = "live" | "stale" | "ended";

export type CheckNetwork = {
  slug: string;
  name: string;
  logo: string | null;
  role: CheckRole;
  status: CheckStatus;
  firstSeen: string | null;
  lastSeen: string | null;
  endedAt: string | null;
};

/** What the checker shows for one site. Dates are ISO strings. */
export type SiteCheck = {
  domain: string;
  favicon: string | null;
  checkedAt: string | null;
  traffic: string | null;
  domainRating: number | null;
  /** Null when unknown or a placeholder date. */
  registered: string | null;
  niche: { slug: string; name: string; href: string | null } | null;
  platform: string | null;
  manager: { slug: string; name: string } | null;
  /** The MANAGERDOMAIN the site's ads.txt names, also when it's a company I don't track. */
  managerDomain: string | null;
  networks: CheckNetwork[];
  adsTxt: {
    lines: number;
    companies: number;
    direct: number;
    reseller: number;
    top: { name: string; lines: number }[];
    /** The file's first lines, as read on the last check. */
    preview: string | null;
  } | null;
};

/** The API's answer: the site, or that it isn't listed. */
export type SiteCheckResponse = { found: true; site: SiteCheck } | { found: false; domain: string };
