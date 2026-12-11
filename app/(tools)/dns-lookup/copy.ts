import type { PageCopy } from "@/lib/pages/copy";

export function dnsLookupCopy(): PageCopy {
  const year = new Date().getUTCFullYear();
  return {
    title: `DNS Lookup (${year}): Check A, AAAA, MX, TXT, NS & CAA Records`,
    h1: "Check any domain's <mark>DNS records</mark>",
    description:
      "Query A, AAAA, CNAME, MX, TXT, NS, SOA, CAA, SRV, DS, DNSKEY, and PTR records live across 7 public resolvers or direct from authoritative nameservers.",
    type: "WebApplication",
  };
}
