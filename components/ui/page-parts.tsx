import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "@/components/icons";
import { absoluteUrl } from "@/lib/site";
import { JsonLd } from "./json-ld";
import { cx } from "./styles";

// Small parts of a page around its content: breadcrumbs, the meta line under
// the title, and block headings.

export type Crumb = { label: string; href?: string };

/** The path above a page title. The last item is the current page (no link). Adds breadcrumb data for Google. */
export function Breadcrumbs({
  items,
  includeSchema = true,
  className,
}: {
  items: Crumb[];
  includeSchema?: boolean;
  className?: string;
}) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      ...(item.href ? { item: absoluteUrl(item.href) } : {}),
    })),
  };
  return (
    <nav aria-label="Breadcrumb" className={cx("mb-3", className)}>
      <ol className="flex flex-wrap items-center gap-1 text-[0.8125rem] text-muted">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li className="flex items-center gap-1" key={`${item.label}-${index}`}>
              {item.href && !last ? (
                <Link className="hover:text-fg" href={item.href}>
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={last ? "page" : undefined}
                  className={last ? "text-fg" : undefined}
                >
                  {item.label}
                </span>
              )}
              {last ? null : <ChevronRight aria-hidden className="size-3.5 text-faint" />}
            </li>
          );
        })}
      </ol>
      {includeSchema ? <JsonLd data={schema} /> : null}
    </nav>
  );
}

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

/**
 * One quiet line of facts under a title: when it was updated, how many items,
 * the source. Keep it to two or three short items.
 */
export function PageMeta({
  updated,
  items = [],
  className,
}: {
  /** An ISO date ("2026-12-09"). Shown as "Updated Dec 9, 2026". */
  updated?: string;
  items?: ReactNode[];
  className?: string;
}) {
  const parts: ReactNode[] = [
    ...(updated
      ? [
          <span key="updated">
            Updated <time dateTime={updated}>{dateFormat.format(new Date(updated))}</time>
          </span>,
        ]
      : []),
    ...items,
  ];
  return (
    <p
      className={cx(
        "flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8125rem] text-faint",
        className,
      )}
    >
      {parts.map((part, index) => (
        <span className="flex items-center gap-2" key={index}>
          {index > 0 ? <span aria-hidden>·</span> : null}
          {part}
        </span>
      ))}
    </p>
  );
}

/** A heading for a block inside a page, with an optional short note and an action on the right. */
export function SectionHeader({
  title,
  note,
  action,
  as: Heading = "h2",
  id,
  className,
}: {
  title: ReactNode;
  note?: ReactNode;
  action?: ReactNode;
  as?: "h2" | "h3";
  /** For links to this section (#id). */
  id?: string;
  className?: string;
}) {
  return (
    <div className={cx("mb-4 flex flex-wrap items-end justify-between gap-3", className)}>
      <div className="min-w-0">
        <Heading className={Heading === "h2" ? "text-xl" : "text-base"} id={id}>
          {title}
        </Heading>
        {note ? <p className="mt-1 text-sm text-muted">{note}</p> : null}
      </div>
      {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
    </div>
  );
}

/**
 * The working part of a tool page: inputs on the left, the result on the right,
 * stacked on small screens. `result` gets a light panel so the answer stands out.
 */
export function ToolLayout({
  input,
  result,
  className,
}: {
  input: ReactNode;
  result: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cx(
        "grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-8",
        className,
      )}
    >
      <div className="flex min-w-0 flex-col gap-5">{input}</div>
      <section
        aria-label="Result"
        className="flex min-w-0 flex-col gap-5 rounded-lg border border-line bg-surface p-5 md:p-6"
      >
        {result}
      </section>
    </div>
  );
}
