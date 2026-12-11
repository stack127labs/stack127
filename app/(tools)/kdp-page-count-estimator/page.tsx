import { BookOpen } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { kdpPageCountEstimatorCopy } from "./copy";
import { KdpPageCountClient } from "./kdp-page-count-estimator-client";

const path = "/kdp-page-count-estimator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, kdpPageCountEstimatorCopy());
}

export default async function KdpPageCountEstimatorPage() {
  const state = await requirePageState(path);
  const copy = kdpPageCountEstimatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "KDP page count estimator", href: path }],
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
            description="Word count in, print pages out, with spine width, KDP print cost and the cheapest trim size for your manuscript."
            icon={<BookOpen strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "kdp-book-setup-calculator",
            "kdp-royalty-calculator",
            "kdp-pdf-preflight-checker",
            "kdp-break-even-acos-calculator",
          ]}
        />
      }
    >
      <KdpPageCountClient />
    </ToolPage>
  );
}
