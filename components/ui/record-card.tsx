import Link from "next/link";
import type { ReactNode } from "react";
import { cx, focusRing } from "./styles";

/**
 * One record in a directory's card view: an app, a host, a network. Icon,
 * name, optional subtitle/meta, one-line summary, short facts, and an optional
 * footer row. With `href` the card links to the record's page using a stretched
 * link so interactive links inside `footer` stay valid and clickable.
 * Do not put interactive links inside `footer` when using `onSelect` (`<button>` mode).
 */
export function RecordCard({
  name,
  subtitle,
  meta,
  summary,
  icon,
  badges,
  facts = [],
  footer,
  href,
  prefetch,
  onSelect,
  className,
}: {
  name: string;
  /** Quiet line directly under the name (e.g. primary category). */
  subtitle?: ReactNode;
  /** Top-right metadata slot (e.g. star count or rating). */
  meta?: ReactNode;
  summary?: string;
  icon?: ReactNode;
  badges?: ReactNode;
  /** Up to four short label/value pairs. */
  facts?: { label: string; value: ReactNode }[];
  /** Optional bottom row below the facts (e.g. repo link, install methods, license). */
  footer?: ReactNode;
  href?: string;
  prefetch?: boolean;
  onSelect?: () => void;
  className?: string;
}) {
  const titleNode = href ? (
    <Link
      className="outline-none after:absolute after:inset-0"
      data-card-link=""
      href={href}
      prefetch={prefetch}
    >
      {name}
    </Link>
  ) : (
    name
  );

  const body = (
    <>
      <span className="flex items-start gap-3">
        {icon ? (
          <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-md bg-surface-2 [&_img]:size-6 [&_svg]:size-5">
            {icon}
          </span>
        ) : null}
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-start justify-between gap-2">
            <span className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="font-display font-semibold leading-snug text-fg">{titleNode}</span>
              {badges}
            </span>
            {meta ? (
              <span className="tabular shrink-0 pt-0.5 font-mono text-xs text-muted">{meta}</span>
            ) : null}
          </span>
          {subtitle ? <span className="truncate text-xs text-faint">{subtitle}</span> : null}
          {!subtitle && summary ? (
            <span className="line-clamp-2 text-sm text-muted">{summary}</span>
          ) : null}
        </span>
      </span>
      {subtitle && summary ? (
        <span className="line-clamp-2 text-sm leading-relaxed text-muted">{summary}</span>
      ) : null}
      {facts.length ? (
        <dl className="mt-auto grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-3 text-[0.8125rem]">
          {facts.slice(0, 4).map((fact) => (
            <div className="min-w-0" key={fact.label}>
              <dt className="text-xs text-faint">{fact.label}</dt>
              <dd className="tabular truncate font-medium text-fg">{fact.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {footer ? (
        <span
          className={cx(
            "flex items-center justify-between gap-3 border-t border-line pt-3 text-xs text-muted",
            !facts.length && "mt-auto",
          )}
        >
          {footer}
        </span>
      ) : null}
    </>
  );

  const classes = cx(
    "relative flex h-full min-w-0 flex-col gap-3.5 rounded-lg border border-line bg-surface p-4 text-left",
    (href || onSelect) && "transition-colors hover:border-line-strong hover:bg-surface-2/40",
    href &&
      "has-[[data-card-link]:focus-visible]:ring-2 has-[[data-card-link]:focus-visible]:ring-accent-text has-[[data-card-link]:focus-visible]:ring-offset-2 has-[[data-card-link]:focus-visible]:ring-offset-bg",
    !href && focusRing,
    className,
  );

  if (onSelect && !href) {
    return (
      <button className={cx(classes, "w-full")} onClick={onSelect} type="button">
        {body}
      </button>
    );
  }
  return <article className={classes}>{body}</article>;
}
