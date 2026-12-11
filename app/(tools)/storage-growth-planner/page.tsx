import { ChartColumn } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { storageGrowthPlannerCopy } from "./copy";
import { StorageGrowthPlannerClient } from "./storage-growth-planner-client";

const path = "/storage-growth-planner";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, storageGrowthPlannerCopy());
}

export default async function StorageGrowthPlannerPage() {
  const state = await requirePageState(path);
  const copy = storageGrowthPlannerCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Storage growth planner", href: path }],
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
            description="Project data growth against your array's safe capacity, then add drive, power and backup costs to see the real price per TB."
            icon={<ChartColumn strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "storage-layout-advisor",
            "rebuild-calculator",
            "drive-reliability",
            "self-hosted-app-resource-planner",
          ]}
        />
      }
    >
      <StorageGrowthPlannerClient />
    </ToolPage>
  );
}
