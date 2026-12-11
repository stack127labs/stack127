import { LayoutDashboard } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { saasMetricsCopy } from "./copy";
import { SaasMetricsCalculatorClient } from "./saas-metrics-calculator-client";

const path = "/saas-metrics-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, saasMetricsCopy());
}

export default async function SaasMetricsCalculatorPage() {
  const state = await requirePageState(path);
  const copy = saasMetricsCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "SaaS metrics calculator", href: path }],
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
            description="ARR, ARPA, ARPU, NRR, GRR, churn, LTV:CAC and payback from one month of numbers, with benchmarks and a board-ready summary."
            icon={<LayoutDashboard strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "mrr-calculator",
            "net-revenue-retention-calculator",
            "ltv-cac-calculator",
            "customer-churn-calculator",
            "startup-runway-calculator",
          ]}
        />
      }
    >
      <SaasMetricsCalculatorClient />
    </ToolPage>
  );
}
