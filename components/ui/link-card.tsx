import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight } from "@/components/icons";
import { Doodle } from "./art";
import { cx, focusRing } from "./styles";

/**
 * One card for every "go to this page" link: a tool, a directory, a catalog, a
 * course. An icon or marker art doodle, a title, one or two lines, and an optional
 * count. The whole card is the link.
 */
export function LinkCard({
  href,
  title,
  description,
  icon,
  art,
  count,
  className,
}: {
  href: string;
  title: string;
  /** Concise summary. Clamped to 1 line on icon cards, 2 lines on marker art cards. */
  description?: string;
  icon?: ReactNode;
  /** Optional approved marker art SVG string, shown instead of the icon badge. */
  art?: string | null;
  /** A number and what it counts: { value: 42, label: "tools" }. */
  count?: { value: number | string; label: string };
  className?: string;
}) {
  const external = /^https?:/.test(href);
  const hasArt = Boolean(art);
  const content = (
    <>
      {hasArt ? (
        <span className="relative flex min-h-20 items-center justify-center pt-1 pb-2">
          <Doodle size={88} svg={art as string} />
          <ArrowUpRight
            aria-hidden
            className="absolute top-0 right-0 size-4 text-faint opacity-0 transition-opacity group-hover:opacity-100"
          />
        </span>
      ) : (
        <span className="flex items-start justify-between gap-3">
          {icon ? (
            <span className="grid size-9 shrink-0 place-items-center rounded-md bg-surface-2 text-fg [&_svg]:size-5">
              {icon}
            </span>
          ) : null}
          <ArrowUpRight
            aria-hidden
            className="ml-auto size-4 text-faint opacity-0 transition-opacity group-hover:opacity-100"
          />
        </span>
      )}
      <span className={cx("mt-auto flex flex-col gap-1", hasArt ? "pt-3" : "pt-4")}>
        <span
          className={cx(
            "font-display leading-snug font-semibold transition-colors group-hover:text-accent-text",
            hasArt ? "text-[0.9375rem]" : "text-base",
          )}
        >
          {title}
        </span>
        {description ? (
          <span
            className={cx(
              "text-muted",
              hasArt ? "line-clamp-2 text-[0.8125rem] leading-relaxed" : "line-clamp-1 text-sm",
            )}
          >
            {description}
          </span>
        ) : null}
        {count ? (
          <span className="tabular mt-1 font-mono text-xs text-faint">
            {count.value} {count.label}
          </span>
        ) : null}
      </span>
    </>
  );
  const classes = cx(
    "group flex flex-col rounded-lg border border-line bg-surface p-4 transition-colors",
    hasArt ? "min-h-48" : "min-h-36",
    "hover:border-line-strong hover:bg-surface-2/50",
    focusRing,
    className,
  );
  return external ? (
    <a className={classes} href={href} rel="noopener" target="_blank">
      {content}
    </a>
  ) : (
    <Link className={classes} href={href} prefetch={false}>
      {content}
    </Link>
  );
}
