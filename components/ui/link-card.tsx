import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight } from "@/components/icons";
import { cx, focusRing } from "./styles";

/**
 * One card for every "go to this page" link: a tool, a directory, a catalog, a
 * course. An icon, a title, one line, and an optional count. The whole card is the link.
 */
export function LinkCard({
  href,
  title,
  description,
  icon,
  count,
  className,
}: {
  href: string;
  title: string;
  /** One line. Longer text is cut with "…". */
  description?: string;
  icon?: ReactNode;
  /** A number and what it counts: { value: 42, label: "tools" }. */
  count?: { value: number | string; label: string };
  className?: string;
}) {
  const external = /^https?:/.test(href);
  const content = (
    <>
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
      <span className="mt-auto flex flex-col gap-1 pt-4">
        <span className="font-display text-base leading-snug font-semibold">{title}</span>
        {description ? (
          <span className="line-clamp-1 text-sm text-muted">{description}</span>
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
    "group flex min-h-36 flex-col rounded-lg border border-line bg-surface p-4 transition-colors",
    "hover:border-line-strong hover:bg-surface-2/50",
    focusRing,
    className,
  );
  return external ? (
    <a className={classes} href={href} rel="noopener" target="_blank">
      {content}
    </a>
  ) : (
    <Link className={classes} href={href}>
      {content}
    </Link>
  );
}
