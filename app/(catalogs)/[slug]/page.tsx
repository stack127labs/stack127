import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import {
  Bookmark,
  BookOpen,
  ChartColumn,
  Code2,
  Globe,
  HardDrive,
  Keyboard,
  Network,
  Server,
  type SketchIcon,
} from "@/components/icons";
import { Page, PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolCatalogGrid } from "@/components/tool-catalogs/tool-catalog-grid";
import { Breadcrumbs, PageMeta } from "@/components/ui/page-parts";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState } from "@/lib/pages/registry";
import { absoluteUrl } from "@/lib/site";
import {
  getToolCatalogMeta,
  isToolCatalogSlug,
  TOOL_CATALOG_SLUGS,
  type ToolCatalogSlug,
  toolCatalogPageCopy,
} from "@/lib/tool-catalogs/copy";
import { getPublishedToolCatalog, getPublishedToolCatalogs } from "@/lib/tool-catalogs/data";

export const dynamicParams = false;

const CATALOG_LABELS: Record<string, string> = Object.fromEntries(
  TOOL_CATALOG_SLUGS.map((slug) => [slug, getToolCatalogMeta(slug)?.label ?? slug]),
);

const CATALOG_ICONS: Record<ToolCatalogSlug, SketchIcon> = {
  "dns-tools": Globe,
  "domain-tools": Bookmark,
  "developer-tools": Code2,
  "hosting-cloud-tools": Server,
  "storage-tools": HardDrive,
  "saas-tools": ChartColumn,
  "kdp-tools": BookOpen,
  "publisher-tools": Network,
  "productivity-tools": Keyboard,
};

const CATALOG_SIDEBAR_ICONS: Record<string, ReactNode> = Object.fromEntries(
  TOOL_CATALOG_SLUGS.map((slug) => {
    const Icon = CATALOG_ICONS[slug];
    return [
      slug,
      <Icon
        aria-hidden
        className="size-4 shrink-0 text-muted transition-colors group-hover:text-accent-text"
        key={slug}
        strokeWidth={1.75}
      />,
    ];
  }),
);

export async function generateStaticParams() {
  const catalogs = await getPublishedToolCatalogs();
  return catalogs.map((catalog) => ({ slug: catalog.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isToolCatalogSlug(slug)) {
    return { title: "Not found", robots: { index: false } };
  }
  const state = await getPublicationState(`/${slug}`);
  return registryPageMetadata(state, toolCatalogPageCopy(slug));
}

export default async function ToolCatalogPage({ params }: Props) {
  const { slug } = await params;
  if (!isToolCatalogSlug(slug)) notFound();

  const [state, catalog] = await Promise.all([
    getPublicationState(`/${slug}`),
    getPublishedToolCatalog(slug),
  ]);
  if (state.kind !== "exact" || !catalog) notFound();

  const copy = toolCatalogPageCopy(slug);
  const updated = updatedDate(state, catalog.updatedAt);
  const Icon = CATALOG_ICONS[slug];
  const countText = `${catalog.toolCount} ${catalog.toolCount === 1 ? "tool" : "tools"}`;
  const crumbs = [{ label: catalog.label, href: `/${slug}` }];

  const structuredData = pageStructuredData(state, copy, {
    updated,
    crumbs,
    extra: {
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: catalog.tools.length,
        itemListElement: catalog.tools.map((tool, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: tool.name,
          url: absoluteUrl(`/${tool.slug}`),
        })),
      },
    },
  });

  return (
    <Page width="full">
      <RegistryJsonLd data={structuredData} />
      <PageHeader
        above={<Breadcrumbs items={[{ label: "Home", href: "/" }, { label: catalog.label }]} />}
        art={catalog.artSvg ?? undefined}
        below={<PageMeta items={[countText]} updated={updated} />}
        description={catalog.description}
        icon={<Icon aria-hidden strokeWidth={2} />}
        title={<MarkedTitle title={copy.h1} />}
      />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 border-t border-line pt-8 lg:grid-cols-[minmax(0,1fr)_220px] lg:gap-10">
        <div className="min-w-0">
          <ToolCatalogGrid catalogLabel={catalog.label} tools={catalog.tools} />
        </div>
        <aside className="lg:sticky lg:top-8 lg:self-start">
          <RelatedPages
            icons={CATALOG_SIDEBAR_ICONS}
            labels={CATALOG_LABELS}
            slugs={catalog.otherCatalogSlugs}
            title="Other tool catalogs"
          />
        </aside>
      </div>
    </Page>
  );
}
