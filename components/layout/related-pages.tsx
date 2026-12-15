import type { ReactNode } from "react";
import { RelatedList } from "@/components/ui/related-list";
import { getPageLabels, pathFromSlug } from "@/lib/pages/registry";

/** Related pages by registry slug. Each link uses the page's short name from the registry, and
 * only published pages show. Pass slugs of pages built in this app. */
export async function RelatedPages({
  slugs,
  title,
  labels,
  icons,
  className,
}: {
  slugs: string[];
  title?: string;
  labels?: Record<string, string>;
  icons?: Record<string, ReactNode>;
  className?: string;
}) {
  const pages = await getPageLabels(slugs);
  return (
    <RelatedList
      className={className}
      links={pages.map((page) => ({
        label: labels?.[page.slug] ?? page.label,
        href: pathFromSlug(page.slug),
        icon: icons?.[page.slug],
      }))}
      title={title}
    />
  );
}
