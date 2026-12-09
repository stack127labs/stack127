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
    .filter((item) => item.href !== "/ad-networks")
    .map((item) => ({ title: item.label, href: item.href, kind: "Section" })),
  {
    title: "Ad networks",
    href: "/ad-networks",
    kind: "Directory",
    keywords: "adsense mediavine raptive ezoic ads.txt publishers",
  },
  {
    title: "Ad network checker",
    href: "/ad-network-checker",
    kind: "Tool",
    keywords: "which ad network does a site use ads.txt managerdomain lookup",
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
