import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "./styles";

// Small bar charts drawn in HTML, so they are in the page's HTML, need no JavaScript and cost a
// few hundred bytes. Use them for a handful of numbers; use Chart for time series and anything
// with many points.

export type BarListRow = {
  label: ReactNode;
  /** The bar's length, on the same scale as `max`. */
  value: number;
  /** The text on the right, such as "25%" or "1,880". */
  display: string;
  /** Links the label. */
  href?: string;
  /** A small icon before the label. */
  icon?: ReactNode;
  /** Draws the bar in a quieter color, for rows like "Other". */
  muted?: boolean;
};

/**
 * A ranked list with a bar for each row: top niches, the networks a site also runs.
 * Looks: "line" (a thin bar under each label) or "fill" (the bar fills the row behind the label,
 * like an analytics top-pages list). Bars are drawn against `max` (default: the largest value),
 * so the first row fills the width. Pass the same `max` to lists shown side by side, so a bar
 * means the same value in each.
 */
export function BarList({
  rows,
  max,
  look = "line",
  className,
}: {
  rows: BarListRow[];
  /** Pass 100 for shares of a whole, so a 40% bar is 40% long. */
  max?: number;
  look?: "line" | "fill";
  className?: string;
}) {
  const top = max ?? Math.max(0, ...rows.map((row) => row.value));
  const width = (row: BarListRow) => `${top > 0 ? Math.min(100, (row.value / top) * 100) : 0}%`;
  const label = (row: BarListRow) => (
    <span className="relative flex min-w-0 items-center gap-2">
      {row.icon ? <span className="shrink-0 text-faint">{row.icon}</span> : null}
      {row.href ? (
        <Link
          className="truncate text-fg underline decoration-line-strong underline-offset-3 hover:decoration-current"
          href={row.href}
          prefetch={false}
        >
          {row.label}
        </Link>
      ) : (
        <span className="truncate">{row.label}</span>
      )}
    </span>
  );
  // The ": " keeps "Ezoic: 37%" apart for readers of the text; the eye uses the gap.
  const display = (row: BarListRow) => (
    <span className="tabular relative shrink-0 font-mono text-xs text-muted">
      <span className="sr-only">: </span>
      {row.display}
    </span>
  );

  if (look === "fill")
    return (
      <ul className={cx("flex flex-col gap-1", className)}>
        {rows.map((row, index) => (
          <li
            className="relative flex items-center justify-between gap-3 overflow-hidden rounded-md px-2.5 py-1.5 text-sm"
            key={index}
          >
            <span
              aria-hidden
              className={cx(
                "absolute inset-y-0 left-0 rounded-md",
                row.muted ? "bg-faint/15" : "bg-accent-text/15",
              )}
              style={{ width: width(row) }}
            />
            {label(row)}
            {display(row)}
          </li>
        ))}
      </ul>
    );

  return (
    <ul className={cx("flex flex-col gap-2.5", className)}>
      {rows.map((row, index) => (
        <li className="flex flex-col gap-1" key={index}>
          <span className="flex items-baseline justify-between gap-3 text-sm">
            {label(row)}
            {display(row)}
          </span>
          <span aria-hidden className="block h-1.5 overflow-hidden rounded-full bg-surface-2">
            <span
              className={cx(
                "block h-full rounded-full",
                row.muted ? "bg-faint/50" : "bg-accent-text",
              )}
              style={{ width: width(row) }}
            />
          </span>
        </li>
      ))}
    </ul>
  );
}

export type ColumnBarsItem = {
  /** What the column counts, such as "0–2 years" or "DR 30–39". Read by screen readers. */
  label: string;
  /** The short words under the column, such as "0–2" or "30". Defaults to `label`. */
  tick?: string;
  value: number;
  /** Above the column, such as "41%". */
  display: string;
  /** Draws this column in the accent color, such as the one holding the median. */
  highlight?: boolean;
  /** Dense look: lines under the label in the hover card, such as "8,876 sites". */
  details?: string[];
};

