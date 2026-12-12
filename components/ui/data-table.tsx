"use client";

import Link from "next/link";
import { type ReactNode, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "@/components/icons";
import { cx } from "./styles";

// The one table for the whole site: tools, every directory, the ad-network pages.
// Columns pick a cell type; the first column is the row header.

/** The value of a "name" cell. */
export type NameCell = {
  name: string;
  href?: string;
  prefetch?: boolean;
  icon?: ReactNode;
  summary?: string;
  badge?: ReactNode;
};

export type Column<Row> = {
  key: string;
  label: string;
  /**
   * text: plain text (default). number: right-aligned figures. share: a 0–1 share
   * drawn as a small bar and a percent. name: icon, name, summary, badge (NameCell).
   * link: { label, href }.
   */
  type?: "text" | "number" | "share" | "name" | "link";
  /** Read the cell value from a row. Defaults to row[key]. */
  value?: (row: Row) => unknown;
  /** Draw the cell yourself. The value is still used for sorting. */
  render?: (row: Row) => ReactNode;
  sortable?: boolean;
  /** Formats numbers. Defaults to grouped digits ("12,480"). */
  format?: (value: number) => string;
  /** Hide this column below this width, to keep phones readable. */
  hideBelow?: "sm" | "md" | "lg";
  className?: string;
};

type Sort = { key: string; direction: "asc" | "desc" };

const hide = { sm: "max-sm:hidden", md: "max-md:hidden", lg: "max-lg:hidden" };
const numberFormat = new Intl.NumberFormat("en-US");

function read<Row>(column: Column<Row>, row: Row): unknown {
  return column.value ? column.value(row) : (row as Record<string, unknown>)[column.key];
}

function sortValue(value: unknown) {
  if (value && typeof value === "object" && "name" in value)
    return String((value as NameCell).name);
  if (value && typeof value === "object" && "label" in value)
    return String((value as { label: unknown }).label);
  return value;
}

function isEmpty(value: unknown) {
  return value === null || value === undefined || value === "";
}

/** Compares two values in the given direction. Empty values always go last, in both directions. */
function compare(a: unknown, b: unknown, direction: 1 | -1) {
  if (isEmpty(a) || isEmpty(b)) return Number(isEmpty(a)) - Number(isEmpty(b));
  if (typeof a === "number" && typeof b === "number") return (a - b) * direction;
  return (
    String(a).localeCompare(String(b), "en", { numeric: true, sensitivity: "base" }) * direction
  );
}

/** A missing value: a dash, read as "Unknown". */
function Unknown() {
  return (
    <span className="text-faint">
      <span aria-hidden>—</span>
      <span className="sr-only">Unknown</span>
    </span>
  );
}

function Cell<Row>({ column, row, max }: { column: Column<Row>; row: Row; max: number }) {
  if (column.render) return <>{column.render(row)}</>;
  const value = read(column, row);
  if (value === null || value === undefined || value === "") return <Unknown />;
  switch (column.type) {
    case "number":
      return (
        <>
          {typeof value === "number"
            ? (column.format ?? numberFormat.format)(value)
            : String(value)}
        </>
      );
    case "share": {
      const share = Number(value);
      const percent = `${(share * 100).toFixed(share < 0.1 ? 1 : 0)}%`;
      return (
        <span className="inline-flex items-center justify-end gap-2.5">
          <span aria-hidden className="h-1.5 w-16 overflow-hidden rounded-full bg-surface-2">
            <span
              className="block h-full rounded-full bg-accent-text"
              style={{ width: `${max ? (share / max) * 100 : 0}%` }}
            />
          </span>
          <span className="w-12 text-right">{percent}</span>
        </span>
      );
    }
    case "name": {
      const cell = value as NameCell;
      const name = cell.href ? (
        <Link
          className="font-medium text-fg hover:underline hover:underline-offset-3"
          href={cell.href}
          prefetch={cell.prefetch ?? false}
        >
          {cell.name}
        </Link>
      ) : (
        <span className="font-medium text-fg">{cell.name}</span>
      );
      return (
        <span className="flex min-w-48 items-start gap-3">
          {cell.icon ? (
            <span className="mt-0.5 grid size-6 shrink-0 place-items-center">{cell.icon}</span>
          ) : null}
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-2">
              {name}
              {cell.badge}
            </span>
            {cell.summary ? (
              <span className="text-[0.8125rem] text-muted">{cell.summary}</span>
            ) : null}
          </span>
        </span>
      );
    }
    case "link": {
      const link = value as { label: string; href: string };
      const external = /^https?:/.test(link.href);
      return (
        <a
          className="text-accent-text hover:underline hover:underline-offset-3"
          href={link.href}
          {...(external ? { rel: "noopener", target: "_blank" } : {})}
        >
          {link.label}
        </a>
      );
    }
    default:
      return <>{String(value)}</>;
  }
}

/**
 * A data table. Click a sortable header to sort; click again to reverse.
 * Scrolls sideways inside its frame when it is wider than the page.
 */
export function DataTable<Row>({
  columns,
  rows,
  label,
  rowKey,
  defaultSort,
  className,
}: {
  columns: Column<Row>[];
  rows: Row[];
  /** What the table lists, for screen readers ("Ad networks"). */
  label: string;
  /**
   * Each row's unique key: a field name ("id"), or a function. Use the field
   * name from server pages; functions can't be passed to this client component.
   */
  rowKey: (keyof Row & string) | ((row: Row) => string);
  defaultSort?: Sort;
  className?: string;
}) {
  const [sort, setSort] = useState<Sort | undefined>(defaultSort);

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const column = columns.find((c) => c.key === sort.key);
    if (!column) return rows;
    const direction = sort.direction === "asc" ? 1 : -1;
    return [...rows].sort((a, b) =>
      compare(sortValue(read(column, a)), sortValue(read(column, b)), direction),
    );
  }, [rows, columns, sort]);

  // Share bars are drawn against the column's largest share, so small shares stay visible.
  const maxima = useMemo(
    () =>
      Object.fromEntries(
        columns
          .filter((c) => c.type === "share")
          .map((c) => [c.key, Math.max(0, ...rows.map((r) => Number(read(c, r)) || 0))]),
      ),
    [rows, columns],
  );

  function toggle(column: Column<Row>) {
    setSort((current) =>
      current?.key === column.key
        ? { key: column.key, direction: current.direction === "asc" ? "desc" : "asc" }
        : {
            key: column.key,
            direction: column.type === "number" || column.type === "share" ? "desc" : "asc",
          },
    );
  }

  const align = (column: Column<Row>) =>
    column.type === "number" || column.type === "share" ? "text-right" : "text-left";

  return (
    <div className={cx("overflow-x-auto rounded-md border border-line", className)}>
      <table aria-label={label} className="data-table">
        <thead>
          <tr>
            {columns.map((column) => {
              const active = sort?.key === column.key;
              const SortIcon = !active
                ? ChevronsUpDown
                : sort.direction === "asc"
                  ? ArrowUp
                  : ArrowDown;
              return (
                <th
                  aria-sort={
                    active ? (sort.direction === "asc" ? "ascending" : "descending") : undefined
                  }
                  className={cx(
                    align(column),
                    column.hideBelow && hide[column.hideBelow],
                    column.className,
                  )}
                  key={column.key}
                  scope="col"
                >
                  {column.sortable ? (
                    <button
                      className={cx(
                        "-mx-1 inline-flex items-center gap-1 rounded-sm px-1 hover:text-fg",
                        "focus-visible:outline-2 focus-visible:outline-accent-text",
                        active && "text-fg",
                      )}
                      onClick={() => toggle(column)}
                      type="button"
                    >
                      {column.label}
                      <SortIcon aria-hidden className={cx("size-3.5", !active && "opacity-50")} />
                    </button>
                  ) : (
                    column.label
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr
              key={
                typeof rowKey === "function"
                  ? rowKey(row)
                  : String((row as Record<string, unknown>)[rowKey])
              }
            >
              {columns.map((column, index) => {
                const Tag = index === 0 ? "th" : "td";
                return (
                  <Tag
                    className={cx(
                      align(column),
                      (column.type === "number" || column.type === "share") &&
                        "tabular whitespace-nowrap",
                      column.hideBelow && hide[column.hideBelow],
                      column.className,
                    )}
                    key={column.key}
                    scope={index === 0 ? "row" : undefined}
                  >
                    <Cell column={column} max={maxima[column.key] ?? 0} row={row} />
                  </Tag>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
