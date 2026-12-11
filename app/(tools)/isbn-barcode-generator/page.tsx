import { LayoutGrid } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { isbnBarcodeGeneratorCopy } from "./copy";
import { IsbnBarcodeGeneratorClient } from "./isbn-barcode-generator-client";

const path = "/isbn-barcode-generator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, isbnBarcodeGeneratorCopy());
}

export default async function IsbnBarcodeGeneratorPage() {
  const state = await requirePageState(path);
  const copy = isbnBarcodeGeneratorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "ISBN barcode generator", href: path }],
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
            description="Turn an ISBN and a price into an EAN-13 barcode with its 5-digit add-on, checked digit by digit and sized to fit KDP's back-cover box."
            icon={<LayoutGrid strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "kdp-book-setup-calculator",
            "kdp-pdf-preflight-checker",
            "kdp-image-dpi-checker",
            "kdp-metadata-checker",
            "kdp-royalty-calculator",
          ]}
        />
      }
    >
      <IsbnBarcodeGeneratorClient />
    </ToolPage>
  );
}
