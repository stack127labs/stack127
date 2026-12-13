import { notFound } from "next/navigation";
import { siteSpotSelfHostAppsArt } from "@/art/site--spot-self-host-apps";
import { Server } from "@/components/icons";
import { Page, PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { SelfHostCategoryGrid } from "@/components/self-host-apps/category-grid";
import { SelfHostDirectoryBrowser } from "@/components/self-host-apps/directory-browser";
import { Breadcrumbs, PageMeta } from "@/components/ui/page-parts";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import { getPublishedSelfHostCategories, getSelfHostAppCatalog } from "@/lib/self-host-apps/data";
import {
  defaultSelfHostAppsSearchParams,
  formatCategoryInSentence,
  selectSelfHostApps,
} from "@/lib/self-host-apps/search";
import { selfHostAppsCrumb, selfHostCategoryCopy } from "../../copy";

const numberFormat = new Intl.NumberFormat("en-US");

type Props = { params: Promise<{ category: string }> };

export async function generateStaticParams() {
  const categories = await getPublishedSelfHostCategories();
  return categories.map((cat) => ({ category: cat.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Props) {
  const { category } = await params;
  const [state, categories] = await Promise.all([
    getPublicationState(`/self-host-apps/categories/${category}`),
    getPublishedSelfHostCategories(),
  ]);
  const current = categories.find((cat) => cat.slug === category);
  if (!current) return { title: "Not found", robots: { index: false } };
  return registryPageMetadata(state, selfHostCategoryCopy(current.name, current.count));
}

export default async function SelfHostCategoryPage({ params }: Props) {
  const { category } = await params;
  const route = `/self-host-apps/categories/${category}`;
  const [state, catalog, publishedCategories] = await Promise.all([
    requirePageState(route),
    getSelfHostAppCatalog(),
    getPublishedSelfHostCategories(),
  ]);

  const current = publishedCategories.find((cat) => cat.slug === category);
  if (!current) notFound();

  const copy = selfHostCategoryCopy(current.name, current.count);
  const updated = updatedDate(state, catalog.updatedAt);
  const referenceDate = catalog.updatedAt ?? new Date().toISOString();
  const initial = selectSelfHostApps(
    catalog.apps,
    defaultSelfHostAppsSearchParams(category),
    referenceDate,
  );

  const structuredData = pageStructuredData(state, copy, {
    updated,
    crumbs: [selfHostAppsCrumb, { label: current.name, href: route }],
  });

  const publishedCategorySlugs = publishedCategories.map((cat) => cat.slug);

  return (
    <Page width="full">
      <RegistryJsonLd data={structuredData} />
      <PageHeader
        above={
          <Breadcrumbs
            items={[{ label: "Self-host apps", href: "/self-host-apps" }, { label: current.name }]}
          />
        }
        art={siteSpotSelfHostAppsArt}
        below={
          <PageMeta
            items={[<span key="apps">{numberFormat.format(initial.total)} apps</span>]}
            updated={updated}
          />
        }
        description={`Compare self-hosted ${formatCategoryInSentence(current.name)} tools by RAM ceiling, Docker and homelab installs, development activity, and software license.`}
        icon={<Server aria-hidden strokeWidth={2.2} />}
        title={<MarkedTitle title={copy.h1} />}
      />

      <SelfHostDirectoryBrowser
        categoryName={current.name}
        initial={initial}
        key={category}
        lockedCategory={category}
        publishedCategories={publishedCategorySlugs}
        route={route}
      />

      <SelfHostCategoryGrid
        categories={publishedCategories}
        currentSlug={category}
        totalApps={catalog.apps.length}
      />
    </Page>
  );
}
