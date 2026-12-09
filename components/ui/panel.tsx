import type { ReactNode } from "react";
import { cx } from "./styles";

// Small cards for one finding each: a title, an optional big number, a chart, a note. Used for
// the stats sections of the ad network pages. Group them with PanelGrid.

/** One card: a title and what it shows. */
export function Panel({
  title,
  children,
  className,
}: {
  title: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cx(
        "mb-3 flex break-inside-avoid flex-col gap-3 rounded-lg border border-line bg-surface p-4",
        className,
      )}
    >
      <h3 className="text-[0.9375rem]">{title}</h3>
      {children}
    </div>
  );
}

/** The panel's main number with a few words after it. */
export function PanelFigure({ value, words }: { value: ReactNode; words?: ReactNode }) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span className="tabular font-display text-[1.75rem] leading-none font-semibold tracking-tight">
        {value}
      </span>
      {words ? <span className="text-sm text-muted">{words}</span> : null}
    </p>
  );
}

/** One short line under the chart: what it counts, or a limit. */
export function PanelNote({ children }: { children: ReactNode }) {
  return <p className="text-[0.8125rem] text-muted">{children}</p>;
}

/**
 * Panels side by side. `columns` packs cards of different heights without gaps (they read top to
 * bottom, then across); `grid` keeps rows of two, for pairs that belong together. One panel alone
 * in a grid takes half the width.
 */
export function PanelGrid({
  children,
  layout = "columns",
  className,
}: {
  children: ReactNode;
  layout?: "columns" | "grid";
  className?: string;
}) {
  return (
    <div
      className={cx(
        layout === "columns" ? "columns-[17rem] gap-3" : "grid grid-cols-1 gap-x-3 md:grid-cols-2",
        className,
      )}
    >
      {children}
    </div>
  );
}
