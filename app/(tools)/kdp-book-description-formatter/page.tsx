import { FileText } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { kdpBookDescriptionFormatterCopy } from "./copy";
import { KdpBookDescriptionFormatterClient } from "./kdp-book-description-formatter-client";

const path = "/kdp-book-description-formatter";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, kdpBookDescriptionFormatterCopy());
}

export default async function KdpBookDescriptionFormatterPage() {
  const state = await requirePageState(path);
  const copy = kdpBookDescriptionFormatterCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "KDP book description formatter", href: path }],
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
            description="Write your blurb with bold, headings and lists, strip anything KDP won't accept, and see where Amazon's Read more fold cuts it."
            icon={<FileText strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "kdp-metadata-checker",
            "kdp-backend-keywords-builder",
            "kdp-royalty-calculator",
            "kdp-book-setup-calculator",
          ]}
        />
      }
    >
      <KdpBookDescriptionFormatterClient />
    </ToolPage>
  );
}
