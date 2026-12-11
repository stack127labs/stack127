// What site search can find: the sections in the navigation and the moved stack127 pages. Pages
// built from data (one per ad network) are read on the server when the site is built and passed
// to the search dialog as props, so search never fetches anything (see app/layout.tsx).

import { allNav } from "./navigation";

export type SearchEntry = {
  title: string;
  href: string;
  /** The section it belongs to, shown on the right ("Tool", "Directory"). */
  kind: string;
  /** Extra words that should find it. */
  keywords?: string;
};

/** The entries that need no data. */
export const searchIndex: SearchEntry[] = [
  ...allNav
    .filter((item) => item.href !== "/ad-networks" && item.href !== "/dns-lookup")
    .map((item) => ({ title: item.label, href: item.href, kind: "Section" })),
  {
    title: "Ad networks",
    href: "/ad-networks",
    kind: "Directory",
    keywords: "adsense mediavine raptive ezoic ads.txt publishers",
  },
  {
    title: "DNS lookup",
    href: "/dns-lookup",
    kind: "Tool",
    keywords: "dns dig records a aaaa mx txt ns cname soa caa ptr spf cloudflare google quad9",
  },
  {
    title: "DNS Trace Explorer",
    href: "/dns-trace",
    kind: "Tool",
    keywords: "dns trace dig +trace root tld delegation hops glue",
  },
  {
    title: "DNS Change Checker",
    href: "/dns-change-checker",
    kind: "Tool",
    keywords: "dns propagation change ttl cache resolvers cloudflare google opendns",
  },
  {
    title: "DNSSEC Chain Checker",
    href: "/dnssec-checker",
    kind: "Tool",
    keywords: "dnssec ds dnskey rrsig signature validation trust chain bogus",
  },
  {
    title: "Nameserver Delegation Checker",
    href: "/nameserver-checker",
    kind: "Tool",
    keywords: "nameserver ns delegation parent child glue lame udp tcp ipv6",
  },
  {
    title: "SOA Consistency Checker",
    href: "/soa-checker",
    kind: "Tool",
    keywords: "soa serial start of authority refresh retry expire negative ttl sync",
  },
  {
    title: "CAA Policy Checker",
    href: "/caa-checker",
    kind: "Tool",
    keywords: "caa ssl tls certificate authority letsencrypt digicert issuewild iodef generator",
  },
];

/** Entries whose title or keywords contain every word typed, best matches first. */
export function searchEntries(
  query: string,
  index: readonly SearchEntry[] = searchIndex,
  limit = 8,
) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return index.slice(0, limit);
  return index
    .map((entry) => {
      const title = entry.title.toLowerCase();
      const text = `${title} ${entry.keywords ?? ""} ${entry.kind}`.toLowerCase();
      if (!words.every((word) => text.includes(word))) return null;
      const score = title.startsWith(words[0]) ? 0 : title.includes(words[0]) ? 1 : 2;
      return { entry, score };
    })
    .filter((match) => match !== null)
    .sort((a, b) => a.score - b.score || a.entry.title.localeCompare(b.entry.title))
    .slice(0, limit)
    .map((match) => match.entry);
}
