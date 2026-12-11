import { PencilRuler } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { kdpBookSetupCalculatorCopy } from "./copy";
import { KdpBookSetupClient } from "./kdp-book-setup-calculator-client";

const path = "/kdp-book-setup-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, kdpBookSetupCalculatorCopy());
}

export default async function KdpBookSetupCalculatorPage() {
  const state = await requirePageState(path);
  const copy = kdpBookSetupCalculatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "KDP book setup calculator", href: path }],
    extra: { applicationCategory: "DesignApplication", operatingSystem: "Any" },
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
            description="Full-wrap cover size, spine width, gutter and margins for any KDP trim, paper and page count, drawn to scale with the barcode area marked."
            icon={<PencilRuler strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "kdp-page-count-estimator",
            "kdp-pdf-preflight-checker",
            "pixels-to-print-size-calculator",
            "isbn-barcode-generator",
            "kdp-royalty-calculator",
          ]}
        />
      }
    >
      <KdpBookSetupClient />
    </ToolPage>
  );
}
