import { Image } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { pixelsToPrintSizeCalculatorCopy } from "./copy";
import { PixelsToPrintClient } from "./pixels-to-print-size-calculator-client";

const path = "/pixels-to-print-size-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, pixelsToPrintSizeCalculatorCopy());
}

export default async function PixelsToPrintSizeCalculatorPage() {
  const state = await requirePageState(path);
  const copy = pixelsToPrintSizeCalculatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Pixels to print size calculator", href: path }],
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
            description="Pixels to inches, cm and mm at any DPI, or the pixels a print size needs, with a sharpness check for common KDP trims."
            icon={<Image strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "kdp-image-dpi-checker",
            "kdp-book-setup-calculator",
            "kdp-pdf-preflight-checker",
            "isbn-barcode-generator",
          ]}
        />
      }
    >
      <PixelsToPrintClient />
    </ToolPage>
  );
}
