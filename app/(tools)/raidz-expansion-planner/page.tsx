import { SquareStack } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { raidzExpansionPlannerCopy } from "./copy";
import { RaidzExpansionPlannerClient } from "./raidz-expansion-planner-client";

const path = "/raidz-expansion-planner";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, raidzExpansionPlannerCopy());
}

export default async function RaidzExpansionPlannerPage() {
  const state = await requirePageState(path);
  const copy = raidzExpansionPlannerCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "RAIDZ expansion planner", href: path }],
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
            description="Immediate and post-rewrite capacity for each disk you add to a RAIDZ1, RAIDZ2 or RAIDZ3 vdev, with the old-block geometry gap shown step by step."
            icon={<SquareStack strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "zfs-capacity-calculator",
            "zfs-padding-calculator",
            "storage-growth-planner",
            "raid-calculator",
          ]}
        />
      }
    >
      <RaidzExpansionPlannerClient />
    </ToolPage>
  );
}
