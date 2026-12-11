import { FolderSync } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import { Backup321CalculatorClient } from "./backup-321-calculator-client";
import Article from "./content/article.mdx";
import { backup321CalculatorCopy } from "./copy";

const path = "/backup-321-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, backup321CalculatorCopy());
}

export default async function Backup321CalculatorPage() {
  const state = await requirePageState(path);
  const copy = backup321CalculatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "3-2-1 backup calculator", href: path }],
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
            description="Size copy 1 (source), copy 2 (local NAS) and copy 3 (off-site) with growth, retention and churn, plus optional RPO and RTO restore checks."
            icon={<FolderSync strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "restic-retention-simulator",
            "storage-growth-planner",
            "rsync-filter-tester",
            "shr-calculator",
            "unraid-calculator",
          ]}
        />
      }
    >
      <Backup321CalculatorClient />
    </ToolPage>
  );
}
