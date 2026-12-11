import assert from "node:assert/strict";
import test from "node:test";
import { DomainInputError } from "../../lib/domain/public-suffix.ts";
import { buildDomainReport } from "../../lib/domain/report.ts";
import { assessTransfer } from "../../lib/domain/transfer-readiness.ts";
import {
  buildRenewalIcs,
  cleanDomainInput,
  formatAgeHeadline,
  formatPhone,
  safeExternalUrl,
} from "../../lib/domain/ui-helpers.ts";

test("formatAgeHeadline uses exact UTC calendar anniversaries without fractional drift", () => {
  const now = new Date("2026-12-11T12:00:00Z");
  assert.deepEqual(formatAgeHeadline("2025-12-11T00:00:00Z", now), {
    headline: "1 yr",
    totalDays: 365,
  });
  assert.deepEqual(formatAgeHeadline("2024-12-11T00:00:00Z", now), {
    headline: "2 yrs",
    totalDays: 730,
  });
  assert.deepEqual(formatAgeHeadline("2026-11-11T00:00:00Z", now), {
    headline: "1 mo",
    totalDays: 30,
  });
  assert.deepEqual(formatAgeHeadline("2026-11-06T00:00:00Z", now), {
    headline: "1 mo 5 d",
    totalDays: 35,
  });
  assert.deepEqual(formatAgeHeadline("2026-12-10T00:00:00Z", now), {
    headline: "1 day",
    totalDays: 1,
  });
});

test("buildRenewalIcs clamps reminder to today, returns empty when expired, and escapes RFC 5545 text", () => {
  const now = new Date("2026-12-11T12:00:00Z");

  // Expired -> empty
  assert.equal(buildRenewalIcs("example.com", "2026-12-01T00:00:00Z", "Cloudflare, Inc.", now), "");

  // Expiring within 30 days -> clamped to today UTC (20261211), never in the past
  const soon = buildRenewalIcs("example.com", "2026-12-20T00:00:00Z", "Cloudflare, Inc.", now);
  assert.match(soon, /DTSTART;VALUE=DATE:20261211/);
  assert.match(soon, /Cloudflare\\, Inc\./);

  // Far future -> 30 days before expiry
  const future = buildRenewalIcs("example.com", "2027-07-12T00:00:00Z", "Hostinger, UAB", now);
  assert.match(future, /DTSTART;VALUE=DATE:20270612/);
});

test("safeExternalUrl rejects mailto, javascript, and URL credentials", () => {
  assert.deepEqual(safeExternalUrl("https://www.cloudflare.com/abuse"), {
    href: "https://www.cloudflare.com/abuse",
    label: "cloudflare.com",
  });
  assert.equal(safeExternalUrl("mailto:abuse@example.com"), null);
  assert.equal(safeExternalUrl("javascript:alert(1)"), null);
  assert.equal(safeExternalUrl("https://user:pass@example.com"), null);
  assert.equal(formatPhone("tel:+37064503378"), "+37064503378");
});

test("cleanDomainInput accepts domains/URLs and rejects IPs, credentials, and control chars", () => {
  assert.equal(cleanDomainInput("https://Example.COM:443/path?x=1"), "example.com");
  assert.equal(cleanDomainInput("stack127.com."), "stack127.com");
  assert.throws(() => cleanDomainInput("192.0.2.1"));
  assert.throws(() => cleanDomainInput("2001:4860:4860::8888"));
  assert.throws(() => cleanDomainInput("https://user:pass@example.com"));
  assert.throws(() => cleanDomainInput("bad\u0000name.com"));
});

test("assessTransfer never reports clear findings when domain is not registered or lookup failed", () => {
  const base = {
    query: {
      input: "missing.com",
      domain: "missing.com",
      unicode: "missing.com",
      tld: "com",
      tldType: "generic",
      suffix: "com",
      reduced: false,
      isIdn: false,
      guessedSuffix: false,
    },
    coverage: { source: "bootstrap", operator: "Verisign", url: null, host: null, unknownTld: false },
    checkedAt: "2026-12-11T00:00:00Z",
    durationMs: 10,
    registrationDate: null,
    reregistrationDate: null,
    registryExpiryDate: null,
    registrarExpiryDate: null,
    lastChangedDate: null,
    transferDate: null,
    lockedDate: null,
    registryDatabaseUpdated: null,
    events: [],
    statuses: [],
    nameservers: [],
    dnssecSigned: null,
    dsRecordCount: null,
    registrar: { name: null, ianaId: null, abuseEmail: null, abusePhone: null, url: null, rdapUrl: null },
    entities: [],
    redactions: [],
    redactionDeclared: false,
    registryFetch: null,
    registrarFetch: null,
    notes: [],
  };

  const notReg = assessTransfer({ ...base, status: "not_registered" });
  assert.equal(notReg.findings.length, 0);
  assert.match(notReg.summary, /not registered/i);

  const throttled = assessTransfer({ ...base, status: "rate_limited" });
  assert.equal(throttled.findings.length, 0);
  assert.match(throttled.summary, /cannot be checked/i);
});

test("buildDomainReport rejects invalid domain inputs with DomainInputError", async () => {
  await assert.rejects(() => buildDomainReport("not a valid domain"), DomainInputError);
});
