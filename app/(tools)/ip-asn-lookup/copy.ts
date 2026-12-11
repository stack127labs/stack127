import type { PageCopy } from "@/lib/pages/copy";

export function ipAsnLookupCopy(): PageCopy {
  return {
    title: "IP & ASN Lookup — Live RIR RDAP & BGP Routing",
    description:
      "Look up IPv4, IPv6, and ASN ownership from live RIR RDAP records and Team Cymru BGP routing tables, including announced prefixes and abuse contacts.",
    h1: "Look up <mark>IP & ASN</mark> ownership",
    type: "WebApplication",
  };
}
