import { Search } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { kdpMetadataCheckerCopy } from "./copy";
import { KdpMetadataCheckerClient } from "./kdp-metadata-checker-client";

const path = "/kdp-metadata-checker";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, kdpMetadataCheckerCopy());
}

export default async function KdpMetadataCheckerPage() {
  const state = await requirePageState(path);
  const copy = kdpMetadataCheckerCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "KDP metadata checker", href: path }],
    extra: { applicationCategory: "BusinessApplication", operatingSystem: "Any" },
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
            description="Analyze your book title and subtitle, then check keywords and description against KDP's metadata rules before you hit Publish."
            icon={<Search strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "kdp-backend-keywords-builder",
            "kdp-book-description-formatter",
            "isbn-barcode-generator",
            "kdp-book-setup-calculator",
            "kdp-royalty-calculator",
          ]}
        />
      }
    >
      <KdpMetadataCheckerClient />
    </ToolPage>
  );
}
