import { ChartColumn } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { mrrWaterfallCalculatorCopy } from "./copy";
import { MrrWaterfallCalculatorClient } from "./mrr-waterfall-calculator-client";

const path = "/mrr-waterfall-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, mrrWaterfallCalculatorCopy());
}

export default async function MrrWaterfallCalculatorPage() {
  const state = await requirePageState(path);
  const copy = mrrWaterfallCalculatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "MRR waterfall calculator", href: path }],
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
            description="Bridge starting MRR to ending MRR through new, expansion, reactivation, contraction and churn, with quick ratio, net new MRR and retention."
            icon={<ChartColumn strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "mrr-calculator",
            "net-revenue-retention-calculator",
            "customer-churn-calculator",
            "saas-metrics-calculator",
            "mrr-goal-calculator",
          ]}
        />
      }
    >
      <MrrWaterfallCalculatorClient />
    </ToolPage>
  );
}
