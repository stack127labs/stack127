"use client";

export class DnsApiError extends Error {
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

function hasNonAscii(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    if (value.charCodeAt(i) > 0x7f) return true;
  }
  return false;
}

/**
 * Browser-safe DNS input cleaner (uses native URL/IDNA punycode without Node's url.domainToASCII).
 * Server routes still enforce full RFC normalization via lib/dns/normalize-name.ts.
 */
export function cleanDnsInput(raw: string): { normalizedName: string; inputKind: "name" | "ip" } {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error("Enter a domain or hostname.");
  for (let i = 0; i < trimmed.length; i += 1) {
    const code = trimmed.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      throw new Error("The DNS name contains unsupported control characters.");
    }
  }

  let candidate = trimmed;
  if (/^https?:\/\//i.test(candidate)) {
    let parsed: URL;
    try {
      parsed = new URL(candidate);
    } catch {
      throw new Error("Enter a valid DNS name or HTTP/HTTPS URL.");
    }
    if (parsed.username || parsed.password) {
      throw new Error("URLs with credentials are not accepted.");
    }
    candidate = parsed.hostname;
  } else {
    candidate = candidate.replace(/\/.*$/, "");
  }

  candidate = candidate.replace(/\.$/, "").toLowerCase();
  if (!candidate) throw new Error("Enter a valid domain or hostname.");

  if (isIpv4(candidate)) return { normalizedName: candidate, inputKind: "ip" };
  if (isIpv6(candidate)) {
    const bare =
      candidate.startsWith("[") && candidate.endsWith("]") ? candidate.slice(1, -1) : candidate;
    return { normalizedName: bare, inputKind: "ip" };
  }

  if (/\s/.test(candidate) || (candidate.includes(":") && !candidate.includes("::"))) {
    throw new Error("Enter a valid DNS name or HTTP/HTTPS URL.");
  }

  // Use browser's built-in UTS-46 IDNA conversion for internationalized names, while allowing
  // underscore service labels (e.g. _dmarc.example.com, _sip._tcp.example.com).
  let ascii = candidate;
  if (hasNonAscii(candidate)) {
    try {
      ascii = new URL(`http://${candidate}`).hostname.replace(/\.$/, "").toLowerCase();
    } catch {
      throw new Error("Enter a valid DNS name or HTTP/HTTPS URL.");
    }
  }

  const labels = ascii.split(".");
  if (
    ascii.length > 253 ||
    labels.every((label) => /^\d+$/.test(label)) ||
    labels.some(
      (label) =>
        !label || label.length > 63 || !/^[a-z0-9_](?:[a-z0-9_-]*[a-z0-9_])?$/i.test(label),
    )
  ) {
    throw new Error("Enter a valid DNS name or HTTP/HTTPS URL.");
  }

  return { normalizedName: ascii, inputKind: "name" };
}

export async function postDnsApi<T>(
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
        : "Couldn't complete the DNS check. Try again in a moment.";
    const code = typeof data?.error?.code === "string" ? data.error.code : "request_failed";
    const retryHeader = response.headers.get("retry-after");
    const retryAfterSeconds = retryHeader ? Number.parseInt(retryHeader, 10) : null;
    throw new DnsApiError(
      message,
      response.status,
      code,
      Number.isFinite(retryAfterSeconds) ? retryAfterSeconds : null,
    );
  }
  return data as T;
}

/** Syncs tool inputs into the URL query string so results can be shared or reloaded. */
export function syncUrlQuery(params: Record<string, string | null | undefined>) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(params)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  window.history.replaceState(window.history.state, "", url);
}

/** Compact mono TTL formatter: 45s, 5m 00s, 2h 15m, 1d. */
export function formatCompactTtl(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return "—";
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s}s`;
  if (s < 3600) {
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    return `${mins}m ${String(rem).padStart(2, "0")}s`;
  }
  if (s < 86400) {
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
  }
  const days = Math.floor(s / 86400);
  const hrs = Math.floor((s % 86400) / 3600);
  return hrs > 0 ? `${days}d ${hrs}h` : `${days}d`;
}

/** Compact duration formatter for SOA intervals (e.g. 10,000s -> 2h 46m). */
export function formatInterval(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return "—";
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s}s`;
  if (s < 3600) {
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return rem ? `${m}m ${rem}s` : `${m}m`;
  }
  if (s < 86400) {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return m ? `${h}h ${m}m` : `${h}h`;
  }
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  return h ? `${d}d ${h}h` : `${d}d`;
}
