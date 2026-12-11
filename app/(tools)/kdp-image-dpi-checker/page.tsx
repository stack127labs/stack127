import { Images } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { kdpImageDpiCheckerCopy } from "./copy";
import { KdpImageDpiClient } from "./kdp-image-dpi-checker-client";

const path = "/kdp-image-dpi-checker";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, kdpImageDpiCheckerCopy());
}

export default async function KdpImageDpiCheckerPage() {
  const state = await requirePageState(path);
  const copy = kdpImageDpiCheckerCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "KDP image DPI checker", href: path }],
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
            description="Check a whole folder of covers, maps and illustrations against your KDP page size. Real print DPI for each file, checked in your browser."
            icon={<Images strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "pixels-to-print-size-calculator",
            "kdp-pdf-preflight-checker",
            "kdp-book-setup-calculator",
            "isbn-barcode-generator",
          ]}
        />
      }
    >
      <KdpImageDpiClient />
    </ToolPage>
  );
}
