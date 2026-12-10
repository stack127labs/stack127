import type { ReactNode } from "react";
import { cx } from "@/components/ui/styles";

/**
 * One chart on the stats page, with its number, question and a few lines on how to read it.
 * Layouts give the long page a rhythm: "side" keeps the words beside the chart and pinned while
 * a tall chart scrolls by ("side-end" puts them on the right); "wide" puts the words in a row
 * above a chart that needs the full width; "compact" is for two charts side by side.
 */
export function Block({
  id,
  number,
  title,
  intro,
  layout,
  children,
  className,
}: {
  id: string;
  number: number;
  title: string;
  intro: ReactNode;
  layout: "side" | "side-end" | "wide" | "compact";
  children: ReactNode;
  className?: string;
}) {
  const head = (
    <div
      className={cx(
        "min-w-0",
        (layout === "side" || layout === "side-end") && "lg:sticky lg:top-24 lg:self-start",
        layout === "side-end" && "lg:order-2",
      )}
    >
      <p aria-hidden className="tabular mb-2 font-mono text-xs text-faint">
        {String(number).padStart(2, "0")}
      </p>
      <h2 className="mb-2 text-xl text-balance" id={id}>
        {title}
      </h2>
      {layout === "wide" ? null : (
        <div className="flex max-w-prose flex-col gap-2 text-sm text-muted">{intro}</div>
      )}
    </div>
  );

  return (
    <section
      aria-labelledby={id}
      className={cx("scroll-mt-24 border-t border-line pt-8 md:pt-10", className)}
    >
      {layout === "wide" ? (
        <div className="mb-6 grid gap-x-12 gap-y-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
          {head}
          <div className="flex max-w-prose flex-col gap-2 text-sm text-muted">{intro}</div>
        </div>
      ) : null}
      {layout === "side" || layout === "side-end" ? (
        <div
          className={cx(
            "grid gap-x-12 gap-y-6",
            layout === "side"
              ? "lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]"
              : "lg:grid-cols-[minmax(0,1fr)_minmax(0,19rem)]",
          )}
        >
          {head}
          <div className="min-w-0">{children}</div>
        </div>
      ) : (
        <>
          {layout === "compact" ? <div className="mb-6">{head}</div> : null}
          {children}
        </>
      )}
    </section>
  );
}
