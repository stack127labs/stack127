"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CornerDownLeft, Search } from "@/components/icons";
import { type SearchEntry, searchEntries, searchIndex } from "@/lib/search";
import { cx } from "./styles";

const OPEN_EVENT = "stack127:open-search";

/** Opens site search from anywhere (a sidebar row, a top bar button). */
export function openSearch() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

/**
 * Site search. Mounted once, in the app shell. Opens with ⌘K / Ctrl+K, "/",
 * or openSearch(). Arrow keys move through the results, Enter opens one.
 * `extra` holds entries read from data on the server, like the ad network pages.
 */
export function SearchDialog({ extra = [] }: { extra?: readonly SearchEntry[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const index = useMemo(() => [...searchIndex, ...extra], [extra]);
  const results = useMemo(() => searchEntries(query, index), [query, index]);
  const listId = useId();

  useEffect(() => {
    function open() {
      setQuery("");
      setActive(0);
      dialog.current?.showModal();
      input.current?.focus();
    }
    function onKey(event: KeyboardEvent) {
      const typing =
        event.target instanceof HTMLElement &&
        event.target.closest("input, textarea, select, [contenteditable]");
      if (
        (event.key === "k" && (event.metaKey || event.ctrlKey)) ||
        (event.key === "/" && !typing)
      ) {
        event.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else open();
      }
    }
    window.addEventListener(OPEN_EVENT, open);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_EVENT, open);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  // Keep the highlighted result visible when the arrow keys move past the edge.
  useEffect(() => {
    document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, listId]);

  function go(href: string) {
    dialog.current?.close();
    router.push(href);
  }

  function onInputKey(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((index) => (index + step + results.length) % Math.max(results.length, 1));
    } else if (event.key === "Enter" && results[active]) {
      event.preventDefault();
      go(results[active].href);
    }
  }

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the backdrop tap mirrors Escape, which <dialog> handles itself
    <dialog
      aria-label="Search"
      className={cx(
        "m-auto mt-[12vh] w-[min(36rem,calc(100vw-2rem))] max-w-none overflow-hidden rounded-lg border border-line bg-surface p-0 text-fg shadow-float",
        "backdrop:bg-overlay",
      )}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      ref={dialog}
    >
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search aria-hidden className="size-4.5 shrink-0 text-faint" />
        <input
          aria-activedescendant={results[active] ? `${listId}-${active}` : undefined}
          aria-autocomplete="list"
          aria-controls={listId}
          aria-expanded="true"
          aria-label="Search stack127"
          className="h-13 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-faint"
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={onInputKey}
          placeholder="Search tools, directories, guides…"
          ref={input}
          role="combobox"
          type="text"
          value={query}
        />
        <kbd className="hidden rounded-sm border border-line px-1.5 font-mono text-[0.6875rem] text-faint sm:block">
          Esc
        </kbd>
      </div>
      <div className="max-h-[50vh] overflow-y-auto p-1.5" id={listId} role="listbox">
        {results.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-muted">No results for “{query}”</p>
        ) : (
          results.map((entry, index) => (
            // biome-ignore lint/a11y/useKeyWithClickEvents: keyboard is handled on the input (combobox pattern)
            <div
              aria-selected={index === active}
              className={cx(
                "flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-[0.9375rem]",
                index === active && "bg-surface-2",
              )}
              id={`${listId}-${index}`}
              key={entry.href}
              onClick={() => go(entry.href)}
              onMouseMove={() => setActive(index)}
              role="option"
              tabIndex={-1}
            >
              <span className="min-w-0 flex-1 truncate">{entry.title}</span>
              <span className="shrink-0 text-xs text-faint">{entry.kind}</span>
              <CornerDownLeft
                aria-hidden
                className={cx("size-3.5 shrink-0 text-faint", index !== active && "invisible")}
              />
            </div>
          ))
        )}
      </div>
    </dialog>
  );
}