/**
 * A few columns side by side: a distribution in buckets, like domain age or Domain Rating bands.
 * Columns are drawn against the tallest one, or `max`. `label` names the chart for screen
 * readers, which read each column as "label: display".
 *
 * The dense look fits many columns, such as one per year: no numbers above the columns, a tick
 * only where `tick` is set, and a small card with the label and `details` on hover. `reference`
 * draws a dashed line across, such as the average.
 */
export function ColumnBars({
  label,
  items,
  height = 112,
  max,
  look = "default",
  reference,
  className,
}: {
  label: string;
  items: ColumnBarsItem[];
  /** The tallest column's height in px. */
  height?: number;
  /** The value at full height. Defaults to the tallest column. */
  max?: number;
  look?: "default" | "dense";
  reference?: { value: number; label: string };
  className?: string;
}) {
  const top = max ?? Math.max(0, ...items.map((item) => item.value));
  const columnHeight = (value: number) =>
    top > 0 && value > 0 ? Math.max(2, (Math.min(value, top) / top) * height) : 0;

  // Text over a column near either end lines up with that end, so it never leaves the chart.
  const edge = (index: number, margin: number) => {
    const at = (index + 0.5) / items.length;
    if (at < margin) return "left-0";
    if (at > 1 - margin) return "right-0";
    return "left-1/2 -translate-x-1/2";
  };

  if (look === "dense") {
    return (
      <figure className={cx("m-0", className)}>
        <figcaption className="sr-only">{label}</figcaption>
        <div className="relative">
          {reference ? (
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-muted"
              style={{ bottom: columnHeight(reference.value) }}
            >
              <span className="absolute right-0 bottom-0.5 bg-bg pl-1 text-[0.6875rem] text-muted">
                {reference.label}
              </span>
            </span>
          ) : null}
          <ol className="flex items-end gap-[3px] border-b border-line" style={{ height }}>
            {items.map((item, index) => (
              <li className="group relative flex h-full min-w-0 flex-1 items-end" key={item.label}>
                <span className="sr-only">
                  {item.label}: {item.display}
                  {item.details?.length ? `, ${item.details.join(", ")}` : ""}
                </span>
                <span
                  aria-hidden
                  className={cx(
                    "block w-full rounded-t-[2px] transition-colors group-hover:bg-accent-text",
                    item.highlight ? "bg-accent-text" : "bg-accent-text/45",
                  )}
                  style={{ height: columnHeight(item.value) }}
                />
                <span
                  aria-hidden
                  className={cx(
                    "pointer-events-none absolute z-20 mb-1 hidden flex-col gap-0.5 whitespace-nowrap rounded-md border border-line bg-surface px-2.5 py-2 text-xs shadow-float group-hover:flex",
                    edge(index, 0.3),
                  )}
                  style={{ bottom: columnHeight(item.value) }}
                >
                  <span className="font-medium text-fg">{item.label}</span>
                  <span className="tabular font-mono text-fg">{item.display}</span>
                  {item.details?.map((detail) => (
                    <span className="tabular font-mono text-muted" key={detail}>
                      {detail}
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ol>
          <ol aria-hidden className="mt-1 flex h-4 gap-[3px]">
            {items.map((item, index) => (
              <li className="relative min-w-0 flex-1" key={item.label}>
                {item.tick ? (
                  <span
                    className={cx(
                      "tabular absolute top-0 font-mono text-[0.6875rem] whitespace-nowrap text-faint",
                      edge(index, 0.1),
                    )}
                  >
                    {item.tick}
                  </span>
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      </figure>
    );
  }

  return (
    <figure className={cx("m-0", className)}>
      <figcaption className="sr-only">{label}</figcaption>
      <ol className="flex items-end gap-1.5">
        {items.map((item) => (
          <li className="flex min-w-0 flex-1 flex-col items-center gap-1" key={item.label}>
            <span className="sr-only">
              {item.label}: {item.display}
            </span>
            <span
              aria-hidden
              className={cx(
                "tabular font-mono text-[0.6875rem]",
                item.highlight ? "text-fg" : "text-muted",
              )}
            >
              {item.display}
            </span>
            <span aria-hidden className="flex w-full items-end" style={{ height }}>
              <span
                className={cx(
                  "block w-full rounded-t-[3px]",
                  item.highlight ? "bg-accent-text" : "bg-accent-text/30",
                )}
                // A value above zero always shows at least a sliver.
                style={{ height: columnHeight(item.value) }}
              />
            </span>
            <span
              aria-hidden
              className="w-full truncate border-t border-line pt-1 text-center text-[0.6875rem] text-faint"
            >
              {item.tick ?? item.label}
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

export type StackBarsRow = {
  /** The group, such as "Top 10k". Empty for a single bar with no label column. */
  label: string;
  /** A few words under the label, such as "77 sites". */
  note?: string;
  /** One value per series, in the order of `series`. Drawn as shares of the row's total. */
  values: number[];
  /** Links the label. */
  href?: string;
  /** A number on the right, such as the row's headline share. Thin look only. */
  display?: string;
};

/**
 * Rows of one bar each, split into the same series: what each group is made of, such as the
 * main ad network of sites in each traffic group. Every bar fills the width (its own 100%), so
 * groups of different sizes compare by mix. One legend under the bars names the series; a muted
 * series (like "Other") is drawn in a quiet color. Shares of 10% or more are written inside, in
 * #141414, which reads 4.5:1+ on every data color in both themes (worst 4.6:1, light --data-3,
 * -5 and -6). Every share, small ones too, is in each row's screen reader text; hovering a bar
 * shows them all in a small card.
 */
export function StackBars({
  label,
  series,
  rows,
  look = "default",
  displayLabel,
  className,
}: {
  /** What the chart shows, in one sentence. Read by screen readers. */
  label: string;
  /** `color` overrides the data color, for series that are steps of one scale. */
  series: { label: string; muted?: boolean; color?: string }[];
  rows: StackBarsRow[];
  /** "thin": slim bars with no shares inside and a `display` number on the right, for long
   * lists such as one row per network. */
  look?: "default" | "thin";
  /** What the thin look's `display` number is, for readers of the text: "in the top 1M". */
  displayLabel?: string;
  className?: string;
}) {
  const thin = look === "thin";
  // A single bar has no rows to compare, so its legend carries the shares.
  const single = rows.length === 1;
  const singleTotal = single ? rows[0].values.reduce((sum, value) => sum + value, 0) : 0;
  // Data colors 1 to 7 in order; a muted series is grey.
  const color = (index: number) =>
    series[index]?.color ??
    (series[index]?.muted ? "var(--surface-2)" : `var(--data-${(index % 7) + 1})`);
  const percent = (value: number, total: number) => (total ? (value / total) * 100 : 0);
  const text = (share: number) => (share > 0 && share < 1 ? "<1%" : `${Math.round(share)}%`);
  return (
    <figure className={cx("m-0 flex flex-col gap-3", className)}>
      <figcaption className="sr-only">{label}</figcaption>
      <ul className={cx("flex flex-col", thin ? "gap-1.5" : "gap-2.5")}>
        {rows.map((row) => {
          const total = row.values.reduce((sum, value) => sum + value, 0);
          return (
            <li
              className={cx(
                "grid items-center gap-3",
                thin
                  ? "grid-cols-[minmax(6rem,10rem)_minmax(0,1fr)_2.75rem] max-sm:grid-cols-[6.5rem_minmax(0,1fr)_2.5rem]"
                  : row.label
                    ? "grid-cols-[6.5rem_minmax(0,1fr)]"
                    : "grid-cols-1",
              )}
              key={row.label}
            >
              {row.label ? (
                <span className="flex min-w-0 flex-col leading-tight">
                  {row.href ? (
                    <Link
                      className="truncate text-sm text-fg hover:underline hover:underline-offset-3"
                      href={row.href}
                      prefetch={false}
                    >
                      {row.label}
                    </Link>
                  ) : (
                    <span className="truncate text-sm">{row.label}</span>
                  )}
                  {row.note ? (
                    <span className="tabular font-mono text-[0.6875rem] text-faint">
                      {row.note}
                    </span>
                  ) : null}
                </span>
              ) : null}
              <span className="sr-only">
                {row.label ? ": " : ""}
                {series
                  .flatMap((item, index) =>
                    row.values[index]
                      ? [`${item.label} ${text(percent(row.values[index], total))}`]
                      : [],
                  )
                  .join(", ")}
                {thin && row.display ? `. ${displayLabel ?? "Total"}: ${row.display}.` : "."}
              </span>
              {/* Hovering a bar shows every share in it; screen readers get the line above. */}
              <span aria-hidden className="group relative block py-1">
                <span className="pointer-events-none absolute bottom-full left-0 z-10 mb-0.5 hidden flex-col gap-1 whitespace-nowrap rounded-md border border-line bg-surface px-2.5 py-2 text-xs shadow-float group-hover:flex">
                  {row.label ? (
                    <span className="mb-0.5 font-medium text-fg">{row.label}</span>
                  ) : null}
                  {series.map((item, index) =>
                    row.values[index] ? (
                      <span className="flex items-center gap-2" key={item.label}>
                        <span
                          className="size-2 shrink-0 rounded-sm"
                          style={{ background: color(index) }}
                        />
                        <span className="flex-1">{item.label}</span>
                        <span className="tabular pl-3 font-mono text-muted">
                          {text(percent(row.values[index], total))}
                        </span>
                      </span>
                    ) : null,
                  )}
                </span>
                <span
                  className={cx("flex gap-px overflow-hidden rounded-sm", thin ? "h-3" : "h-6")}
                >
                  {row.values.map((value, index) => {
                    const share = percent(value, total);
                    if (share <= 0) return null;
                    return (
                      <span
                        className={cx(
                          "tabular grid place-items-center overflow-hidden font-mono text-[0.6875rem] font-semibold",
                          series[index]?.muted ? "text-muted" : "text-accent-contrast",
                        )}
                        key={index}
                        style={{ width: `${share}%`, background: color(index) }}
                      >
                        {!thin && share >= 10 ? text(share) : null}
                      </span>
                    );
                  })}
                </span>
              </span>
              {thin ? (
                <span aria-hidden className="tabular text-right font-mono text-xs text-muted">
                  {row.display}
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>
      <ul aria-hidden className="flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem] text-muted">
        {series.map((item, index) => (
          <li className="flex items-center gap-1.5" key={item.label}>
            <span className="size-2.5 rounded-sm" style={{ background: color(index) }} />
            {item.label}
            {single ? (
              <span className="tabular font-mono text-xs">
                {text(percent(rows[0].values[index] ?? 0, singleTotal))}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </figure>
  );
}

export type SplitBarsRow = {
  label: string;
  href?: string;
  /** Drawn from the middle to the left, such as sites that left. */
  left: number;
  /** Drawn from the middle to the right, such as sites that joined. */
  right: number;
  /** On the far right, such as the net change "+14". */
  display: string;
};

/**
 * Two bars per row, back to back from a middle line: what went out on the left, what came in on
 * the right, such as sites that left and joined a network. Both sides share one scale. Each row
 * reads to screen readers as "label: left …, right …, display".
 */
export function SplitBars({
  label,
  rows,
  series,
  className,
}: {
  label: string;
  rows: SplitBarsRow[];
  /** Names of the two sides, such as ["Left", "Joined"]. */
  series: [string, string];
  className?: string;
}) {
  const top = Math.max(1, ...rows.flatMap((row) => [row.left, row.right]));
  const width = (value: number) => `${value > 0 ? Math.max(2, (value / top) * 100) : 0}%`;
  return (
    <figure className={cx("m-0", className)}>
      <figcaption className="sr-only">{label}</figcaption>
      <div
        aria-hidden
        className="mb-2 grid grid-cols-[6.5rem_minmax(0,1fr)_minmax(0,1fr)_2.5rem] gap-x-1 text-xs text-muted sm:grid-cols-[8rem_minmax(0,1fr)_minmax(0,1fr)_2.75rem]"
      >
        <span />
        <span className="pr-1 text-right">← {series[0]}</span>
        <span className="pl-1">{series[1]} →</span>
      </div>
      <ul className="flex flex-col gap-1.5">
        {rows.map((row) => (
          <li
            className="grid grid-cols-[6.5rem_minmax(0,1fr)_minmax(0,1fr)_2.5rem] items-center gap-x-1 text-sm sm:grid-cols-[8rem_minmax(0,1fr)_minmax(0,1fr)_2.75rem]"
            key={row.label}
          >
            <span className="truncate pr-2">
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
              <span className="sr-only">
                : {series[0]} {row.left}, {series[1]} {row.right}, net {row.display}.
              </span>
            </span>
            <span aria-hidden className="flex h-3 justify-end border-r border-line-strong">
              <span
                className="h-full rounded-l-[3px] bg-(--data-5)"
                style={{ width: width(row.left) }}
              />
            </span>
            <span aria-hidden className="flex h-3">
              <span
                className="h-full rounded-r-[3px] bg-accent-text"
                style={{ width: width(row.right) }}
              />
            </span>
            <span aria-hidden className="tabular text-right font-mono text-xs text-muted">
              {row.display}
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

export type WaterfallBarItem = {
  /** Optional stable React key when two steps share a label. */
  id?: string;
  /** Full name of the step, read by screen readers. */
  label: string;
  /** Short label under the bar. Defaults to `label`. */
  tick?: string;
  /** Positive delta, negative delta, or full value for a total bar. */
  value: number;
  /** Formatted label drawn above the bar, e.g. "$50.0K", "+$8.5K", "-$2.4K". */
  display: string;
  /** "total" starts from zero (Start / End); "positive" steps up; "negative" steps down. */
  kind: "total" | "positive" | "negative";
  /** Highlights the final total bar in accent color. */
  highlight?: boolean;
};

/**
 * Floating bridge bars drawn in pure HTML: Start -> additions -> reductions -> End.
 * Every bar is also readable as plain text for screen readers and search engines.
 */
export function WaterfallBars({
  label,
  items,
  height = 124,
  className,
}: {
  label: string;
  items: WaterfallBarItem[];
  height?: number;
  className?: string;
}) {
  let running = 0;
  const computed = items.map((item) => {
    if (item.kind === "total") {
      running = item.value;
      return { item, low: Math.min(0, item.value), high: Math.max(0, item.value) };
    }
    const start = running;
    const end = running + item.value;
    running = end;
    return { item, low: Math.min(start, end), high: Math.max(start, end) };
  });

  const minVal = Math.min(0, ...computed.map((entry) => entry.low));
  const maxVal = Math.max(1, ...computed.map((entry) => entry.high));
  const span = Math.max(1, maxVal - minVal);
  const toPx = (v: number) => ((v - minVal) / span) * height;

  const barColor = (item: WaterfallBarItem) => {
    if (item.kind === "total") return item.highlight ? "bg-accent-text" : "bg-(--data-3)";
    if (item.kind === "positive") return "bg-success";
    return "bg-danger";
  };

  const labelTone = (item: WaterfallBarItem) => {
    if (item.kind === "total") return item.highlight ? "text-accent-text font-semibold" : "text-fg";
    if (item.kind === "positive") return "text-success";
    return "text-danger";
  };

  return (
    <figure className={cx("m-0", className)}>
      <figcaption className="sr-only">{label}</figcaption>
      <ol className="flex items-end gap-2">
        {computed.map(({ item, low, high }, index) => {
          const bottom = toPx(low);
          const barHeight = Math.max(3, toPx(high) - bottom);
          return (
            <li
              className="flex min-w-0 flex-1 flex-col items-center gap-1"
              key={item.id ?? `${item.label}-${index}`}
            >
              <span className="sr-only">
                {item.label}: {item.display}
              </span>
              <span aria-hidden className="relative w-full" style={{ height: height + 20 }}>
                <span
                  className={cx(
                    "tabular absolute inset-x-0 text-center font-mono text-[0.6875rem] whitespace-nowrap",
                    labelTone(item),
                  )}
                  style={{ bottom: bottom + barHeight + 4 }}
                >
                  {item.display}
                </span>
                <span
                  className={cx("absolute inset-x-1 rounded-[3px]", barColor(item))}
                  style={{ bottom, height: barHeight }}
                />
              </span>
              <span
                aria-hidden
                className="w-full truncate border-t border-line pt-1 text-center font-mono text-[0.6875rem] text-faint"
              >
                {item.tick ?? item.label}
              </span>
            </li>
          );
        })}
      </ol>
    </figure>
  );
}
