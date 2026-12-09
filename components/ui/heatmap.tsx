import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { cx } from "./styles";

export type HeatmapRow = {
  label: string;
  /** Links the row's label. */
  href?: string;
  icon?: ReactNode;
  /** One value per column, in column order. Null when there is no value (drawn as a dash). */
  values: (number | null)[];
};

/**
 * A grid of numbers where stronger color means a bigger value: shares of each niche's sites per
 * network, for example. Plain HTML table, so it reads row by row with a screen reader and
 * scrolls sideways on small screens with the row labels kept in view. Color runs on one scale
 * for the whole grid (square root, so small values still show), from 0 to the largest value.
 *
 * Every number reads at 4.5:1 or more on its cell, on the page and on a surface:
 * - Light: dark text on 8% to 75% of the green (worst 4.98:1 at 75% on the page).
 * - Dark: light text on 8% to 40% of the lime (worst 4.74:1), dark text on 52% to 90% (worst
 *   4.80:1). Light and dark text both fail between 40% and 52%, so the scale jumps over it.
 */
export function Heatmap({
  caption,
  corner,
  columns,
  rows,
  format = (value) => String(Math.round(value)),
  note,
  className,
}: {
  /** What the grid shows, for screen readers. */
  caption: string;
  /** The header over the row labels, such as "Niche". */
  corner: string;
  columns: { key: string; label: string; href?: string }[];
  rows: HeatmapRow[];
  format?: (value: number) => string;
  /** One line under the grid, such as "Numbers are % of the niche's sites." */
  note?: ReactNode;
  className?: string;
}) {
  const top = Math.max(0, ...rows.flatMap((row) => row.values.map((value) => value ?? 0)));
  // Where a value sits on the scale, 0 to 1. Above half, dark mode switches to dark text.
  const scale = (value: number) => (top > 0 ? Math.sqrt(value / top) : 0);
  const light = (t: number) => 0.08 + 0.67 * t;
  const dark = (t: number) => (t > 0.5 ? 0.52 + 0.76 * (t - 0.5) : 0.08 + 0.64 * t);
  return (
    <div className={className}>
      <div className="overflow-x-auto rounded-md border border-line">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-line">
              <th
                className="sticky left-0 z-1 bg-surface px-3 py-2 text-left text-[0.8125rem] font-medium text-muted"
                scope="col"
              >
                {corner}
              </th>
              {columns.map((column) => (
                <th
                  className="min-w-16 px-1.5 py-2 text-center text-[0.8125rem] font-medium whitespace-nowrap text-muted"
                  key={column.key}
                  scope="col"
                >
                  {column.href ? (
                    <Link className="hover:text-fg" href={column.href} prefetch={false}>
                      {column.label}
                    </Link>
                  ) : (
                    column.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr className="border-b border-line last:border-b-0" key={row.label}>
                <th
                  className="sticky left-0 z-1 bg-surface px-3 py-1 text-left font-medium whitespace-nowrap"
                  scope="row"
                >
                  <span className="flex items-center gap-2">
                    {row.icon ? <span className="shrink-0 text-faint">{row.icon}</span> : null}
                    {row.href ? (
                      <Link
                        className="hover:underline hover:underline-offset-3"
                        href={row.href}
                        prefetch={false}
                      >
                        {row.label}
                      </Link>
                    ) : (
                      row.label
                    )}
                  </span>
                </th>
                {row.values.map((value, index) => (
                  <td
                    className={cx(
                      "tabular heat border-l border-bg px-1.5 py-1 text-center font-mono text-xs text-fg",
                      value !== null && scale(value) > 0.5 && "dark:text-bg",
                    )}
                    key={columns[index]?.key ?? index}
                    style={
                      value === null
                        ? undefined
                        : ({
                            "--heat": light(scale(value)).toFixed(2),
                            "--heat-dark": dark(scale(value)).toFixed(2),
                          } as CSSProperties)
                    }
                  >
                    {value === null ? <span className="text-faint">—</span> : format(value)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {note ? <p className="mt-2 text-[0.8125rem] text-muted">{note}</p> : null}
    </div>
  );
}
