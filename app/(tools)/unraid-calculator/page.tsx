import { Server } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { unraidCalculatorCopy } from "./copy";
import { UnraidCalculatorClient } from "./unraid-calculator-client";

const path = "/unraid-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, unraidCalculatorCopy());
}

export default async function UnraidCalculatorPage() {
  const state = await requirePageState(path);
  const copy = unraidCalculatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Unraid calculator", href: path }],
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
            description="Plan a mixed-drive Unraid array with no, single or dual parity, and check whether a bigger disk fits or needs a parity swap first."
            icon={<Server strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "raid-calculator",
            "shr-calculator",
            "storage-layout-advisor",
            "snapraid-mergerfs-planner",
            "backup-321-calculator",
          ]}
        />
      }
    >
      <UnraidCalculatorClient />
    </ToolPage>
  );
}
