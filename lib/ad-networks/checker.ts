// How the ad network checker words one site's result: the lead sentence, each network's status,
// the history list. Ported from stack127's ad-network-checker-view.ts with the same rules. Pure
// and browser-safe (no Node modules), so the checker runs it in the browser.
import type { AdNetworkCheckerSiteView, AdNetworkRef, AdNetworkSiteRelationship } from "./types.ts";

export const NOT_LISTED = "Not listed";

/** The query parameter a shared checker link carries (stack127's). `domain` is read too. */
export const SITE_PARAM = "site";
const siteParams = [SITE_PARAM, "domain"];

/** The site a checker link asks for, or "" for a clean link. */
export function siteFromSearch(search: string) {
  const params = new URLSearchParams(search);
  for (const key of siteParams) {
    const value = params.get(key)?.trim();
    if (value) return value.slice(0, 2048);
  }
  return "";
}

export type SiteInput = { domain: string; ok: true } | { message: string; ok: false };

const LABEL = /^(?!-)[a-z0-9-]{1,63}(?<!-)$/;
const ENDING = /^(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/;
const badDomain = "Enter a domain such as example.com.";

/**
 * A bare domain or any URL on the site, as the domain we store it under: lower case, no `www.`,
 * non-Latin names in their xn-- form. The server checks it again, more strictly.
 */
export function normalizeSite(raw: string): SiteInput {
  const text = raw.trim();
  if (!text) return { message: "Enter a website.", ok: false };
  if (text.length > 2048 || /[\s@*]/.test(text)) return { message: badDomain, ok: false };
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `http://${text}`);
  } catch {
    return { message: badDomain, ok: false };
  }
  const host = url.hostname
    .toLowerCase()
    .replace(/\.$/, "")
    .replace(/^www\./, "");
  const labels = host.split(".");
  if (
    !/^https?:$/.test(url.protocol) ||
    url.username ||
    url.password ||
    url.port ||
    host.length > 253 ||
    labels.length < 2 ||
    !labels.every((label) => LABEL.test(label)) ||
    !ENDING.test(labels[labels.length - 1] ?? "")
  ) {
    return { message: badDomain, ok: false };
  }
  return { domain: host, ok: true };
}

const monthYear = new Intl.DateTimeFormat("en-US", {
  month: "short",
  timeZone: "UTC",
  year: "numeric",
});
const fullDate = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
  year: "numeric",
});

const valid = (iso: string | null | undefined): iso is string =>
  Boolean(iso) && !Number.isNaN(new Date(iso as string).getTime());

/** `Mar 2021`. */
export const formatMonth = (iso: string | null | undefined) =>
  valid(iso) ? monthYear.format(new Date(iso)) : NOT_LISTED;

/** `Oct 12, 2026`. */
export const formatDay = (iso: string | null | undefined) =>
  valid(iso) ? fullDate.format(new Date(iso)) : NOT_LISTED;

/** `Mediavine`, `Mediavine and Amazon APS`, `A, B, and C`. Pass `or` for `A, B, or C`. */
export function names(list: readonly AdNetworkRef[], join: "and" | "or" = "and") {
  if (list.length <= 2) return list.map((item) => item.name).join(` ${join} `);
  return `${list
    .slice(0, -1)
    .map((item) => item.name)
    .join(", ")}, ${join} ${list[list.length - 1]?.name}`;
}

const statusOrder = { confirmed: 0, stale: 1, ended: 2 } as const;

/** The manager first, then current networks, then ones not seen lately, then ended ones. */
export function sortedRelationships(view: AdNetworkCheckerSiteView) {
  const manager = view.site.managed_by?.slug;
  return [...view.relationships].sort(
    (a, b) =>
      Number(b.slug === manager) - Number(a.slug === manager) ||
      statusOrder[a.status] - statusOrder[b.status] ||
      a.name.localeCompare(b.name),
  );
}

