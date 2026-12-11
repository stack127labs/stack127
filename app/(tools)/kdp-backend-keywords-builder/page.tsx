import { ListFilter } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { kdpBackendKeywordsBuilderCopy } from "./copy";
import { KdpBackendKeywordsBuilderClient } from "./kdp-backend-keywords-builder-client";

const path = "/kdp-backend-keywords-builder";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, kdpBackendKeywordsBuilderCopy());
}

export default async function KdpBackendKeywordsBuilderPage() {
  const state = await requirePageState(path);
  const copy = kdpBackendKeywordsBuilderCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "KDP backend keywords builder", href: path }],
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
            description="Turn messy keyword research into 7 ready-to-paste KDP boxes, with words already in your title and risky terms taken out."
            icon={<ListFilter strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "kdp-metadata-checker",
            "kdp-book-description-formatter",
            "kdp-break-even-acos-calculator",
            "kdp-royalty-calculator",
            "series-read-through-calculator",
          ]}
        />
      }
    >
      <KdpBackendKeywordsBuilderClient />
    </ToolPage>
  );
}
