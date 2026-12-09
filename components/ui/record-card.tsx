import Link from "next/link";
import type { ReactNode } from "react";
import { cx, focusRing } from "./styles";

/**
 * One record in a directory's card view: an app, a host, a network. Icon,
 * name, one-line summary, a few short facts and badges. With `href` the card
 * links to the record's page; with `onSelect` it opens its details (a Dialog).
 */
export function RecordCard({
  name,
  summary,
  icon,
  badges,
  facts = [],
  href,
  onSelect,
  className,
}: {
  name: string;
  summary?: string;
  icon?: ReactNode;
  badges?: ReactNode;
  /** Up to four short label/value pairs. */
  facts?: { label: string; value: ReactNode }[];
  href?: string;
  onSelect?: () => void;
  className?: string;
}) {
  const body = (
    <>
      <span className="flex items-start gap-3">
        {icon ? (
          <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-md bg-surface-2 [&_img]:size-6 [&_svg]:size-5">
            {icon}
          </span>
        ) : null}
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-display font-semibold">{name}</span>
            {badges}
          </span>
          {summary ? <span className="line-clamp-2 text-sm text-muted">{summary}</span> : null}
        </span>
      </span>
      {facts.length ? (
        <dl className="mt-auto grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-3 text-[0.8125rem]">
          {facts.slice(0, 4).map((fact) => (
            <div className="min-w-0" key={fact.label}>
              <dt className="text-faint">{fact.label}</dt>
              <dd className="tabular truncate">{fact.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </>
  );
  const classes = cx(
    "flex h-full flex-col gap-4 rounded-lg border border-line bg-surface p-4 text-left",
    (href || onSelect) && "transition-colors hover:border-line-strong hover:bg-surface-2/50",
    focusRing,
    className,
  );
  if (href) {
    return (
      <Link className={classes} href={href}>
        {body}
      </Link>
    );
  }
  if (onSelect) {
    return (
      <button className={cx(classes, "w-full")} onClick={onSelect} type="button">
        {body}
      </button>
    );
  }
  return <article className={classes}>{body}</article>;
}
