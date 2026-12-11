import { SquareStack } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { snapraidMergerfsPlannerCopy } from "./copy";
import { SnapraidMergerfsPlannerClient } from "./snapraid-mergerfs-planner-client";

const path = "/snapraid-mergerfs-planner";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, snapraidMergerfsPlannerCopy());
}

export default async function SnapraidMergerfsPlannerPage() {
  const state = await requirePageState(path);
  const copy = snapraidMergerfsPlannerCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "SnapRAID and mergerfs planner", href: path }],
    extra: { applicationCategory: "UtilitiesApplication", operatingSystem: "Any" },
  });

  return (
    <ToolPage
      article={
        <Prose>
          <Article />
        </Prose>
      }
      header={
        <>
          <RegistryJsonLd data={structuredData} />
          <PageHeader
            description="Plan mixed data and parity disks, check the SnapRAID safety rules, and copy a ready snapraid.conf and mergerfs fstab entry."
            icon={<SquareStack strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "unraid-calculator",
            "shr-calculator",
            "storage-layout-advisor",
            "rsync-filter-tester",
            "backup-321-calculator",
          ]}
        />
      }
    >
      <SnapraidMergerfsPlannerClient />
    </ToolPage>
  );
}
