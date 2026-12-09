import { type ReactNode, useId } from "react";
import { cx } from "./styles";

const fills = {
  accent: "bg-accent-text",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  neutral: "bg-muted",
};

export type MeterTone = keyof typeof fills;

/** How full something is: disk used, quota, a score. Shows the label and the value above the bar. */
export function ProgressBar({
  label,
  value,
  max = 100,
  valueText,
  tone = "accent",
  className,
}: {
  label: ReactNode;
  value: number;
  max?: number;
  /** What to show on the right, e.g. "3.2 of 4 TB". Defaults to the percent. */
  valueText?: string;
  tone?: MeterTone;
  className?: string;
}) {
  const percent = Math.max(0, Math.min(100, (value / max) * 100));
  const text = valueText ?? `${Math.round(percent)}%`;
  const labelId = useId();
  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-muted" id={labelId}>
          {label}
        </span>
        <span className="tabular font-medium">{text}</span>
      </div>
      {/* biome-ignore lint/a11y/useSemanticElements: <meter> can't be styled the same in every browser */}
      <div
        aria-labelledby={labelId}
        aria-valuemax={max}
        aria-valuemin={0}
        aria-valuenow={value}
        aria-valuetext={text}
        className="h-2 overflow-hidden rounded-full bg-surface-2"
        role="meter"
      >
        <div className={cx("h-full rounded-full", fills[tone])} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

export type Segment = {
  label: string;
  value: number;
  tone?: MeterTone | `data-${1 | 2 | 3 | 4 | 5 | 6 | 7}`;
};

const segmentColor = (tone: Segment["tone"], index: number) =>
  tone?.startsWith("data-")
    ? `var(--${tone})`
    : tone
      ? undefined
      : `var(--data-${(index % 7) + 1})`;

/** Shares of a whole in one bar (usable, parity, free), with a legend under it. */
export function SplitBar({
  label,
  segments,
  format = (value) => String(value),
  className,
}: {
  label: string;
  segments: Segment[];
  format?: (value: number) => string;
  className?: string;
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;
  return (
    <figure className={cx("m-0 flex flex-col gap-2.5", className)}>
      <figcaption className="text-sm text-muted">{label}</figcaption>
      <div aria-hidden className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
        {segments.map((segment, index) => (
          <div
            className={cx(
              "h-full first:rounded-l-full last:rounded-r-full",
              segment.tone && !segment.tone.startsWith("data-") && fills[segment.tone as MeterTone],
            )}
            key={segment.label}
            style={{
              width: `${(segment.value / total) * 100}%`,
              background: segmentColor(segment.tone, index),
            }}
          />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-[0.8125rem]">
        {segments.map((segment, index) => (
          <li className="flex items-center gap-2" key={segment.label}>
            <span
              aria-hidden
              className={cx(
                "size-2.5 rounded-sm",
                segment.tone &&
                  !segment.tone.startsWith("data-") &&
                  fills[segment.tone as MeterTone],
              )}
              style={{ background: segmentColor(segment.tone, index) }}
            />
            <span className="text-muted">{segment.label}</span>
            <span className="tabular font-medium">{format(segment.value)}</span>
            <span className="tabular text-faint">{Math.round((segment.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
