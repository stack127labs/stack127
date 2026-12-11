import type { ReactNode } from "react";
import type { BadgeTone } from "./results";
import { cx } from "./styles";

export type MatrixGridCell = {
  key?: string;
  label: ReactNode;
  value?: ReactNode;
  /** Highlights a header or current cell on `--surface`. */
  highlight?: boolean;
  tone?: BadgeTone;
};

const valueTones: Record<BadgeTone, string> = {
  neutral: "text-fg",
  accent: "text-accent-text font-semibold",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
};

/**
 * A compact 1px hairline-divided grid for permission matrices, multi-TLD checks,
 * and 2D sensitivity tables.
 */
export function MatrixGrid({
  cells,
  columns,
  minWidth = "11rem",
  className,
}: {
  cells: MatrixGridCell[];
  /** Fixed column count (e.g. 4 for a 2D sensitivity grid). Otherwise auto-fits `minWidth`. */
  columns?: number;
  minWidth?: string;
  className?: string;
}) {
  return (
    <div
      className={cx("grid gap-px overflow-hidden rounded-md border border-line bg-line", className)}
      style={{
        gridTemplateColumns: columns
          ? `repeat(${columns}, minmax(0, 1fr))`
          : `repeat(auto-fit, minmax(${minWidth}, 1fr))`,
      }}
    >
      {cells.map((cell, index) => (
        <div
          className={cx(
            "flex min-w-0 items-center justify-between gap-2 px-3 py-2 text-[0.8125rem]",
            cell.highlight ? "bg-surface" : "bg-bg",
          )}
          key={cell.key ?? index}
        >
          <span className="min-w-0 truncate text-muted">{cell.label}</span>
          {cell.value !== undefined ? (
            <span
              className={cx(
                "tabular shrink-0 font-mono text-xs",
                valueTones[cell.tone ?? "neutral"],
              )}
            >
              {cell.value}
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
}
