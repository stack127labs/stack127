"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { X } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ChoiceGroup, Switch } from "@/components/ui/choices";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterBar } from "@/components/ui/filter-bar";
import { Pagination } from "@/components/ui/pagination";
import { MultiSelect, Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { TextField } from "@/components/ui/text-field";
import {
  buildSelfHostSearchQuery,
  countActiveFilters,
  defaultSelfHostAppsSearchParams,
  formatCategoryInSentence,
  INSTALL_METHOD_CATALOG,
  parseBrowserSearchParams,
  resolveSelfHostFilterTarget,
} from "@/lib/self-host-apps/search";
import type {
  SelfHostAppsSearchParams,
  SelfHostAppsSearchResponse,
  SelfHostAppsSort,
  SelfHostMaintenanceStatus,
  SelfHostRamTier,
  SelfHostSignal,
  SelfHostSourceModel,
  SelfHostStorageTier,
} from "@/lib/self-host-apps/types";
import { softwareLicenses } from "@/lib/software-licenses/data";
import { SelfHostAppCard } from "./app-card";

const numberFormat = new Intl.NumberFormat("en-US");

const SORT_OPTIONS: { value: SelfHostAppsSort; label: string }[] = [
  { value: "recommended", label: "Recommended" },
  { value: "stars", label: "Most stars" },
  { value: "updated", label: "Recently updated" },
  { value: "lowest-ram", label: "Lowest RAM" },
  { value: "name", label: "Name A to Z" },
];

const RAM_CHOICES: { value: SelfHostRamTier | ""; label: string }[] = [
  { value: "", label: "Any" },
  { value: "under-512mb", label: "<512 MB" },
  { value: "under-1gb", label: "<1 GB" },
  { value: "1-2gb", label: "Up to 2 GB" },
  { value: "2-4gb", label: "Up to 4 GB" },
  { value: "4gb+", label: "4 GB+" },
];

const STORAGE_CHOICES: { value: SelfHostStorageTier | ""; label: string }[] = [
  { value: "", label: "Any" },
  { value: "tiny", label: "Tiny" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

const MAINTENANCE_CHOICES: { value: SelfHostMaintenanceStatus; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "slow", label: "Slow" },
  { value: "stale", label: "Stale" },
  { value: "archived", label: "Archived" },
];

const SOURCE_CHOICES: { value: SelfHostSourceModel; label: string }[] = [
  { value: "open_source", label: "Open source" },
  { value: "source_available", label: "Source-available" },
  { value: "closed_source", label: "Closed source" },
];

const INSTALL_LABELS = new Map(INSTALL_METHOD_CATALOG.map(([value, label]) => [value, label]));
const RAM_LABELS = new Map(RAM_CHOICES.map((c) => [c.value, c.label]));
const STORAGE_LABELS = new Map(STORAGE_CHOICES.map((c) => [c.value, c.label]));
const MAINTENANCE_LABELS = new Map(MAINTENANCE_CHOICES.map((c) => [c.value, c.label]));
const SOURCE_LABELS = new Map(SOURCE_CHOICES.map((c) => [c.value, c.label]));

const POPULAR_INSTALL_KEYS = new Set([
  "docker",
  "compose",
  "unraid",
  "truenas_scale",
  "umbrel",
  "yunohost",
  "casaos",
  "kubernetes",
  "helm",
  "native",
]);

type ActiveChip = {
  id: string;
  label: string;
  onRemove: () => void;
};

function sameList(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  const sortedA = [...a].sort();
  const sortedB = [...b].sort();
  return sortedA.every((item, idx) => item === sortedB[idx]);
}

function sameDrawerFilters(a: SelfHostAppsSearchParams, b: SelfHostAppsSearchParams): boolean {
  return (
    sameList(a.category, b.category) &&
    sameList(a.license, b.license) &&
    sameList(a.source, b.source) &&
    sameList(a.docker, b.docker) &&
    sameList(a.install, b.install) &&
    a.ram === b.ram &&
    a.storage === b.storage &&
    sameList(a.maintenance, b.maintenance) &&
    a.hideArchived === b.hideArchived &&
    sameList(a.signal, b.signal)
  );
}

export function SelfHostDirectoryBrowser({
  initial,
  route,
  lockedCategory,
  categoryName,
  publishedCategories,
}: {
  initial: SelfHostAppsSearchResponse;
  route: string;
  lockedCategory?: string;
  categoryName?: string;
  publishedCategories?: readonly string[];
}) {
  const router = useRouter();
  const defaultParams = useMemo(
    () => defaultSelfHostAppsSearchParams(lockedCategory),
    [lockedCategory],
  );
  const [params, setParams] = useState<SelfHostAppsSearchParams>(defaultParams);
  const [draftParams, setDraftParams] = useState<SelfHostAppsSearchParams>(defaultParams);
  const [data, setData] = useState<SelfHostAppsSearchResponse>(initial);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const searchInputId = useId();
  const resultsTopRef = useRef<HTMLDivElement>(null);
  const requestSeq = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const defaultApiQuery = useMemo(
    () => buildSelfHostSearchQuery(defaultParams, { lockedCategory, includeLockedCategory: true }),
    [defaultParams, lockedCategory],
  );

  const runSearch = useCallback(
    async (next: SelfHostAppsSearchParams) => {
      const apiQuery = buildSelfHostSearchQuery(next, {
        lockedCategory,
        includeLockedCategory: true,
      });

      if (apiQuery === defaultApiQuery) {
        abortRef.current?.abort();
        requestSeq.current += 1;
        setLoading(false);
        setErrorMessage(null);
        setData(initial);
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const seq = ++requestSeq.current;
      setLoading(true);
      setErrorMessage(null);

      try {
        const res = await fetch(`/api/self-host-apps/search?${apiQuery}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(body?.error || "Could not load apps right now.");
        }
        const payload = (await res.json()) as SelfHostAppsSearchResponse;
        if (seq !== requestSeq.current) return;
        setData(payload);
      } catch (err) {
        if (controller.signal.aborted || seq !== requestSeq.current) return;
        setErrorMessage(err instanceof Error ? err.message : "Could not load apps right now.");
      } finally {
        if (seq === requestSeq.current) setLoading(false);
      }
    },
    [defaultApiQuery, initial, lockedCategory],
  );

  const syncUrl = useCallback(
    (next: SelfHostAppsSearchParams, historyMode: "replace" | "push") => {
      const query = buildSelfHostSearchQuery(next, {
        lockedCategory,
        includeLockedCategory: false,
      });
      const url = query ? `${route}?${query}` : route;
      if (historyMode === "push") {
        window.history.pushState(null, "", url);
      } else {
        window.history.replaceState(null, "", url);
      }
    },
    [lockedCategory, route],
  );

  const applyParams = useCallback(
    (
      next: SelfHostAppsSearchParams,
      options: { debounce?: boolean; history?: "replace" | "push"; scrollTop?: boolean } = {},
    ) => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
      setParams(next);
      syncUrl(next, options.history ?? "replace");
      if (options.scrollTop) {
        resultsTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      if (options.debounce) {
        debounceRef.current = setTimeout(() => {
          void runSearch(next);
        }, 220);
      } else {
        void runSearch(next);
      }
    },
    [runSearch, syncUrl],
  );

  const allowedCategories = useMemo(
    () => new Set(initial.facets.categories.map((cat) => cat.value)),
    [initial.facets.categories],
  );
  const publishedCategorySet = useMemo(
    () => (publishedCategories ? new Set(publishedCategories) : null),
    [publishedCategories],
  );

  // Hydrate URL query parameters on mount (e.g. /self-host-apps?license=agpl-3-0) and on Back/Forward.
  useEffect(() => {
    const syncFromWindow = () => {
      if (window.location.pathname !== route) return;
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
      const parsed = parseBrowserSearchParams(
        new URLSearchParams(window.location.search),
        lockedCategory,
        allowedCategories,
      );
      if (!lockedCategory) {
        const target = resolveSelfHostFilterTarget(parsed, publishedCategorySet, {
          preservePage: true,
        });
        if (target.targetLockedCategory) {
          router.replace(target.url);
          return;
        }
      }
      setParams(parsed);
      void runSearch(parsed);
    };

    if (window.location.search) {
      syncFromWindow();
    }
    window.addEventListener("popstate", syncFromWindow);
    return () => {
      window.removeEventListener("popstate", syncFromWindow);
      abortRef.current?.abort();
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [allowedCategories, lockedCategory, publishedCategorySet, route, router, runSearch]);

  const updateFilter = useCallback(
    (patch: Partial<SelfHostAppsSearchParams>) => {
      applyParams({ ...params, ...patch, page: 1 });
    },
    [applyParams, params],
  );

  const updateDraft = useCallback((patch: Partial<SelfHostAppsSearchParams>) => {
    setDraftParams((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleDrawerOpenChange = useCallback(
    (open: boolean) => {
      if (open) setDraftParams(params);
    },
    [params],
  );

  const clearDraftFilters = useCallback(() => {
    setDraftParams({
      ...defaultParams,
      q: params.q,
      sort: params.sort,
      page: 1,
    });
  }, [defaultParams, params.q, params.sort]);

  const navigateOrApply = useCallback(
    (next: SelfHostAppsSearchParams) => {
      const target = resolveSelfHostFilterTarget(next, publishedCategorySet);
      if (target.targetLockedCategory === lockedCategory) {
        applyParams({
          ...next,
          category: lockedCategory ? [lockedCategory] : next.category,
        });
        return;
      }
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
      abortRef.current?.abort();
      router.push(target.url);
    },
    [applyParams, lockedCategory, publishedCategorySet, router],
  );

  const applyDraftFilters = useCallback(() => {
    if (sameDrawerFilters(draftParams, params)) return;
    navigateOrApply({
      ...draftParams,
      q: params.q,
      sort: params.sort,
      page: 1,
    });
  }, [draftParams, navigateOrApply, params]);

  const clearFiltersOnly = useCallback(() => {
    applyParams({
      ...defaultParams,
      q: params.q,
      sort: params.sort,
      page: 1,
    });
  }, [applyParams, defaultParams, params.q, params.sort]);

  const resetAll = useCallback(() => {
    applyParams(defaultParams);
    document.getElementById(searchInputId)?.focus();
  }, [applyParams, defaultParams, searchInputId]);

  const activeFilters = countActiveFilters(params, lockedCategory);
  const draftClearDisabled = sameDrawerFilters(draftParams, defaultParams);

  // Keep full initial option lists so selecting a filter does not shrink drawer choices.
  const categoryOptions = useMemo(
    () =>
      initial.facets.categories.map((cat) => ({
        value: cat.value,
        label: `${cat.label} (${numberFormat.format(cat.count)})`,
      })),
    [initial.facets.categories],
  );

  const licenseOptions = useMemo(
    () => [
      { value: "", label: "Any license" },
      ...initial.facets.licenses.map((lic) => ({
        value: lic.value,
        label: `${lic.label} (${numberFormat.format(lic.count)})`,
      })),
    ],
    [initial.facets.licenses],
  );

  const installChoices = useMemo(
    () =>
      initial.facets.installMethods
        .filter((method) => POPULAR_INSTALL_KEYS.has(method.value))
        .map((method) => ({
          value: method.value,
          label: method.label,
        })),
    [initial.facets.installMethods],
  );

  const categoryLabelMap = useMemo(
    () => new Map(initial.facets.categories.map((item) => [item.value, item.label])),
    [initial.facets.categories],
  );
  const licenseLabelMap = useMemo(() => {
    const map = new Map(softwareLicenses.map((item) => [item.id, item.shortName]));
    for (const item of initial.facets.licenses) map.set(item.value, item.label);
    return map;
  }, [initial.facets.licenses]);

  const activeChips: ActiveChip[] = useMemo(() => {
    const chips: ActiveChip[] = [];
    if (!lockedCategory) {
      for (const slug of params.category) {
        chips.push({
          id: `cat-${slug}`,
          label: `Category: ${categoryLabelMap.get(slug) ?? slug}`,
          onRemove: () => {
            const remaining = params.category.filter((item) => item !== slug);
            navigateOrApply({ ...params, category: remaining, page: 1 });
          },
        });
      }
    }
    if (params.ram) {
      chips.push({
        id: "ram",
        label: `RAM: ${RAM_LABELS.get(params.ram) ?? params.ram}`,
        onRemove: () => updateFilter({ ram: "" }),
      });
    }
    if (params.storage) {
      chips.push({
        id: "storage",
        label: `Storage: ${STORAGE_LABELS.get(params.storage) ?? params.storage}`,
        onRemove: () => updateFilter({ storage: "" }),
      });
    }
    for (const method of params.install) {
      chips.push({
        id: `install-${method}`,
        label: INSTALL_LABELS.get(method) ?? method,
        onRemove: () => updateFilter({ install: params.install.filter((item) => item !== method) }),
      });
    }
    for (const dock of params.docker) {
      chips.push({
        id: `docker-${dock}`,
        label: "Has Docker support",
        onRemove: () => updateFilter({ docker: [] }),
      });
    }
    for (const status of params.maintenance) {
      chips.push({
        id: `maint-${status}`,
        label: `Activity: ${MAINTENANCE_LABELS.get(status) ?? status}`,
        onRemove: () =>
          updateFilter({ maintenance: params.maintenance.filter((item) => item !== status) }),
      });
    }
    if (params.hideArchived) {
      chips.push({
        id: "hide-archived",
        label: "Hide archived",
        onRemove: () => updateFilter({ hideArchived: false }),
      });
    }
    for (const src of params.source) {
      chips.push({
        id: `source-${src}`,
        label: SOURCE_LABELS.get(src) ?? src,
        onRemove: () => updateFilter({ source: params.source.filter((item) => item !== src) }),
      });
    }
    for (const lic of params.license) {
      chips.push({
        id: `license-${lic}`,
        label: `License: ${licenseLabelMap.get(lic) ?? lic}`,
        onRemove: () => updateFilter({ license: params.license.filter((item) => item !== lic) }),
      });
    }
    for (const sig of params.signal) {
      const label =
        sig === "mobile"
          ? "Has mobile app"
          : sig === "no-db"
            ? "No external database"
            : sig === "database"
              ? "Needs database"
              : "Compose ready";
      chips.push({
        id: `signal-${sig}`,
        label,
        onRemove: () => updateFilter({ signal: params.signal.filter((item) => item !== sig) }),
      });
    }
    return chips;
  }, [categoryLabelMap, licenseLabelMap, lockedCategory, navigateOrApply, params, updateFilter]);

  const toggleDraftSignal = (sig: SelfHostSignal, enabled: boolean) => {
    setDraftParams((prev) => ({
      ...prev,
      signal: enabled
        ? [...new Set([...prev.signal, sig])]
        : prev.signal.filter((item) => item !== sig),
    }));
  };

  const pageHref = (page: number) => {
    const query = buildSelfHostSearchQuery(
      { ...params, page },
      { lockedCategory, includeLockedCategory: false },
    );
    return query ? `${route}?${query}` : route;
  };

  const scopeTotal = lockedCategory ? initial.total : initial.catalogTotal;
  const inlineCategory = categoryName ? formatCategoryInSentence(categoryName) : "";
  const isFiltered = activeFilters > 0 || params.q.trim().length > 0;
  const countText = loading
    ? "Updating results..."
    : isFiltered
      ? `${numberFormat.format(data.total)} of ${numberFormat.format(scopeTotal)} ${
          inlineCategory ? `${inlineCategory} ` : ""
        }apps`
      : `${numberFormat.format(data.total)} ${
          inlineCategory ? `${inlineCategory} ` : "self-hosted "
        }apps`;

  return (
    <div className="flex flex-col gap-5 scroll-mt-20" ref={resultsTopRef}>
      <FilterBar
        activeFilters={activeFilters}
        clearDisabled={draftClearDisabled}
        count={countText}
        filters={
          <>
            <div className="flex flex-col gap-2">
              <MultiSelect
                label="Categories"
                onChange={(value) => updateDraft({ category: value })}
                options={categoryOptions}
                placeholder={`All categories (${numberFormat.format(initial.catalogTotal)})`}
                value={draftParams.category}
              />
              {draftParams.category.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {draftParams.category.map((slug) => (
                    <button
                      aria-label={`Remove ${categoryLabelMap.get(slug) ?? slug}`}
                      className="inline-flex h-7 items-center gap-1.5 rounded-full border border-accent-text bg-surface-2 px-2.5 text-xs font-medium text-fg transition-colors hover:border-line-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
                      key={slug}
                      onClick={() =>
                        updateDraft({
                          category: draftParams.category.filter((item) => item !== slug),
                        })
                      }
                      type="button"
                    >
                      <span>{categoryLabelMap.get(slug) ?? slug}</span>
                      <X aria-hidden className="size-3.5 text-muted" />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <ChoiceGroup
              choices={RAM_CHOICES}
              label="RAM ceiling"
              look="chips"
              onChange={(value) => updateDraft({ ram: (value as SelfHostRamTier | "") ?? "" })}
              value={draftParams.ram}
            />

            {installChoices.length > 0 ? (
              <ChoiceGroup
                choices={installChoices}
                label="Install method"
                look="chips"
                multiple
                onChange={(value) => updateDraft({ install: value as string[] })}
                value={draftParams.install}
              />
            ) : null}

            <ChoiceGroup
              choices={MAINTENANCE_CHOICES}
              label="Development activity"
              look="chips"
              multiple
              onChange={(value) =>
                updateDraft({ maintenance: value as SelfHostMaintenanceStatus[] })
              }
              value={draftParams.maintenance}
            />

            <ChoiceGroup
              choices={SOURCE_CHOICES}
              label="Source model"
              look="chips"
              multiple
              onChange={(value) => updateDraft({ source: value as SelfHostSourceModel[] })}
              value={draftParams.source}
            />

            <Select
              label="Exact license"
              onChange={(value) => updateDraft({ license: value ? [value] : [] })}
              options={licenseOptions}
              value={draftParams.license[0] ?? ""}
            />

            <ChoiceGroup
              choices={STORAGE_CHOICES}
              label="Storage footprint"
              look="chips"
              onChange={(value) =>
                updateDraft({ storage: (value as SelfHostStorageTier | "") ?? "" })
              }
              value={draftParams.storage}
            />

            <div className="flex flex-col gap-3 border-t border-line pt-4">
              <Switch
                checked={draftParams.hideArchived}
                label="Hide archived projects"
                onChange={(event) => updateDraft({ hideArchived: event.target.checked })}
              />
              <Switch
                checked={draftParams.signal.includes("mobile")}
                label="Has mobile app"
                onChange={(event) => toggleDraftSignal("mobile", event.target.checked)}
              />
              <Switch
                checked={draftParams.signal.includes("no-db")}
                label="No external database needed"
                onChange={(event) => toggleDraftSignal("no-db", event.target.checked)}
              />
            </div>
          </>
        }
        onApplyFilters={applyDraftFilters}
        onClearFilters={clearDraftFilters}
        onFiltersOpenChange={handleDrawerOpenChange}
        search={
          <TextField
            autoComplete="off"
            hideLabel
            id={searchInputId}
            label={
              inlineCategory
                ? `Search ${inlineCategory} self-hosted apps`
                : "Search self-hosted apps"
            }
            onChange={(event) =>
              applyParams(
                { ...params, q: event.target.value, page: 1 },
                { debounce: true, history: "replace" },
              )
            }
            placeholder={
              inlineCategory
                ? `Search ${inlineCategory} apps...`
                : "Search apps (Immich, notes, Docker, MIT...)"
            }
            spellCheck={false}
            type="search"
            value={params.q}
          />
        }
        sort={
          <Select
            hideLabel
            label="Sort by"
            onChange={(value) =>
              updateFilter({ sort: (value as SelfHostAppsSort | null) ?? "recommended" })
            }
            options={SORT_OPTIONS}
            value={params.sort}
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

      {errorMessage ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/30 bg-surface px-3.5 py-2.5">
          <StatusMessage tone="danger">{errorMessage}</StatusMessage>
          <Button onClick={() => void runSearch(params)} size="sm" variant="secondary">
            Retry
          </Button>
        </div>
      ) : null}

      <div aria-busy={loading} className={loading ? "opacity-60 transition-opacity" : undefined}>
        {data.apps.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.apps.map((app) => (
              <SelfHostAppCard app={app} key={app.slug} referenceDate={data.referenceDate} />
            ))}
          </div>
        ) : (
          <EmptyState
            action={<Button onClick={resetAll}>Reset search and filters</Button>}
            description="Try loosening a RAM or install filter, or search by a shorter keyword."
            title="No self-hosted apps match those filters"
          />
        )}
      </div>

      <Pagination
        className="mt-2"
        href={pageHref}
        onPageChange={(nextPage) =>
          applyParams({ ...params, page: nextPage }, { history: "push", scrollTop: true })
        }
        page={data.currentPage}
        totalPages={data.totalPages}
      />
    </div>
  );
}
