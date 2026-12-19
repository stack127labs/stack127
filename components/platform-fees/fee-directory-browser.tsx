"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterBar } from "@/components/ui/filter-bar";
import { Select } from "@/components/ui/select";
import { TextField } from "@/components/ui/text-field";
import {
  DEFAULT_FEE_FILTER_STATE,
  type FeeCardView,
  type FeeFilterState,
  type FeeSort,
  filterAndSortFeeCards,
  parseFeeFilterParams,
  serializeFeeFilterParams,
} from "@/lib/platform-fees/calc";
import { PLATFORM_FEES_BASE_PATH } from "@/lib/platform-fees/copy";
import type { FeeCategoryTopicGroup } from "@/lib/platform-fees/data";
import { FeeCard } from "./fee-card";

const HUB_PAGE_SIZE = 36;

const SORT_OPTIONS: { value: FeeSort; label: string }[] = [
  { value: "default", label: "Sort: Featured" },
  { value: "low", label: "Lowest fee" },
  { value: "high", label: "Highest fee" },
  { value: "name", label: "Name (A to Z)" },
];

function FeeQuerySync({
  onExternalSearchChange,
}: {
  onExternalSearchChange: (serialized: string) => void;
}) {
  const searchParams = useSearchParams();
  const serialized = searchParams.toString();

  useEffect(() => {
    onExternalSearchChange(serialized);
  }, [onExternalSearchChange, serialized]);

  return null;
}

export function FeeDirectoryBrowser({
  cards,
  categoryGroups,
  currentCategory,
  searchPlaceholder = "Search platforms, fees, or categories...",
}: {
  cards: readonly FeeCardView[];
  categoryGroups: readonly FeeCategoryTopicGroup[];
  currentCategory?: string;
  searchPlaceholder?: string;
}) {
  const router = useRouter();
  const isCategoryPage = Boolean(currentCategory);

  const categoryOptions = useMemo(
    () => [
      { value: "", label: "All categories" },
      ...categoryGroups.flatMap((group) =>
        group.categories.map((cat) => ({
          value: cat.slug,
          label: `${cat.label} (${cat.count})`,
        })),
      ),
    ],
    [categoryGroups],
  );

  const [state, setState] = useState<FeeFilterState>(DEFAULT_FEE_FILTER_STATE);
  const [visibleLimit, setVisibleLimit] = useState(isCategoryPage ? cards.length : HUB_PAGE_SIZE);
  const lastSyncedQueryRef = useRef<string>("");

  const handleExternalSearchChange = useCallback(
    (serialized: string) => {
      if (serialized === lastSyncedQueryRef.current) return;
      lastSyncedQueryRef.current = serialized;
      setState(parseFeeFilterParams(new URLSearchParams(serialized)));
      if (!isCategoryPage) setVisibleLimit(HUB_PAGE_SIZE);
    },
    [isCategoryPage],
  );

  const updateState = useCallback(
    (patch: Partial<FeeFilterState>) => {
      setState((prev) => {
        const next = { ...prev, ...patch };
        const queryWithMark = serializeFeeFilterParams(next);
        lastSyncedQueryRef.current = queryWithMark.startsWith("?")
          ? queryWithMark.slice(1)
          : queryWithMark;
        if (typeof window !== "undefined") {
          const nextUrl = `${window.location.pathname}${queryWithMark}${window.location.hash}`;
          window.history.replaceState(null, "", nextUrl);
        }
        return next;
      });
      if (!isCategoryPage) setVisibleLimit(HUB_PAGE_SIZE);
    },
    [isCategoryPage],
  );

  const handleCategoryChange = useCallback(
    (nextSlug: string | null) => {
      const target = nextSlug ?? "";
      if (target === (currentCategory ?? "")) return;
      if (!target) {
        router.push(PLATFORM_FEES_BASE_PATH);
      } else {
        router.push(`/platform-fees/categories/${target}`);
      }
    },
    [currentCategory, router],
  );

  const resetFilters = useCallback(() => {
    updateState(DEFAULT_FEE_FILTER_STATE);
  }, [updateState]);

  const visibleCards = useMemo(() => filterAndSortFeeCards(cards, state), [cards, state]);
  const pagedCards = isCategoryPage ? visibleCards : visibleCards.slice(0, visibleLimit);
  const remaining = visibleCards.length - pagedCards.length;

  const hasActiveFilters = Boolean(state.q.trim() || state.sort !== "default");

  const countNode = (
    <span className="inline-flex items-center gap-3">
      <span>
        {visibleCards.length === cards.length
          ? `${cards.length} ${cards.length === 1 ? "platform" : "platforms"}`
          : `${visibleCards.length} of ${cards.length}`}
      </span>
      {hasActiveFilters ? (
        <button
          className="cursor-pointer text-xs text-muted underline underline-offset-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
          onClick={resetFilters}
          type="button"
        >
          Clear
        </button>
      ) : null}
    </span>
  );

  return (
    <section aria-label="Platform fees directory">
      <Suspense fallback={null}>
        <FeeQuerySync onExternalSearchChange={handleExternalSearchChange} />
      </Suspense>

      <FilterBar
        className="mb-4"
        count={countNode}
        search={
          <TextField
            hideLabel
            label="Search platforms"
            onChange={(event) => updateState({ q: event.target.value })}
            placeholder={searchPlaceholder}
            type="search"
            value={state.q}
          />
        }
        sort={
          <>
            <Select
              hideLabel
              label="Category"
              onChange={handleCategoryChange}
              options={categoryOptions}
              value={currentCategory ?? ""}
            />
            <Select
              hideLabel
              label="Sort platforms"
              onChange={(value) => updateState({ sort: (value ?? "default") as FeeSort })}
              options={SORT_OPTIONS}
              value={state.sort}
            />
          </>
        }
      />

      {pagedCards.length > 0 ? (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {pagedCards.map((card) => (
              <FeeCard card={card} key={card.id} />
            ))}
          </div>

          {remaining > 0 ? (
            <div className="mt-6 flex justify-center">
              <Button
                onClick={() => setVisibleLimit((prev) => prev + HUB_PAGE_SIZE)}
                variant="secondary"
              >
                Load more ({remaining} remaining)
              </Button>
            </div>
          ) : null}
        </>
      ) : (
        <EmptyState
          action={
            hasActiveFilters ? (
              <Button onClick={resetFilters} variant="secondary">
                Clear filters
              </Button>
            ) : undefined
          }
          description="Try a different search term or reset your filters."
          title="No matching platforms"
        />
      )}
    </section>
  );
}
