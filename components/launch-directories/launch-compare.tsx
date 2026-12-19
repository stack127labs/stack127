"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { AhrefsCredit } from "@/components/ad-networks/ahrefs-credit";
import { Bookmark, Plus, X } from "@/components/icons";
import { ActionButton } from "@/components/ui/action-button";
import { Button, ButtonRow } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/choices";
import { Dialog } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";
import { cx } from "@/components/ui/styles";
import { comparisonPicks, comparisonRows, MAX_COMPARE } from "@/lib/launch-directories/compare";
import { LAUNCH_COMPARE_PATH, LAUNCH_LIST_PATH } from "@/lib/launch-directories/groups";
import { useLaunchList } from "@/lib/launch-directories/launch-list-store";
import type { LaunchDirectoryRecord } from "@/lib/launch-directories/types";
import { ApplyLink, LaunchDrawer, SaveDirectory } from "./launch-table";

function QuerySync({ onChange }: { onChange: (value: string | null) => void }) {
  const search = useSearchParams();
  const value = search.get("d");
  useEffect(() => onChange(value), [value, onChange]);
  return null;
}

export function LaunchCompare({ directories }: { directories: LaunchDirectoryRecord[] }) {
  const toolbar = useRef<HTMLDivElement>(null);
  const [copyFallback, setCopyFallback] = useState("");
  const [query, setQuery] = useState<string | null>(null);
  const [differences, setDifferences] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const [selected, setSelected] = useState<LaunchDirectoryRecord | null>(null);
  const { saved } = useLaunchList();
  const catalog = useMemo(() => new Map(directories.map((row) => [row.slug, row])), [directories]);
  const picks = comparisonPicks(query, catalog);
  const full = picks.length === MAX_COMPARE;
  const savedRows = saved.flatMap((slug) => catalog.get(slug) ?? []);
  const options = directories
    .filter((row) => !picks.includes(row))
    .map((row) => ({ value: row.slug, label: row.name }));
  const suggestions = ["product-hunt", "fazier", "uneed", "betalist", "devhunt", "toolify"]
    .flatMap((slug) => catalog.get(slug) ?? [])
    .filter((row) => !picks.includes(row));
  const rows = comparisonRows(picks, differences);
  const slugs = picks.map((row) => row.slug).join(",");

  function update(next: LaunchDirectoryRecord[]) {
    const value = next.map((row) => row.slug).join(",");
    const url = new URL(window.location.href);
    if (value) url.searchParams.set("d", value);
    else url.searchParams.delete("d");
    window.history.replaceState(null, "", url);
    setQuery(value || null);
    setCopyFallback("");
    if (next.length < 2) setDifferences(false);
  }

  function add(slug: string | null) {
    const row = slug && catalog.get(slug);
    if (row && !full && !picks.includes(row)) update([...picks, row]);
  }

  function heading(row: LaunchDirectoryRecord) {
    return (
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="text-left text-sm font-semibold wrap-anywhere text-fg hover:underline hover:underline-offset-3"
          aria-haspopup="dialog"
          onClick={() => setSelected(row)}
        >
          {row.name}
        </button>
        <button
          type="button"
          aria-label={`Remove ${row.name} from comparison`}
          className="grid size-7 shrink-0 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg"
          onClick={() => update(picks.filter((item) => item !== row))}
        >
          <X aria-hidden className="size-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <Suspense fallback={null}>
        <QuerySync onChange={setQuery} />
      </Suspense>
      <div ref={toolbar} className="flex flex-wrap items-center gap-3">
        <Select
          searchable
          key={slugs}
          className="w-full sm:flex-1"
          options={options}
          hideLabel
          label="Search directories"
          placeholder={full ? "Remove a directory to choose another" : "Search directories..."}
          disabled={full}
          onChange={(slug) => {
            if (!slug) return;
            add(slug);
            requestAnimationFrame(() =>
              toolbar.current
                ?.querySelector<HTMLElement>("input:not(:disabled), button:not(:disabled)")
                ?.focus({ preventScroll: true }),
            );
          }}
        />
        <Button icon={<Bookmark aria-hidden />} onClick={() => setShowSaved(true)}>
          My Launch List
        </Button>
        <span aria-live="polite" className="tabular text-sm text-muted">
          {picks.length} of {MAX_COMPARE}
          {full && <span className="hidden max-[34rem]:inline"> · Swipe table</span>}
        </span>
      </div>
      {picks.length < 2 ? (
        <div className="flex flex-col items-start gap-4 border-t border-line pt-5">
          {picks[0] && heading(picks[0])}
          <p className="text-sm text-muted">
            {picks.length ? "Choose one more directory" : "Quick picks"}
          </p>
          <ButtonRow>
            {suggestions.map((row) => (
              <Button
                key={row.slug}
                size="sm"
                icon={<Plus aria-hidden />}
                onClick={() => add(row.slug)}
              >
                {row.name}
              </Button>
            ))}
          </ButtonRow>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table
              aria-label="Directory comparison"
              className={cx(
                "data-table table-fixed max-sm:text-[0.8125rem] max-sm:[&_:is(th,td)]:px-1.5 [&_th]:text-left [&_th]:whitespace-normal [&_tr>:first-child]:sticky [&_tr>:first-child]:left-0 [&_tr>:first-child]:z-10 [&_tbody_tr>:first-child]:bg-bg [&_tr>:first-child]:pl-0",
                // Keep two columns visible on phones, excluding the fixed 5rem row labels.
                full && "max-[34rem]:w-[calc(150%_-_2.5rem)]",
              )}
            >
              <thead>
                <tr>
                  <th scope="col" className="w-20 sm:w-36">
                    <span className="sr-only">Feature</span>
                  </th>
                  {picks.map((row) => (
                    <th scope="col" key={row.slug}>
                      {heading(row)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ label, values }) => (
                  <tr key={label}>
                    <th scope="row" className="text-[0.8125rem] text-muted">
                      {label}
                    </th>
                    {picks.map((row, i) => (
                      <td className="wrap-anywhere" key={row.slug}>
                        {values[i] ?? <span className="text-faint">Unknown</span>}
                      </td>
                    ))}
                  </tr>
                ))}
                {!rows.length && (
                  <tr>
                    <td colSpan={picks.length + 1}>No differences in the available details.</td>
                  </tr>
                )}
                <tr>
                  <th scope="row">
                    <span className="sr-only">Actions</span>
                  </th>
                  {picks.map((row) => (
                    <td key={row.slug}>
                      <div className="flex flex-wrap items-center gap-3 max-sm:flex-col max-sm:items-start">
                        <ApplyLink row={row} />
                        <SaveDirectory row={row} />
                      </div>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Checkbox
              label="Differences only"
              checked={differences}
              onChange={(event) => setDifferences(event.target.checked)}
            />
            <ButtonRow>
              <ActionButton
                key={slugs}
                kind="copy"
                label="Copy link"
                onCopyError={setCopyFallback}
                text={() => `${window.location.origin}${LAUNCH_COMPARE_PATH}?d=${slugs}`}
              />
              <Button variant="ghost" size="sm" onClick={() => update([])}>
                Clear
              </Button>
            </ButtonRow>
          </div>
          {copyFallback && (
            <input
              aria-label="Comparison link"
              readOnly
              value={copyFallback}
              onFocus={(event) => event.target.select()}
              className="w-full rounded-md border border-line bg-surface p-2 text-sm"
            />
          )}
          <AhrefsCredit />
        </>
      )}
      <Dialog
        title="My Launch List"
        open={showSaved}
        onOpenChange={setShowSaved}
        footer={<Button onClick={() => setShowSaved(false)}>Done</Button>}
      >
        {savedRows.length ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-muted">
              Select up to three directories to compare. Your saved list stays unchanged.
            </p>
            {savedRows.map((row) => (
              <Checkbox
                key={row.slug}
                label={row.name}
                checked={picks.includes(row)}
                disabled={full && !picks.includes(row)}
                onChange={(event) =>
                  event.target.checked
                    ? add(row.slug)
                    : update(picks.filter((item) => item !== row))
                }
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-start gap-4">
            <p className="text-sm text-muted">You haven’t saved any directories yet.</p>
            <Button href={LAUNCH_LIST_PATH}>Build my launch list</Button>
          </div>
        )}
      </Dialog>
      <LaunchDrawer selected={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
