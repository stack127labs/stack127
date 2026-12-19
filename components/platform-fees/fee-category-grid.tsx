import Link from "next/link";
import { SectionHeader } from "@/components/ui/page-parts";
import { cx } from "@/components/ui/styles";
import { PLATFORM_FEES_BASE_PATH } from "@/lib/platform-fees/copy";
import type { FeeCategoryTopicGroup } from "@/lib/platform-fees/data";
import { FeeSectionIcon } from "./fee-icons";

const numberFormat = new Intl.NumberFormat("en-US");

/**
 * Flat category browser mirroring `SelfHostCategoryGrid`.
 * Shows all 49 search-intent categories grouped visually under 8 topic labels,
 * linking straight to `/platform-fees/categories/[slug]`.
 */
export function FeeCategoryGrid({
  groups,
  currentSlug,
  totalPlatforms,
}: {
  groups: readonly FeeCategoryTopicGroup[];
  currentSlug?: string;
  totalPlatforms?: number;
}) {
  const totalCategories = groups.reduce((sum, group) => sum + group.categories.length, 0);
  if (totalCategories === 0) return null;

  return (
    <section aria-labelledby="platform-fee-categories" className="mt-14 border-t border-line pt-12">
      <SectionHeader
        id="platform-fee-categories"
        note={
          currentSlug
            ? "Switch to another category or view the full directory."
            : "Jump straight into a focused list of platforms by what you sell."
        }
        title={
          <span className="inline-flex flex-wrap items-baseline gap-2.5">
            <span>Browse by category</span>
            <span className="tabular font-mono text-xs font-normal text-faint">
              {totalCategories} categories
            </span>
          </span>
        }
      />

      {currentSlug ? (
        <div className="mb-6">
          <Link
            className="inline-flex items-center justify-between gap-3 rounded-md border border-line bg-surface px-3.5 py-2 text-sm font-medium text-fg transition-colors hover:border-line-strong hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
            href={PLATFORM_FEES_BASE_PATH}
            prefetch={false}
          >
            <span>All platform fees</span>
            {typeof totalPlatforms === "number" ? (
              <span className="tabular font-mono text-xs text-muted">
                {numberFormat.format(totalPlatforms)}
              </span>
            ) : null}
          </Link>
        </div>
      ) : null}

      <div className="flex flex-col gap-8">
        {groups.map((group) => (
          <div className="scroll-mt-20" id={group.slug} key={group.slug}>
            <h3 className="mb-2.5 flex items-center gap-2 font-mono text-xs font-medium tracking-wide text-faint uppercase">
              <FeeSectionIcon className="size-3.5 shrink-0 text-muted" icon={group.icon} />
              <span>{group.name}</span>
            </h3>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {group.categories.map((cat) => {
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
                      href={cat.href}
                      prefetch={false}
                    >
                      <span className="leading-snug">{cat.label}</span>
                      <span className="tabular shrink-0 font-mono text-xs text-muted">
                        {numberFormat.format(cat.count)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
