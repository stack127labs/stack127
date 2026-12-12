import Link from "next/link";
import { SectionHeader } from "@/components/ui/page-parts";
import { cx } from "@/components/ui/styles";
import type { SelfHostCategory } from "@/lib/self-host-apps/types";

const numberFormat = new Intl.NumberFormat("en-US");

export function SelfHostCategoryGrid({
  categories,
  currentSlug,
  totalApps,
}: {
  categories: readonly SelfHostCategory[];
  currentSlug?: string;
  totalApps?: number;
}) {
  if (categories.length === 0) return null;

  return (
    <section aria-labelledby="self-host-categories" className="mt-14 border-t border-line pt-12">
      <SectionHeader
        id="self-host-categories"
        note={
          currentSlug
            ? "Switch to another category or view the full directory."
            : "Jump straight into a focused list of self-hosted apps by use case."
        }
        title={
          <span className="inline-flex flex-wrap items-baseline gap-2.5">
            <span>Browse by category</span>
            <span className="tabular font-mono text-xs font-normal text-faint">
              {categories.length} categories
            </span>
          </span>
        }
      />
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {currentSlug ? (
          <li>
            <Link
              className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface px-3.5 py-2.5 text-sm font-medium text-fg transition-colors hover:border-line-strong hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
              href="/self-host-apps"
              prefetch={false}
            >
              <span>All self-hosted apps</span>
              {typeof totalApps === "number" ? (
                <span className="tabular font-mono text-xs text-muted">
                  {numberFormat.format(totalApps)}
                </span>
              ) : null}
            </Link>
          </li>
        ) : null}
        {categories.map((cat) => {
          const isCurrent = cat.slug === currentSlug;
          return (
            <li key={cat.slug}>
              <Link
                aria-current={isCurrent ? "page" : undefined}
                className={cx(
                  "flex items-center justify-between gap-3 rounded-md border px-3.5 py-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text",
                  isCurrent
                    ? "border-line-strong bg-surface-2 font-semibold text-fg"
                    : "border-line bg-surface text-fg hover:border-line-strong hover:bg-surface-2/60",
                )}
                href={`/self-host-apps/categories/${cat.slug}`}
                prefetch={false}
              >
                <span className="truncate">{cat.name}</span>
                <span className="tabular shrink-0 font-mono text-xs text-muted">
                  {numberFormat.format(cat.count)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
