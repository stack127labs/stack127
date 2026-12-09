import { cx } from "@/components/ui/styles";

// When each ad network was on a site: one thin bar per network across a month axis. Drawn in
// HTML (no chart library), with a plain sentence for screen readers. Replaces stack127's
// HistoryGantt.

export type TimelineRow = {
  label: string;
  /** `YYYY-MM`, the month the network first appeared. */
  from: string;
  /** `YYYY-MM`, the last month it appeared, or null while it still runs. */
  to: string | null;
  /** current: still runs. main: still runs and manages the site. stale: not seen lately. ended. */
  tone: "main" | "current" | "stale" | "ended";
  /** Added after the dates, such as "verification stale". */
  note?: string;
};

const fills: Record<TimelineRow["tone"], string> = {
  main: "bg-accent-text",
  current: "bg-accent-text/55",
  stale: "bg-warning/70",
  ended: "bg-line-strong",
};

const short = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });
const long = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
const date = (month: number) => new Date(Date.UTC(Math.floor(month / 12), month % 12, 1));
/** `2026-10` as a count of months, so ranges are simple subtraction. */
const index = (value: string) => {
  const [year = 0, month = 1] = value.split("-").map(Number);
  return year * 12 + month - 1;
};
const monthText = (month: number) => long.format(date(month));

/**
 * One bar per network, from the month it first appeared to the month it last did. Open bars run
 * to `end` (`YYYY-MM`, the month of the latest check). The axis shows at least six months, with a
 * label for each month, or each January when it spans more than a year.
 */
export function HistoryTimeline({
  rows,
  end,
  className,
}: {
  rows: readonly TimelineRow[];
  end: string;
  className?: string;
}) {
  const last = Math.max(index(end), ...rows.map((row) => index(row.to ?? row.from)));
  const first = Math.min(last - 5, ...rows.map((row) => index(row.from)));
  const span = last - first + 1;
  const at = (month: number) => ((month - first) / span) * 100;
  const months = Array.from({ length: span }, (_, offset) => first + offset);
  const ticks = span <= 12 ? months : months.filter((month) => month % 12 === 0);
  const dates = (row: TimelineRow) => {
    const from = index(row.from);
    const to = row.to ? index(row.to) : null;
    const text =
      to === from
        ? monthText(from)
        : `${monthText(from)} to ${to === null ? "now" : monthText(to)}`;
    return row.note ? `${text} · ${row.note}` : text;
  };
  const summary = rows.map((row) => `${row.label}: ${dates(row)}.`).join(" ");

  return (
    <figure aria-label={summary} className={cx("m-0 flex flex-col gap-3", className)} role="img">
      {rows.map((row) => {
        const left = at(index(row.from));
        const right = at((row.to ? index(row.to) : last) + 1);
        return (
          <div className="flex flex-col gap-1.5" key={row.label}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
              <span className="font-medium">{row.label}</span>
              <span className="tabular text-[0.8125rem] text-muted">{dates(row)}</span>
            </div>
            <div className="relative h-2 rounded-full bg-surface-2">
              <span
                className={cx(
                  "absolute inset-y-0 rounded-full",
                  fills[row.tone],
                  // An open bar fades out at "now", so it doesn't read as an end.
                  !row.to && "rounded-r-none",
                )}
                style={{ left: `${left}%`, width: `${Math.max(right - left, 1.5)}%` }}
              />
            </div>
          </div>
        );
      })}
      <div aria-hidden className="relative mt-0.5 h-4 text-[0.6875rem] text-faint">
        {ticks.map((month, position) => (
          <span
            className={cx(
              "tabular absolute top-0 whitespace-nowrap",
              // Every other label only on phones, when there are many.
              span > 6 && position % 2 === 1 && "max-sm:hidden",
            )}
            key={month}
            style={{ left: `${at(month)}%` }}
          >
            {span <= 12
              ? month % 12 === 0 || position === 0
                ? monthText(month)
                : short.format(date(month))
              : Math.floor(month / 12)}
          </span>
        ))}
      </div>
    </figure>
  );
}
