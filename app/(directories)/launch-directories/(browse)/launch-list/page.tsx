import { notFound } from "next/navigation";
import { Bookmark } from "@/components/icons";
import { LaunchListView } from "@/components/launch-directories/launch-list-view";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { Breadcrumbs } from "@/components/ui/page-parts";
import { getLaunchDirectoryCatalog } from "@/lib/launch-directories/data";
import {
  filterDirectoriesForGroup,
  findLaunchCollection,
  LAUNCH_BASE_PATH,
  LAUNCH_LIST_PATH,
} from "@/lib/launch-directories/groups";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState } from "@/lib/pages/registry";
import { launchDirectoriesCrumb, launchListCopy } from "../../copy";

export async function generateMetadata() {
  const [state, catalog] = await Promise.all([
    getPublicationState(LAUNCH_LIST_PATH),
    getLaunchDirectoryCatalog(),
  ]);
  return registryPageMetadata(state, launchListCopy(catalog.directories.length));
}

export default async function LaunchListPage() {
  const [state, catalog] = await Promise.all([
    getPublicationState(LAUNCH_LIST_PATH),
    getLaunchDirectoryCatalog(),
  ]);
  if (state.kind === "missing") notFound();

  const copy = launchListCopy(catalog.directories.length);
  const updated = updatedDate(state, catalog.updatedAt);
  const structuredData = pageStructuredData(state, copy, {
    updated,
    crumbs: [launchDirectoriesCrumb, { label: "My Launch List", href: LAUNCH_LIST_PATH }],
  });

  const freeDofollow = findLaunchCollection("free-dofollow");
  const starterSlugs = freeDofollow
    ? filterDirectoriesForGroup(catalog.directories, freeDofollow)
        .slice(0, 8)
        .map((dir) => dir.slug)
    : [];

  return (
    <>
      <RegistryJsonLd data={structuredData} />
      <PageHeader
        above={
          <Breadcrumbs
            items={[
              { label: "Launch directories", href: LAUNCH_BASE_PATH },
              { label: "My Launch List" },
            ]}
          />
        }
        description="Open submit links, check off what you applied to, copy the full list, or hand the list and instructions to an AI agent."
        icon={<Bookmark aria-hidden strokeWidth={2.2} />}
        title={<MarkedTitle title={copy.h1} />}
      />

      <LaunchListView directories={catalog.directories} starterSlugs={starterSlugs} />
    </>
  );
}