/** True when this network is the site's main ad manager. */
export const isManager = (view: AdNetworkCheckerSiteView, network: AdNetworkRef) =>
  view.site.managed_by?.slug === network.slug;

/**
 * How we confirmed a network, from its stored verification method. Unknown methods stay unknown,
 * and page-only evidence never reads as an ads.txt statement.
 */
export type Evidence = "manager" | "seller" | "page" | "unknown";

export function evidenceOf(relationship: AdNetworkSiteRelationship): Evidence {
  switch (relationship.verification_method) {
    case "ads_txt_managerdomain":
      return "manager";
    case "ads_txt_and_adsense_account":
    case "ads_txt_and_page_signature":
      return "seller";
    case "page_signature":
      return "page";
    default:
      return "unknown";
  }
}

/** True when every network was confirmed from the ads.txt file. */
export const allFromAdsTxt = (view: AdNetworkCheckerSiteView) =>
  view.relationships.every((row) => ["manager", "seller"].includes(evidenceOf(row)));

/** What the site's ads.txt says about one network, worded to match the evidence. */
export function saysLabel(view: AdNetworkCheckerSiteView, relationship: AdNetworkSiteRelationship) {
  const evidence = evidenceOf(relationship);
  if (evidence === "page" && relationship.status === "stale")
    return "Not listed. We last found it in page ad code";
  if (evidence === "page" && relationship.status !== "ended")
    return "Not listed. Its page ad code shows it";
  if (evidence === "page" || evidence === "unknown") return NOT_LISTED;
  if (relationship.status === "ended") return "No longer lists it";
  if (evidence === "seller") return "Allows it to sell ad space";
  return isManager(view, relationship) ? "Names it as the ad manager" : "Names it as an ad manager";
}

/** The status word, and for stale and ended networks the date that goes with it. */
export function statusOf(relationship: AdNetworkSiteRelationship): {
  label: string;
  tone: "success" | "warning" | "neutral";
  note?: string;
} {
  if (relationship.status === "confirmed") return { label: "Confirmed live", tone: "success" };
  if (relationship.status === "stale")
    return {
      label: "Verification stale",
      tone: "warning",
      note: relationship.last_confirmed_at
        ? `Last confirmed ${formatDay(relationship.last_confirmed_at)}`
        : undefined,
    };
  return {
    label: relationship.ended_at ? `Ended ${formatMonth(relationship.ended_at)}` : "Ended",
    tone: "neutral",
  };
}

/** Who to count: `it`, `both`, or `all 6`. */
const countWord = (count: number) => (count === 1 ? "it" : count === 2 ? "both" : `all ${count}`);

/** Each evidence group as a first sentence about the site, or a later one that adds to it. */
const sentences: Record<
  Evidence,
  (list: AdNetworkRef[], domain: string, first: boolean) => string
> = {
  manager: (list, domain, first) =>
    `${first ? `${domain}'s ads.txt file names` : " Its ads.txt file also names"} ${names(list)} as ${list.length === 1 && first ? "its ad manager" : list.length === 1 ? "an ad manager" : "ad managers"}.`,
  seller: (list, domain, first) =>
    first
      ? `${domain}'s ads.txt file lets ${names(list)} sell its ad space.`
      : ` It also lets ${names(list)} sell its ad space.`,
  page: (list, domain, first) =>
    first
      ? `The ad code on ${domain}'s pages shows ${names(list)}.`
      : ` The ad code on its pages shows ${names(list)}.`,
  unknown: (list, domain, first) =>
    first ? `We confirmed ${names(list)} on ${domain}.` : ` We also confirmed ${names(list)}.`,
};

export type LeadPart = { manager?: AdNetworkRef; text: string };

/**
 * The sentence under the site's name: who runs its ads, who else sells its space, and when we
 * confirmed them. Each network is worded by how we confirmed it, and each part appears only when
 * the data behind it exists. A part with `manager` starts "<domain> runs <manager>".
 */
