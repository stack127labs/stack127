import type { ReactNode } from "react";
import type { BadgeTone } from "./results";
import { cx } from "./styles";

export type StepTimelineItem = {
  /** Stable React key. Defaults to index. */
  id?: string;
  /** Number or short glyph shown inside the circle node. Defaults to 1-based index. */
  step?: ReactNode;
  /** Main line of the step. */
  title: ReactNode;
  /** Optional quieter line directly under the title. */
  detail?: ReactNode;
  /** Short timing, date, or status shown on the right. */
  meta?: ReactNode;
  tone?: BadgeTone;
};

const nodeTones: Record<BadgeTone, string> = {
  neutral: "border-line-strong text-muted",
  accent: "border-accent-text text-accent-text",
  success: "border-success text-success",
  warning: "border-warning text-warning",
  danger: "border-danger text-danger",
};

/**
 * A minimal hairline-connected vertical step chain: delegation hops, DNSSEC validation,
 * domain lifecycle milestones, or payout schedules.
 */
export function StepTimeline({
  steps,
  className,
}: {
  steps: StepTimelineItem[];
  className?: string;
}) {
  return (
    <ol className={cx("flex flex-col", className)}>
      {steps.map((item, index) => {
        const last = index === steps.length - 1;
        const tone = item.tone ?? "neutral";
        return (
          <li
            className={cx("grid grid-cols-[1.375rem_minmax(0,1fr)] gap-3", !last && "pb-3.5")}
            key={item.id ?? index}
          >
            <div aria-hidden className="flex flex-col items-center">
              <span
                className={cx(
                  "grid size-5 shrink-0 place-items-center rounded-full border bg-bg font-mono text-[0.6875rem] font-semibold leading-none",
                  nodeTones[tone],
                )}
              >
                {item.step ?? index + 1}
              </span>
              {!last ? <span className="mt-1 w-px flex-1 bg-line-strong" /> : null}
            </div>
            <div
              className={cx(
                "flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-1",
                !last && "border-b border-line pb-3",
              )}
            >
              <div className="min-w-0">
                <div className="text-sm text-fg">{item.title}</div>
                {item.detail ? (
                  <div className="mt-0.5 text-xs text-muted">{item.detail}</div>
                ) : null}
              </div>
              {item.meta ? (
                <div className="tabular shrink-0 font-mono text-xs text-muted">{item.meta}</div>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
