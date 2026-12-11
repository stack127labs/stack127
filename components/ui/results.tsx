import type { ReactNode } from "react";
import { cx } from "./styles";

// What a tool or report shows back: the main answer, supporting numbers,
// label/value rows and short status words.

export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger";

const badgeTones: Record<BadgeTone, string> = {
  neutral: "border-line-strong text-muted",
  accent: "border-accent-text/40 text-accent-text",
  success: "border-success/40 text-success",
  warning: "border-warning/40 text-warning",
  danger: "border-danger/40 text-danger",
};

const dotTones: Record<BadgeTone, string> = {
  neutral: "bg-faint",
  accent: "bg-accent-text",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

/** A quiet 6px status dot and short label, for tables and summary lines instead of boxed pills. */
export function StatusDot({
  tone = "neutral",
  muted,
  children,
  className,
}: {
  tone?: BadgeTone;
  muted?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-start gap-1.5 text-sm leading-snug",
        muted ? "text-muted" : "text-fg",
        className,
      )}
    >
      <span
        aria-hidden
        className={cx("mt-[0.42rem] size-1.5 shrink-0 rounded-full", dotTones[tone])}
      />
      <span className="min-w-0">{children}</span>
    </span>
  );
}

/** A short status word: Pass, Fail, New, Beta. One or two words only. */
export function Badge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "inline-flex h-5.5 shrink-0 items-center rounded-full border px-2 font-mono text-[0.6875rem] leading-none font-semibold tracking-wide uppercase",
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const valueTones = {
  neutral: "text-fg",
  accent: "text-accent-text",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
};

/**
 * The main answer of a tool: a small label, a big value, and an optional one-line lead
 * that says what the value means. Set `live` when it updates as the visitor types.
 */
export function PrimaryResult({
  label,
  value,
  unit,
  lead,
  tone = "neutral",
  live,
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  unit?: ReactNode;
  lead?: ReactNode;
  tone?: BadgeTone;
  live?: boolean;
  className?: string;
}) {
  return (
    <div aria-live={live ? "polite" : undefined} className={cx("flex flex-col gap-1", className)}>
      <p className="text-sm text-muted">{label}</p>
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span
          className={cx(
            "tabular font-display text-[2.5rem] leading-none font-semibold tracking-tight md:text-5xl",
            valueTones[tone],
          )}
        >
          {value}
        </span>
        {unit ? <span className="text-lg text-muted">{unit}</span> : null}
      </p>
      {lead ? <p className="mt-1 max-w-prose text-[0.9375rem] text-muted">{lead}</p> : null}
    </div>
  );
}

export type Stat = { label: ReactNode; value: ReactNode; note?: ReactNode };

/** A row of numbers with labels. Wraps to as many columns as fit, each at least `minWidth`. */
export function Stats({
  items,
  minWidth = "9rem",
  className,
}: {
  items: Stat[];
  /** The narrowest a column gets before the row wraps. Smaller fits three across on phones. */
  minWidth?: string;
  className?: string;
}) {
  return (
    <dl
      className={cx("grid gap-px overflow-hidden rounded-md border border-line bg-line", className)}
      style={{ gridTemplateColumns: `repeat(auto-fit, minmax(${minWidth}, 1fr))` }}
    >
      {items.map((item, index) => (
        <div className="flex min-w-0 flex-col gap-1 bg-bg px-4 py-3" key={index}>
          <dt className="text-[0.8125rem] text-muted">{item.label}</dt>
          <dd className="tabular font-display text-xl font-semibold">{item.value}</dd>
          {item.note ? <dd className="text-xs text-faint">{item.note}</dd> : null}
        </div>
      ))}
    </dl>
  );
}

export type Detail = { label: ReactNode; value: ReactNode };

/**
 * Label and value rows: record facts, DNS answers, settings. `mono` for technical values.
 * `inline` keeps the label left and the value right at any width, for short values in a narrow column.
 */
export function DetailList({
  items,
  mono,
  inline,
  className,
}: {
  items: Detail[];
  mono?: boolean;
  inline?: boolean;
  className?: string;
}) {
  return (
    // Sized by its own width (container query), so it also fits in a half-width column.
    <dl className={cx("@container divide-y divide-line border-y border-line", className)}>
      {items.map((item, index) => (
        <div
          className={cx(
            "py-2.5",
            inline
              ? "flex items-baseline justify-between gap-4"
              : "grid gap-1 @sm:grid-cols-[9rem_minmax(0,1fr)] @sm:gap-4",
          )}
          key={index}
        >
          <dt className="shrink-0 text-sm text-muted">{item.label}</dt>
          <dd
            className={cx(
              "min-w-0 text-[0.9375rem] break-words",
              inline && "text-right",
              mono && "font-mono text-sm",
            )}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
