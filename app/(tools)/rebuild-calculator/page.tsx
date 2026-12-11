import { Clock } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { rebuildCalculatorCopy } from "./copy";
import { RebuildCalculatorClient } from "./rebuild-calculator-client";

const path = "/rebuild-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, rebuildCalculatorCopy());
}

export default async function RebuildCalculatorPage() {
  const state = await requirePageState(path);
  const copy = rebuildCalculatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "RAID rebuild calculator", href: path }],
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
            description="Estimate the degraded window, the data read during a rebuild, and the chance of an unrecoverable read error for RAID 1, 5, 6 and 10."
            icon={<Clock strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "drive-reliability",
            "storage-layout-advisor",
            "storage-growth-planner",
            "restic-retention-simulator",
          ]}
        />
      }
    >
      <RebuildCalculatorClient />
    </ToolPage>
  );
}
