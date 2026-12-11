import type { PageCopy } from "@/lib/pages/copy";

export function domainLookupCopy(): PageCopy {
  return {
    title: "Domain Registration Lookup (Live RDAP & WHOIS Record Viewer)",
    description:
      "Inspect live RDAP and WHOIS records for any domain: sponsoring registrar, key dates, decoded EPP status codes, nameservers, contacts, and raw payload.",
    h1: "Domain <mark>registration</mark> lookup",
    type: "WebApplication",
  };
}
