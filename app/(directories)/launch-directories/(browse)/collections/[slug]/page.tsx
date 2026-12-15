import { notFound } from "next/navigation";
import { Megaphone } from "@/components/icons";
import { LaunchDirectoryBrowser } from "@/components/launch-directories/launch-directory-browser";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { Breadcrumbs, PageMeta } from "@/components/ui/page-parts";
import { getLaunchDirectoryCatalog } from "@/lib/launch-directories/data";
import {
  filterDirectoriesForGroup,
  findLaunchCollection,
  LAUNCH_BASE_PATH,
  LAUNCH_COLLECTIONS,
} from "@/lib/launch-directories/groups";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState } from "@/lib/pages/registry";
import { launchDirectoriesCrumb, launchGroupCopy } from "../../../copy";

const numberFormat = new Intl.NumberFormat("en-US");

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return LAUNCH_COLLECTIONS.map((group) => ({ slug: group.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const group = findLaunchCollection(slug);
  if (!group) return { title: "Not found", robots: { index: false } };
  const [state, catalog] = await Promise.all([
    getPublicationState(group.href),
    getLaunchDirectoryCatalog(),
  ]);
  const count = filterDirectoriesForGroup(catalog.directories, group).length;
  return registryPageMetadata(state, launchGroupCopy(group, count));
}

export default async function LaunchCollectionPage({ params }: Props) {
  const { slug } = await params;
  const group = findLaunchCollection(slug);
  if (!group) notFound();

  const [state, catalog] = await Promise.all([
    getPublicationState(group.href),
    getLaunchDirectoryCatalog(),
  ]);
  if (state.kind === "missing") notFound();

  const matching = filterDirectoriesForGroup(catalog.directories, group);
  const copy = launchGroupCopy(group, matching.length);
  const updated = updatedDate(state, catalog.updatedAt);

  const structuredData = pageStructuredData(state, copy, {
    updated,
    crumbs: [launchDirectoriesCrumb, { label: group.label, href: group.href }],
  });

  return (
    <>
      <RegistryJsonLd data={structuredData} />
      <PageHeader
        above={
          <Breadcrumbs
            items={[
              { label: "Launch directories", href: LAUNCH_BASE_PATH },
              { label: group.label },
            ]}
          />
        }
        below={
          <PageMeta
            items={[<span key="count">{numberFormat.format(matching.length)} directories</span>]}
            updated={updated}
          />
        }
        description={group.description}
        icon={<Megaphone aria-hidden strokeWidth={2.2} />}
        title={<MarkedTitle title={copy.h1} />}
      />

      <LaunchDirectoryBrowser
        directories={matching}
        key={group.slug}
        label={`${group.label} launch directories`}
        placeholder={`Search ${group.label.toLowerCase()}...`}
        route={group.href}
      />
    </>
  );
}
