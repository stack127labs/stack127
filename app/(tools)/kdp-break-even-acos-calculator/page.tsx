import { Gauge } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { kdpBreakEvenAcosCopy } from "./copy";
import { KdpBreakEvenAcosCalculatorClient } from "./kdp-break-even-acos-calculator-client";

const path = "/kdp-break-even-acos-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, kdpBreakEvenAcosCopy());
}

export default async function KdpBreakEvenAcosCalculatorPage() {
  const state = await requirePageState(path);
  const copy = kdpBreakEvenAcosCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "KDP break-even ACoS calculator", href: path }],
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
            description="Turn your book's price and royalty into a break-even ACoS, a target ACoS for the profit you want, and the most you can bid per click at each conversion rate."
            icon={<Gauge strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "kdp-royalty-calculator",
            "series-read-through-calculator",
            "kindle-unlimited-kenp-earnings-calculator",
            "kdp-metadata-checker",
            "kdp-backend-keywords-builder",
          ]}
        />
      }
    >
      <KdpBreakEvenAcosCalculatorClient />
    </ToolPage>
  );
}
