"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type KeyboardEvent, type ReactNode, useId, useMemo, useState } from "react";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import type { SearchEntry } from "./search-index";

const limit = 8;

/**
 * How well `text` matches `query`, lower is better: exact, start, start of a
 * word, anywhere, then the letters in order ("brlst" finds BarList).
 */
function rank(text: string, query: string): number | null {
  if (text === query) return 0;
  if (text.startsWith(query)) return 1;
  if (text.includes(` ${query}`)) return 2;
  if (text.includes(query)) return 3;
  const compact = text.replaceAll(" ", "");
  let at = 0;
  for (const letter of query.replaceAll(" ", "")) {
    at = compact.indexOf(letter, at) + 1;
    if (at === 0) return null;
  }
  return 4;
}

type Match = SearchEntry & { score: number; byTitle: boolean };

function search(entries: SearchEntry[], input: string): Match[] {
  const query = input.trim().toLowerCase().replace(/\s+/g, " ");
  if (!query) return [];
  const best = new Map<string, Match>();
  for (const entry of entries) {
    const byName = rank(entry.name.toLowerCase().replaceAll(" ", ""), query.replaceAll(" ", ""));
    const byTitle = entry.title ? rank(entry.title.toLowerCase(), query) : null;
    if (byName === null && byTitle === null) continue;
    // A name match beats a title match of the same kind.
    const nameScore = byName === null ? Number.POSITIVE_INFINITY : byName * 2;
    const titleScore = byTitle === null ? Number.POSITIVE_INFINITY : byTitle * 2 + 1;
    const match = {
      ...entry,
      score: Math.min(nameScore, titleScore),
      byTitle: titleScore < nameScore,
    };
    // One result per component and section: the example that matches best.
    const key = `${entry.section}/${entry.name}`;
    const seen = best.get(key);
    if (!seen || match.score < seen.score) best.set(key, match);
  }
  // Map keeps the menu's order, and sort is stable, so ties stay in that order.
  return [...best.values()].sort((a, b) => a.score - b.score).slice(0, limit);
}

/**
 * The search field at the top of the components menu. While it has text, the
 * matching components replace the menu; Enter opens the highlighted one.
 */
export function ComponentSearch({
  entries,
  children,
}: {
  entries: SearchEntry[];
  /** The section menu, shown while the field is empty. */
  children: ReactNode;
}) {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const matches = useMemo(() => search(entries, query), [entries, query]);
  const searching = query.trim() !== "";

  function open(match: Match) {
    setQuery("");
    setActive(0);
    router.push(match.href);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      setQuery("");
      setActive(0);
    } else if (!matches.length) {
      return;
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => (index + 1) % matches.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (index - 1 + matches.length) % matches.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      open(matches[Math.min(active, matches.length - 1)]);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <TextField
        aria-controls={listId}
        autoComplete="off"
        hideLabel
        label="Search components"
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
        placeholder="Search components"
        spellCheck={false}
        type="search"
        value={query}
      />
      {searching ? (
        matches.length ? (
          <ul className="flex flex-col gap-0.5" id={listId}>
            {matches.map((match, index) => (
              <li key={`${match.section}/${match.name}`}>
                <Link
                  aria-current={index === active ? "true" : undefined}
                  className={cx(
                    "flex min-h-8 flex-col justify-center rounded-md px-2.5 py-1.5 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-fg",
                    "focus-visible:outline-2 focus-visible:outline-accent-text",
                    index === active && "bg-surface-2 text-fg",
                  )}
                  href={match.href}
                  onClick={() => {
                    setQuery("");
                    setActive(0);
                  }}
                  onMouseEnter={() => setActive(index)}
                >
                  <span className="truncate">{match.name}</span>
                  <span className="truncate text-xs text-faint">
                    {match.section}
                    {match.byTitle ? ` · ${match.title}` : null}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-2.5 text-sm text-faint" id={listId}>
            No component matches
          </p>
        )
      ) : (
        children
      )}
    </div>
  );
}
