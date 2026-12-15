"use client";

import { useSearchParams } from "next/navigation";
import {
  type MouseEvent,
  Suspense,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { AhrefsCredit } from "@/components/ad-networks/ahrefs-credit";
import { DrValue } from "@/components/ad-networks/sites-table";
import { Check, Plus, X } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ChoiceGroup, Switch } from "@/components/ui/choices";
import { type Column, DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterBar } from "@/components/ui/filter-bar";
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import {
  buildLaunchFilterQuery,
  countActiveLaunchFilters,
  DEFAULT_LAUNCH_FILTER_STATE,
  filterAndSortLaunchDirectories,
  formatLaunchCost,
  formatLaunchLink,
  formatLaunchTraffic,
  LAUNCH_DR_STEPS,
  LAUNCH_PAGE_SIZE,
  launchTrafficSteps,
  parseLaunchFilterParams,
} from "@/lib/launch-directories/format";
import { useLaunchList } from "@/lib/launch-directories/launch-list-store";
import type {
  LaunchCostFilter,
  LaunchDirectoryFilterState,
  LaunchDirectoryRecord,
  LaunchDirectorySort,
  LaunchLinkType,
  LaunchTrafficBucket,
  LaunchTrafficFilter,
} from "@/lib/launch-directories/types";

const numberFormat = new Intl.NumberFormat("en-US");

const SORT_OPTIONS: { value: LaunchDirectorySort; label: string }[] = [
  { value: "dr", label: "Highest DR" },
  { value: "traffic", label: "Most traffic" },
  { value: "cost", label: "Lowest cost" },
  { value: "name", label: "Name A to Z" },
];

const COST_CHOICES: { value: LaunchCostFilter; label: string }[] = [
  { value: "", label: "Any" },
  { value: "has-free", label: "Has free option" },
  { value: "free-only", label: "Free only" },
  { value: "paid-only", label: "Paid only" },
];

const LINK_CHOICES: { value: LaunchLinkType | ""; label: string }[] = [
  { value: "", label: "Any" },
  { value: "dofollow", label: "Dofollow" },
  { value: "nofollow", label: "Nofollow" },
  { value: "ugc", label: "UGC" },
  { value: "varies", label: "Varies" },
];

const DR_CHOICES = [
  { value: "", label: "Any" },
  ...LAUNCH_DR_STEPS.map((step) => ({ value: step, label: `${step}+` })),
];

const TRAFFIC_CHOICES: { value: LaunchTrafficFilter; label: string }[] = [
  { value: "", label: "Any" },
  { value: "top_100k", label: "Top 100K" },
  { value: "top_1m", label: "Top 1M" },
];

const COST_LABELS = new Map(COST_CHOICES.map((c) => [c.value, c.label]));
const LINK_LABELS = new Map(LINK_CHOICES.map((c) => [c.value, c.label]));
const TRAFFIC_LABELS = new Map(TRAFFIC_CHOICES.map((c) => [c.value, c.label]));

function sameDrawerFilters(a: LaunchDirectoryFilterState, b: LaunchDirectoryFilterState): boolean {
  return (
    a.cost === b.cost &&
    a.link === b.link &&
    a.minDr === b.minDr &&
    a.traffic === b.traffic &&
    a.verifiedOnly === b.verifiedOnly &&
    a.indexedOnly === b.indexedOnly
  );
}

/** Five rising bars + traffic label, matching the ad networks SitesTable meter. */
function LaunchTrafficMeter({ bucket }: { bucket: LaunchTrafficBucket | null }) {
  const step = launchTrafficSteps(bucket);
  const label = formatLaunchTraffic(bucket);
  if (!step || !label) return <span className="whitespace-nowrap text-faint">Not listed</span>;
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span
        aria-hidden
        className="inline-block h-3.5 w-6"
        style={{
          background: `linear-gradient(to right, var(--accent-text) ${step * 20}%, var(--surface-2) 0)`,
          clipPath: "polygon(0 70%, 100% 0, 100% 100%, 0 100%)",
          maskImage:
            "repeating-linear-gradient(to right, var(--text) 0 3.8px, transparent 0 4.8px)",
        }}
      />
      {label}
    </span>
  );
}

