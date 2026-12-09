import Link from "next/link";
import { ChevronLeft, ChevronRight } from "@/components/icons";
import { cx } from "./styles";

/** Which page numbers to show: the first, the last, and two either side of the current one. */
function pages(current: number, total: number): (number | "gap")[] {
  const wanted = new Set(
    [1, total, current - 1, current, current + 1].filter((p) => p >= 1 && p <= total),
  );
  const sorted = [...wanted].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((page, index) => {
    if (index > 0 && page - sorted[index - 1] > 1) out.push("gap");
    out.push(page);
  });
  return out;
}

const item =
  "inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-md px-2.5 text-sm transition-colors " +
  "focus-visible:outline-2 focus-visible:outline-accent-text";

/**
 * Page links for a long list. Real links (crawlable, work without JavaScript).
 * `href(page)` builds each page's address; page 1 should be the list's own address.
 */
export function Pagination({
  page,
  totalPages,
  href,
  className,
}: {
  page: number;
  totalPages: number;
  href: (page: number) => string;
  className?: string;
}) {
  if (totalPages <= 1) return null;
  const prev = page > 1 ? page - 1 : null;
  const next = page < totalPages ? page + 1 : null;
  return (
    <nav aria-label="Pages" className={cx("flex items-center justify-between gap-2", className)}>
      {prev ? (
        <Link
          className={cx(item, "text-muted hover:bg-surface-2 hover:text-fg")}
          href={href(prev)}
          rel="prev"
        >
          <ChevronLeft aria-hidden className="size-4" />
          <span className="max-sm:sr-only">Previous</span>
        </Link>
      ) : (
        <span aria-hidden className={cx(item, "text-faint opacity-50")}>
          <ChevronLeft className="size-4" />
          <span className="max-sm:sr-only">Previous</span>
        </span>
      )}
      {/* Phones: just where you are. The numbered links need more room. */}
      <p className="tabular text-sm text-muted sm:hidden">
        Page {page} of {totalPages}
      </p>
      <ol className="flex items-center gap-1 max-sm:hidden">
        {pages(page, totalPages).map((p, index) =>
          p === "gap" ? (
            <li aria-hidden className="px-1 text-faint" key={`gap-${index}`}>
              …
            </li>
          ) : (
            <li key={p}>
              <Link
                aria-current={p === page ? "page" : undefined}
                className={cx(
                  item,
                  "tabular",
                  p === page
                    ? "bg-surface-2 font-medium text-fg"
                    : "text-muted hover:bg-surface-2 hover:text-fg",
                )}
                href={href(p)}
              >
                {p}
              </Link>
            </li>
          ),
        )}
      </ol>
      {next ? (
        <Link
          className={cx(item, "text-muted hover:bg-surface-2 hover:text-fg")}
          href={href(next)}
          rel="next"
        >
          <span className="max-sm:sr-only">Next</span>
          <ChevronRight aria-hidden className="size-4" />
        </Link>
      ) : (
        <span aria-hidden className={cx(item, "text-faint opacity-50")}>
          <span className="max-sm:sr-only">Next</span>
          <ChevronRight className="size-4" />
        </span>
      )}
    </nav>
  );
}
