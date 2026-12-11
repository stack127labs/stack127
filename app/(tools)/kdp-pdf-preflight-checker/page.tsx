import { FileText } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { kdpPdfPreflightCheckerCopy } from "./copy";
import { KdpPdfPreflightClient } from "./kdp-pdf-preflight-checker-client";

const path = "/kdp-pdf-preflight-checker";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, kdpPdfPreflightCheckerCopy());
}

export default async function KdpPdfPreflightCheckerPage() {
  const state = await requirePageState(path);
  const copy = kdpPdfPreflightCheckerCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "KDP PDF preflight checker", href: path }],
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
            description="Drop your interior or cover PDF and see every page size, bleed, font and image problem KDP would flag. The file stays in your browser."
            icon={<FileText strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "kdp-book-setup-calculator",
            "kdp-image-dpi-checker",
            "kdp-page-count-estimator",
            "pixels-to-print-size-calculator",
          ]}
        />
      }
    >
      <KdpPdfPreflightClient />
    </ToolPage>
  );
}
