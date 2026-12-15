import { Scale } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { Placeholder } from "@/components/layout/placeholder";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { Breadcrumbs } from "@/components/ui/page-parts";
import { getLaunchDirectoryCatalog } from "@/lib/launch-directories/data";
import { LAUNCH_BASE_PATH, LAUNCH_COMPARE_PATH } from "@/lib/launch-directories/groups";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import { launchCompareCopy, launchDirectoriesCrumb } from "../../copy";

export async function generateMetadata() {
  const [state, catalog] = await Promise.all([
    getPublicationState(LAUNCH_COMPARE_PATH),
    getLaunchDirectoryCatalog(),
  ]);
  return registryPageMetadata(state, launchCompareCopy(catalog.directories.length));
}

export default async function LaunchComparePage() {
  const [state, catalog] = await Promise.all([
    requirePageState(LAUNCH_COMPARE_PATH),
    getLaunchDirectoryCatalog(),
  ]);

  const copy = launchCompareCopy(catalog.directories.length);
  const updated = updatedDate(state, catalog.updatedAt);
  const structuredData = pageStructuredData(state, copy, {
    updated,
    crumbs: [launchDirectoriesCrumb, { label: "Compare", href: LAUNCH_COMPARE_PATH }],
  });

  return (
    <>
      <RegistryJsonLd data={structuredData} />
      <PageHeader
        above={
          <Breadcrumbs
            items={[{ label: "Launch directories", href: LAUNCH_BASE_PATH }, { label: "Compare" }]}
          />
        }
        description="Compare launch directories side by side on pricing, link type, Domain Rating, and review waits."
        icon={<Scale aria-hidden strokeWidth={2.2} />}
        title={<MarkedTitle title={copy.h1} />}
      />

      <Placeholder label="Compare launch directories UI coming next" />
    </>
  );
}