export function leadFor(view: AdNetworkCheckerSiteView): LeadPart[] {
  const { domain, managed_by: manager, manager_domain: managerDomain } = view.site;
  const rows = sortedRelationships(view);
  const current = rows.filter((row) => row.status === "confirmed");
  const stale = rows.filter((row) => row.status === "stale");
  // "Runs" needs the MANAGERDOMAIN line: the site's own, or the relationship's stored method.
  const lead = manager
    ? current.find(
        (row) => row.slug === manager.slug && (managerDomain || evidenceOf(row) === "manager"),
      )
    : undefined;
  const parts: LeadPart[] = [];
  if (lead)
    parts.push({
      manager: lead,
      text: `, and its ads.txt file names ${lead.name} as its ad manager.`,
    });

  for (const evidence of ["manager", "seller", "page", "unknown"] as const) {
    const list = current.filter((row) => row !== lead && evidenceOf(row) === evidence);
    if (list.length) parts.push({ text: sentences[evidence](list, domain, parts.length === 0) });
  }
  if (!parts.length)
    parts.push({
      text: `We haven't confirmed a network we track on ${domain} in our latest checks.`,
    });

  const dates = current
    .map((row) => row.last_confirmed_at)
    .filter((value): value is string => Boolean(value))
    .sort();
  if (dates.length) {
    const first = formatDay(dates[0]);
    const last = formatDay(dates[dates.length - 1]);
    const who = countWord(current.length);
    parts.push({
      text:
        first === last
          ? ` We confirmed ${who} live on ${last}.`
          : ` We last confirmed ${who} live between ${first} and ${last}.`,
    });
  }
  if (stale.length)
    parts.push({ text: ` We couldn't confirm ${names(stale)} in our latest checks.` });
  return parts;
}

export type HistoryEvent = { date: string; text: string };

/**
 * The site's network changes, newest first, from the events the API records. A move from one
 * network to another comes only from the API's `switched` event. The first check reads as our
 * starting point, since the networks on it may have been there long before.
 */
export function eventsFor(view: AdNetworkCheckerSiteView): HistoryEvent[] {
  const events = [...(view.events ?? [])].sort(
    (a, b) =>
      Number(a.kind === "first_check") - Number(b.kind === "first_check") ||
      b.date.localeCompare(a.date),
  );
  return events
    .map((event) => {
      const date = formatMonth(event.date);
      if (event.kind === "switched" && event.from_network && event.network)
        return { date, text: `Moved from ${event.from_network.name} to ${event.network.name}` };
      if (event.kind === "first_check") {
        const seen = event.networks?.length ? event.networks : event.network ? [event.network] : [];
        return {
          date,
          text: seen.length ? `Our first check, with ${names(seen)}` : "Our first check",
        };
      }
      const name = event.network?.name ?? event.from_network?.name;
      if (!name) return null;
      return { date, text: event.kind === "dropped" ? `Dropped ${name}` : `Added ${name}` };
    })
    .filter((event): event is HistoryEvent => event !== null);
}

/** Real changes, not only what our first check found. */
export const hasChanges = (view: AdNetworkCheckerSiteView) =>
  (view.events ?? []).some((event) => event.kind !== "first_check") ||
  view.relationships.some((item) => item.status === "ended");

/** The day of our first stored check on this site, when the history starts. */
export function firstCheck(view: AdNetworkCheckerSiteView) {
  return view.events?.find((event) => event.kind === "first_check")?.date ?? null;
}

/** The networks the similar sites were matched on, the same rule as the site loader. */
export function similarNetworks(view: AdNetworkCheckerSiteView): AdNetworkRef[] {
  const current = sortedRelationships(view).filter((item) => item.status === "confirmed");
  const manager = view.site.managed_by;
  return manager && current.some((item) => item.slug === manager.slug) ? [manager] : current;
}

export const adsTxtUrl = (domain: string) => `https://${domain}/ads.txt`;
