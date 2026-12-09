// What site search can find. For now: the sections in the navigation and the
// layout previews. Moved stack127 pages add their entries here (or this
// becomes a generated index, like stack127's app/search-index.json).

import { allNav } from "./navigation";

export type SearchEntry = {
  title: string;
  href: string;
  /** The section it belongs to, shown on the right ("Tool", "Directory"). */
  kind: string;
  /** Extra words that should find it. */
  keywords?: string;
};

export const searchIndex: SearchEntry[] = [
  ...allNav.map((item) => ({ title: item.label, href: item.href, kind: "Section" })),
  { title: "Sample tool", href: "/sample-tool", kind: "Tool", keywords: "preview layout" },
  {
    title: "Ad networks",
    href: "/ad-networks",
    kind: "Directory",
    keywords: "adsense mediavine raptive ezoic ads.txt publishers",
  },
];

/** Entries whose title or keywords contain every word typed, best matches first. */
export function searchEntries(query: string, limit = 8) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return searchIndex.slice(0, limit);
  return searchIndex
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
