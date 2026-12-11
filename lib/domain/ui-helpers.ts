import type { DomainRegistration, RdapFetchStatus } from "./types.ts";

export class DomainApiError extends Error {
  status: number;
  code: string;
  retryAfterSeconds: number | null;

  constructor(message: string, status: number, code: string, retryAfterSeconds: number | null) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function isIpv4(value: string): boolean {
  const parts = value.split(".");
  if (parts.length !== 4) return false;
  return parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) >= 0 && Number(part) <= 255);
}

function isIpv6(value: string): boolean {
  const cleaned = value.startsWith("[") && value.endsWith("]") ? value.slice(1, -1) : value;
  if (!cleaned.includes(":") || !/^[0-9a-f:.]+$/i.test(cleaned)) return false;
  try {
    const parsed = new URL(`http://[${cleaned}]`);
    return parsed.hostname.startsWith("[") && parsed.hostname.endsWith("]");
  } catch {
    return false;
  }
}

/**
 * Lightweight browser pre-check for domain inputs. Server routes still run full
 * PSL + UTS-46 normalization via lib/domain/public-suffix.ts.
 */
export function cleanDomainInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error("Enter a domain name.");
  for (let i = 0; i < trimmed.length; i += 1) {
    const code = trimmed.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      throw new Error("Domain names cannot contain control characters.");
    }
  }

  let candidate = trimmed;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(candidate)) {
    let parsed: URL;
    try {
      parsed = new URL(candidate);
    } catch {
      throw new Error("Enter a valid domain name or URL.");
    }
    if (parsed.username || parsed.password) {
      throw new Error("URLs with credentials are not accepted.");
    }
    candidate = parsed.hostname;
  } else {
    candidate = candidate.replace(/[/?#].*$/, "");
    if (candidate.includes(":") && !candidate.includes("::") && !candidate.startsWith("[")) {
      const [host, port] = candidate.split(":");
      if (port && /^\d+$/.test(port)) candidate = host;
    }
  }

  candidate = candidate.replace(/\.$/, "");
  if (!candidate || /\s/.test(candidate)) {
    throw new Error("Enter a valid domain name without spaces.");
  }
  if (isIpv4(candidate) || isIpv6(candidate)) {
    throw new Error("Enter a domain name rather than an IP address.");
  }
  if (!candidate.includes(".")) {
    throw new Error("Include a domain ending, like example.com.");
  }
  return candidate;
}

/** Validates an external HTTP/HTTPS link from RDAP/WHOIS (rejects mailto, javascript, credentials). */
export function safeExternalUrl(
  raw: string | null | undefined,
): { href: string; label: string } | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Reject non-http schemes like mailto:, tel:, javascript:, data:
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !/^https?:\/\//i.test(trimmed)) return null;
  try {
    const parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    if (parsed.username || parsed.password) return null;
    if (!parsed.hostname.includes(".")) return null;
    return { href: parsed.toString(), label: parsed.hostname.replace(/^www\./, "") };
  } catch {
    return null;
  }
}

/** Strips RFC 6350 jCard `tel:` URI prefix for clean display & clipboard copy. */
export function formatPhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^tel:/i, "").trim();
  return cleaned || null;
}

export async function postDomainApi<T>(
  endpoint: string,
  payload: Record<string, unknown>,
  signal: AbortSignal,
): Promise<T> {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const message =
      typeof data?.error?.message === "string"
        ? data.error.message
        : typeof data?.message === "string"
          ? data.message
          : "Couldn't complete the domain check. Try again in a moment.";
    const code = typeof data?.error?.code === "string" ? data.error.code : "request_failed";
    const retryHeader = response.headers.get("retry-after");
    const retryAfterSeconds = retryHeader ? Number.parseInt(retryHeader, 10) : null;
    throw new DomainApiError(
      message,
      response.status,
      code,
      Number.isFinite(retryAfterSeconds) ? retryAfterSeconds : null,
    );
  }
  return data as T;
}

export function syncDomainUrlQuery(params: Record<string, string | null | undefined>) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(params)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  window.history.replaceState(window.history.state, "", url);
}

/** ISO YYYY-MM-DD in UTC so registry timestamps never shift across local timezones. */
export function formatIsoDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toISOString().slice(0, 10);
}

/** Readable UTC date like "Jul 12, 2027". */
export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function addUtcDays(iso: string, days: number): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  d.setUTCDate(d.getUTCDate() + days);
  return formatShortDate(d.toISOString());
}

/**
 * Exact UTC calendar years, months, and days for hero age displays.
 * Avoids fractional-year drift on exact anniversaries (e.g. 2025-12-11 -> 2026-12-11 = "1 yr").
 */
