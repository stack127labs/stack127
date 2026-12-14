"use client";

import { type ReactNode, useState } from "react";
import { LayoutGrid, SlidersHorizontal, Table2 } from "@/components/icons";
import { Button } from "./button";
import { Dialog } from "./dialog";
import { cx } from "./styles";

export type View = "table" | "cards";

/**
 * The bar above every directory list: search, a Filters button, sort, and the
 * table/cards switch, with the result count under it. Filters open in a drawer
 * (the same on desktop and phones), so the bar stays one short row.
 */
export function FilterBar({
  search,
  filters,
  activeFilters = 0,
  onClearFilters,
  clearDisabled,
  onApplyFilters,
  applyLabel,
  onFiltersOpenChange,
  sort,
  count,
  view,
  onViewChange,
  className,
}: {
  /** A TextField with type="search" and hideLabel. */
  search?: ReactNode;
  /** The filter controls (ChoiceGroups, Switches), shown in the drawer. */
  filters?: ReactNode;
  /** How many filters are on, shown on the button. */
  activeFilters?: number;
  onClearFilters?: () => void;
  /** Override whether "Clear all" is disabled (useful when filters are staged in a draft). */
  clearDisabled?: boolean;
  /** Called when the visitor clicks the primary footer button to apply staged drawer filters. */
  onApplyFilters?: () => void;
  /** Label for the primary footer button (defaults to "Apply filters" when onApplyFilters is set, else "Show results"). */
  applyLabel?: string;
  /** Called whenever the Filters drawer opens or closes. */
  onFiltersOpenChange?: (open: boolean) => void;
  /** A Select with hideLabel, or a fragment of two (a sort and the choice it needs). */
  sort?: ReactNode;
  /** "1,240 apps" or "12 of 1,240 apps". Announced when it changes. */
  count?: ReactNode;
  view?: View;
  onViewChange?: (view: View) => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    onFiltersOpenChange?.(next);
  };
  return (
    <div className={cx("flex flex-col gap-3", className)}>
      <div className="flex flex-wrap items-end gap-2">
        {search ? <div className="min-w-48 flex-1">{search}</div> : null}
        {filters ? (
          <Button
            icon={<SlidersHorizontal aria-hidden />}
            onClick={() => handleOpenChange(true)}
            variant={activeFilters ? "primary" : "secondary"}
          >
            Filters{activeFilters ? ` (${activeFilters})` : ""}
          </Button>
        ) : null}
        {sort ? (
          // One or more Selects (a sort, and a second choice it opens), each 11rem wide.
          <div className="flex min-w-0 flex-wrap gap-2 *:w-44 max-sm:w-full max-sm:*:min-w-36 max-sm:*:flex-1">
            {sort}
          </div>
        ) : null}
        {view && onViewChange ? (
          // biome-ignore lint/a11y/useSemanticElements: a pair of toggle buttons, not a form field
          <div
            aria-label="View"
            className="flex h-9 gap-0.5 rounded-md bg-surface-2 p-0.5"
            role="group"
          >
            {(["table", "cards"] as const).map((option) => {
              const Icon = option === "table" ? Table2 : LayoutGrid;
              return (
                <button
                  aria-label={option === "table" ? "Table view" : "Card view"}
                  aria-pressed={view === option}
                  className={cx(
                    "grid w-9 place-items-center rounded-[5px] text-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-accent-text",
                    view === option && "bg-surface text-fg shadow-sm",
                  )}
                  key={option}
                  onClick={() => onViewChange(option)}
                  type="button"
                >
                  <Icon aria-hidden className="size-4" />
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
      {count ? (
        <p aria-atomic="true" aria-live="polite" className="tabular text-[0.8125rem] text-muted">
          {count}
        </p>
      ) : null}
      {filters ? (
        <Dialog
          footer={
            <>
              {onClearFilters ? (
                <Button
                  disabled={clearDisabled ?? !activeFilters}
                  onClick={onClearFilters}
                  variant="ghost"
                >
                  Clear all
                </Button>
              ) : null}
              <Button
                onClick={() => {
                  onApplyFilters?.();
                  handleOpenChange(false);
                }}
                variant="primary"
              >
                {applyLabel ?? (onApplyFilters ? "Apply filters" : "Show results")}
              </Button>
            </>
          }
          onOpenChange={handleOpenChange}
          open={open}
          title="Filters"
        >
          <div className="flex flex-col gap-7">{filters}</div>
        </Dialog>
      ) : null}
    </div>
  );
}