type ActiveChip = {
  id: string;
  label: string;
  onRemove: () => void;
};

function LaunchQuerySync({
  onExternalSearchChange,
}: {
  onExternalSearchChange: (search: string) => void;
}) {
  const searchParams = useSearchParams();
  const serialized = searchParams.toString();

  useEffect(() => {
    onExternalSearchChange(serialized);
  }, [onExternalSearchChange, serialized]);

  return null;
}

/**
 * Search, FilterBar drawer (same pattern as /self-host-apps), and a clean
 * DataTable (same simplicity as ad networks SitesTable) with one "+ Add" action
 * per row that saves directories to My Launch List.
 */
export function LaunchDirectoryBrowser({
  directories,
  route,
  label = "Launch directories",
  placeholder = "Search directories...",
}: {
  directories: readonly LaunchDirectoryRecord[];
  route: string;
  label?: string;
  placeholder?: string;
}) {
  const [state, setState] = useState<LaunchDirectoryFilterState>(DEFAULT_LAUNCH_FILTER_STATE);
  const [draft, setDraft] = useState<LaunchDirectoryFilterState>(DEFAULT_LAUNCH_FILTER_STATE);
  const searchInputId = useId();
  const topRef = useRef<HTMLDivElement>(null);
  const lastSyncedQueryRef = useRef<string>("");

  const { saved, toggleSaved } = useLaunchList();
  const savedSet = useMemo(() => new Set(saved), [saved]);

  const handleExternalSearchChange = useCallback((serialized: string) => {
    if (serialized === lastSyncedQueryRef.current) return;
    lastSyncedQueryRef.current = serialized;
    setState(parseLaunchFilterParams(new URLSearchParams(serialized)));
  }, []);

  const applyState = useCallback(
    (next: LaunchDirectoryFilterState, options: { push?: boolean; scrollTop?: boolean } = {}) => {
      const query = buildLaunchFilterQuery(next);
      lastSyncedQueryRef.current = query;
      const href = query ? `${route}?${query}` : route;
      if (options.push) window.history.pushState(null, "", href);
      else window.history.replaceState(null, "", href);
      setState(next);
      if (options.scrollTop) {
        topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [route],
  );

  const update = useCallback(
    (patch: Partial<LaunchDirectoryFilterState>) => {
      applyState({ ...state, ...patch, page: 1 });
    },
    [applyState, state],
  );

  const filtered = useMemo(
    () => filterAndSortLaunchDirectories(directories, state),
    [directories, state],
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / LAUNCH_PAGE_SIZE));
  const currentPage = Math.min(state.page, totalPages);
  const startIndex = (currentPage - 1) * LAUNCH_PAGE_SIZE;
  const pageRows = useMemo(
    () => filtered.slice(startIndex, startIndex + LAUNCH_PAGE_SIZE),
    [filtered, startIndex],
  );

  const activeFilters = countActiveLaunchFilters(state);
  const draftClearDisabled = sameDrawerFilters(draft, DEFAULT_LAUNCH_FILTER_STATE);

  const handleDrawerOpenChange = useCallback(
    (open: boolean) => {
      if (open) setDraft(state);
    },
    [state],
  );

  const clearDraft = useCallback(() => {
    setDraft({
      ...DEFAULT_LAUNCH_FILTER_STATE,
      q: state.q,
      sort: state.sort,
      page: 1,
    });
  }, [state.q, state.sort]);

  const applyDraft = useCallback(() => {
    if (sameDrawerFilters(draft, state)) return;
    applyState({ ...draft, q: state.q, sort: state.sort, page: 1 });
  }, [applyState, draft, state]);

  const clearFiltersOnly = useCallback(() => {
    applyState({ ...DEFAULT_LAUNCH_FILTER_STATE, q: state.q, sort: state.sort, page: 1 });
  }, [applyState, state.q, state.sort]);

  const resetAll = useCallback(() => {
    applyState(DEFAULT_LAUNCH_FILTER_STATE);
    document.getElementById(searchInputId)?.focus();
  }, [applyState, searchInputId]);

  const activeChips = useMemo<ActiveChip[]>(() => {
    const chips: ActiveChip[] = [];
    if (state.cost) {
      chips.push({
        id: "cost",
        label: COST_LABELS.get(state.cost) ?? state.cost,
        onRemove: () => update({ cost: "" }),
      });
    }
    if (state.link) {
      chips.push({
        id: "link",
        label: `Link: ${LINK_LABELS.get(state.link) ?? state.link}`,
        onRemove: () => update({ link: "" }),
      });
    }
    if (state.minDr) {
      chips.push({
        id: "dr",
        label: `DR ${state.minDr}+`,
        onRemove: () => update({ minDr: "" }),
      });
    }
    if (state.traffic) {
      chips.push({
        id: "traffic",
        label: `Traffic: ${TRAFFIC_LABELS.get(state.traffic) ?? state.traffic}`,
        onRemove: () => update({ traffic: "" }),
      });
    }
    if (state.verifiedOnly) {
      chips.push({
        id: "verified",
        label: "Working submit page",
        onRemove: () => update({ verifiedOnly: false }),
      });
    }
    if (state.indexedOnly) {
      chips.push({
        id: "indexed",
        label: "Google indexed",
        onRemove: () => update({ indexedOnly: false }),
      });
    }
    return chips;
  }, [state, update]);

  const columns = useMemo<Column<LaunchDirectoryRecord>[]>(
    () => [
      {
        key: "name",
        label: "Name",
        render: (row) => (
          <a
            className="font-medium text-fg hover:underline hover:underline-offset-3"
            href={row.websiteUrl}
            rel="noopener noreferrer"
            target="_blank"
          >
            {row.name}
          </a>
        ),
      },
      {
        key: "cost",
        label: "Cost",
        render: (row) => {
          const text = formatLaunchCost(row);
          return text ? (
            <span className="whitespace-nowrap">{text}</span>
          ) : (
            <span className="whitespace-nowrap text-faint">Not stated</span>
          );
        },
      },
      {
        key: "link",
        label: "Link",
        hideBelow: "sm",
        render: (row) => {
          const text = formatLaunchLink(row);
          return text ? (
            <span className="whitespace-nowrap">{text}</span>
          ) : (
            <span className="whitespace-nowrap text-faint">Unknown</span>
          );
        },
      },
      {
        key: "domainRating",
        label: "DR",
        type: "number",
        render: (row) => <DrValue rating={row.domainRating} />,
      },
      {
        key: "traffic",
        label: "Traffic",
        hideBelow: "md",
        render: (row) => <LaunchTrafficMeter bucket={row.trafficBucket} />,
      },
      {
        key: "list",
        label: "List",
        type: "number",
        render: (row) => {
          const added = savedSet.has(row.slug);
          return (
            <Button
              aria-label={
                added
                  ? `Remove ${row.name} from My Launch List`
                  : `Add ${row.name} to My Launch List`
              }
              aria-pressed={added}
              className={cx(
                "h-7 px-2.5 text-xs",
                added && "border-line bg-surface-2 text-fg [&_svg]:text-accent-text",
              )}
              icon={
                added ? (
                  <Check aria-hidden className="size-3.5" />
                ) : (
                  <Plus aria-hidden className="size-3.5" />
                )
              }
              onClick={() => toggleSaved(row.slug)}
              size="sm"
              variant="secondary"
            >
              {added ? "Added" : "Add"}
            </Button>
          );
        },
      },
    ],
    [savedSet, toggleSaved],
  );

  const pageHref = (page: number) => {
    const query = buildLaunchFilterQuery(state, page);
    return query ? `${route}?${query}` : route;
  };

  const onPagerClick = (event: MouseEvent<HTMLDivElement>) => {
    const link = (event.target as Element).closest("a[href]");
    if (
      !(link instanceof HTMLAnchorElement) ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    const page = Number(new URL(link.href).searchParams.get("page") ?? "1");
    applyState(
      { ...state, page: Number.isInteger(page) && page > 0 ? page : 1 },
      { push: true, scrollTop: true },
    );
  };

  const first = filtered.length ? startIndex + 1 : 0;
  const last = Math.min(filtered.length, startIndex + LAUNCH_PAGE_SIZE);
  const isFiltered = activeFilters > 0 || state.q.trim().length > 0;
  const countText = filtered.length
    ? isFiltered
      ? `${numberFormat.format(first)} to ${numberFormat.format(last)} of ${numberFormat.format(filtered.length)} matching directories (${numberFormat.format(directories.length)} total)`
      : `${numberFormat.format(first)} to ${numberFormat.format(last)} of ${numberFormat.format(filtered.length)} directories`
    : "No matching directories";

  return (
    <div className="flex flex-col gap-4 scroll-mt-20" ref={topRef}>
      <Suspense fallback={null}>
        <LaunchQuerySync onExternalSearchChange={handleExternalSearchChange} />
      </Suspense>
      <FilterBar
        activeFilters={activeFilters}
        clearDisabled={draftClearDisabled}
        count={countText}
        filters={
          <>
            <ChoiceGroup
              choices={COST_CHOICES}
              label="Cost"
              look="chips"
              onChange={(value) =>
                setDraft((prev) => ({ ...prev, cost: (value as LaunchCostFilter) ?? "" }))
              }
              value={draft.cost}
            />

            <ChoiceGroup
              choices={LINK_CHOICES}
              label="Link type"
              look="chips"
              onChange={(value) =>
                setDraft((prev) => ({ ...prev, link: (value as LaunchLinkType | "") ?? "" }))
              }
              value={draft.link}
            />

            <ChoiceGroup
              choices={DR_CHOICES}
              hint={<AhrefsCredit as="span" />}
              label="Domain Rating"
              look="chips"
              onChange={(value) => setDraft((prev) => ({ ...prev, minDr: String(value ?? "") }))}
              value={draft.minDr}
            />

            <ChoiceGroup
              choices={TRAFFIC_CHOICES}
              label="Traffic"
              look="chips"
              onChange={(value) =>
                setDraft((prev) => ({ ...prev, traffic: (value as LaunchTrafficFilter) ?? "" }))
              }
              value={draft.traffic}
            />

            <div className="flex flex-col gap-3 border-t border-line pt-4">
              <Switch
                checked={draft.verifiedOnly}
                label="Working submit page only"
                onChange={(event) =>
                  setDraft((prev) => ({ ...prev, verifiedOnly: event.target.checked }))
                }
              />
              <Switch
                checked={draft.indexedOnly}
                label="Google indexed listings only"
                onChange={(event) =>
                  setDraft((prev) => ({ ...prev, indexedOnly: event.target.checked }))
                }
              />
            </div>
          </>
        }
        onApplyFilters={applyDraft}
        onClearFilters={clearDraft}
        onFiltersOpenChange={handleDrawerOpenChange}
        search={
          <TextField
            autoComplete="off"
            hideLabel
            id={searchInputId}
            label={`Search ${label}`}
            maxLength={100}
            onChange={(event) => update({ q: event.target.value.slice(0, 100) })}
            placeholder={placeholder}
            spellCheck={false}
            type="search"
            value={state.q}
          />
        }
        sort={
          <Select
            hideLabel
            label="Sort by"
            onChange={(value) => update({ sort: (value as LaunchDirectorySort | null) ?? "dr" })}
            options={SORT_OPTIONS}
            value={state.sort}
          />
        }
      />

      {activeChips.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <button
              className="inline-flex h-7 items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 text-xs text-fg transition-colors hover:border-line-strong hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
              key={chip.id}
              onClick={chip.onRemove}
              type="button"
            >
              <span>{chip.label}</span>
              <X aria-hidden className="size-3.5 text-muted" />
            </button>
          ))}
          <Button onClick={clearFiltersOnly} size="sm" variant="ghost">
            Clear all
          </Button>
        </div>
      ) : null}

      {pageRows.length > 0 ? (
        <>
          <DataTable columns={columns} label={label} rowKey="slug" rows={pageRows} />
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <AhrefsCredit />
            <div className="max-sm:w-full" onClickCapture={onPagerClick}>
              <Pagination href={pageHref} page={currentPage} totalPages={totalPages} />
            </div>
          </div>
        </>
      ) : (
        <EmptyState
          action={<Button onClick={resetAll}>Show all directories</Button>}
          description="Try clearing a filter or searching a shorter name."
          title="No directories match"
        />
      )}
    </div>
  );
}
