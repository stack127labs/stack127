import { HardDrive } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { shrCalculatorCopy } from "./copy";
import { ShrCalculatorClient } from "./shr-calculator-client";

const path = "/shr-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, shrCalculatorCopy());
}

export default async function ShrCalculatorPage() {
  const state = await requirePageState(path);
  const copy = shrCalculatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "SHR calculator", href: path }],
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
            description="Model mixed drives in SHR-1 or SHR-2 with the real RAID slices, the 10 GB per drive DSM reserve, and stranded space called out."
            icon={<HardDrive strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "raid-calculator",
            "unraid-calculator",
            "storage-layout-advisor",
            "rebuild-calculator",
            "backup-321-calculator",
          ]}
        />
      }
    >
      <ShrCalculatorClient />
    </ToolPage>
  );
}