export function formatAgeHeadline(
  registrationIso: string,
  now = new Date(),
): {
  headline: string;
  totalDays: number;
} | null {
  const start = new Date(registrationIso);
  if (Number.isNaN(start.getTime())) return null;
  const totalDays = Math.max(0, Math.floor((now.getTime() - start.getTime()) / 86_400_000));
  if (now.getTime() <= start.getTime()) {
    return { headline: "0 days", totalDays: 0 };
  }

  let years = now.getUTCFullYear() - start.getUTCFullYear();
  let months = now.getUTCMonth() - start.getUTCMonth();
  let days = now.getUTCDate() - start.getUTCDate();

  if (days < 0) {
    // Days in the previous UTC month before `now`.
    const prevMonthLastDay = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0),
    ).getUTCDate();
    days += prevMonthLastDay;
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }
  if (years < 0) {
    return { headline: "0 days", totalDays: 0 };
  }

  if (years === 0 && months === 0) {
    return { headline: `${totalDays} ${totalDays === 1 ? "day" : "days"}`, totalDays };
  }
  if (years === 0) {
    const moLabel = `${months} ${months === 1 ? "mo" : "mos"}`;
    return {
      headline: days > 0 ? `${moLabel} ${days} d` : moLabel,
      totalDays,
    };
  }
  const yrLabel = `${years} ${years === 1 ? "yr" : "yrs"}`;
  const moLabel = months > 0 ? ` ${months} ${months === 1 ? "mo" : "mos"}` : "";
  return {
    headline: `${yrLabel}${moLabel}`,
    totalDays,
  };
}

export function coverageLabel(result: DomainRegistration): string {
  const protocol =
    result.registryFetch?.protocol === "whois" || result.coverage.source === "whois"
      ? "WHOIS"
      : "RDAP";
  if (result.coverage.operator) {
    return `${result.coverage.operator} (${protocol})`;
  }
  if (result.coverage.host) {
    return `${result.coverage.host} (${protocol})`;
  }
  return protocol;
}

export function fetchFailureNotice(
  status: RdapFetchStatus,
  domain: string,
  tld: string,
): { title: string; detail: string } | null {
  switch (status) {
    case "registered":
    case "not_registered":
      return null;
    case "no_service":
      return {
        title: `No public registry lookup for .${tld}`,
        detail: `We don't have a verified RDAP or WHOIS endpoint for .${tld}, so we can't verify ${domain}.`,
      };
    case "rate_limited":
      return {
        title: "Registry rate limit hit",
        detail: `The .${tld} registry temporarily throttled lookups. Wait a minute and try again.`,
      };
    case "blocked":
      return {
        title: "Registry refused the lookup",
        detail: `The .${tld} registry blocked automated queries for ${domain} right now.`,
      };
    case "timeout":
      return {
        title: "Registry timed out",
        detail: `The .${tld} registry didn't respond in time. Try running the check again.`,
      };
    default:
      return {
        title: "Registry returned an error",
        detail: `The .${tld} registry returned an unexpected error for ${domain}.`,
      };
  }
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

/**
 * Generates a standards-compliant .ics calendar reminder 30 days before expiration,
 * clamped to today UTC if expiry is within 30 days. Returns empty string if already expired.
 */
export function buildRenewalIcs(
  domain: string,
  expiryIso: string,
  registrar: string | null,
  now = new Date(),
): string {
  const expiry = new Date(expiryIso);
  if (Number.isNaN(expiry.getTime())) return "";
  if (expiry.getTime() <= now.getTime()) return "";

  const todayUtcStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  const thirtyDaysBefore = new Date(expiry.getTime() - 30 * 86_400_000);
  const reminder =
    thirtyDaysBefore.getTime() < todayUtcStart.getTime() ? todayUtcStart : thirtyDaysBefore;

  const ymd = (d: Date) =>
    `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`;
  const stamp = (d: Date) =>
    `${ymd(d)}T${String(d.getUTCHours()).padStart(2, "0")}${String(d.getUTCMinutes()).padStart(2, "0")}${String(d.getUTCSeconds()).padStart(2, "0")}Z`;
  const nextDay = new Date(reminder.getTime() + 86_400_000);
  const safeDomain = domain.replace(/[\r\n]/g, "").trim();
  const safeRegistrar = (registrar ?? "your registrar").replace(/[\r\n]/g, " ").trim();
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//stack127.com//Domain Expiry Reminder//EN",
    "BEGIN:VEVENT",
    `UID:renew-${safeDomain.replace(/[^a-z0-9.-]/gi, "")}-${ymd(expiry)}@stack127.com`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART;VALUE=DATE:${ymd(reminder)}`,
    `DTEND;VALUE=DATE:${ymd(nextDay)}`,
    `SUMMARY:${escapeIcsText(`Renew ${safeDomain} (expires ${formatIsoDate(expiryIso)})`)}`,
    `DESCRIPTION:${escapeIcsText(`${safeDomain} expires on ${formatIsoDate(expiryIso)} at ${safeRegistrar}. Check auto-renew and payment method.`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
