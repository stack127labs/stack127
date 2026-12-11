import { SquareStack } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { seriesReadThroughCopy } from "./copy";
import { SeriesReadThroughCalculatorClient } from "./series-read-through-calculator-client";

const path = "/series-read-through-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, seriesReadThroughCopy());
}

export default async function SeriesReadThroughCalculatorPage() {
  const state = await requirePageState(path);
  const copy = seriesReadThroughCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Series read-through calculator", href: path }],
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
            description="Add each book's sales and KU pages to see read-through, what one Book 1 reader is really worth across the series, and the most you can pay to win one."
            icon={<SquareStack strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "kdp-break-even-acos-calculator",
            "kindle-unlimited-kenp-earnings-calculator",
            "kdp-royalty-calculator",
            "kdp-payment-date-calculator",
          ]}
        />
      }
    >
      <SeriesReadThroughCalculatorClient />
    </ToolPage>
  );
}
