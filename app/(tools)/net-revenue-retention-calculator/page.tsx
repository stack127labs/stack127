import { ArrowUpRight } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { netRevenueRetentionCalculatorCopy } from "./copy";
import { NetRevenueRetentionCalculatorClient } from "./net-revenue-retention-calculator-client";

const path = "/net-revenue-retention-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, netRevenueRetentionCalculatorCopy());
}

export default async function NetRevenueRetentionCalculatorPage() {
  const state = await requirePageState(path);
  const copy = netRevenueRetentionCalculatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Net revenue retention calculator", href: path }],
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
            description="NRR and GRR for any period, annualized, with a 12-month zero-new-sales curve and where existing revenue moved."
            icon={<ArrowUpRight strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "customer-churn-calculator",
            "mrr-waterfall-calculator",
            "churn-rate-converter",
            "saas-metrics-calculator",
            "customer-lifetime-value-calculator",
          ]}
        />
      }
    >
      <NetRevenueRetentionCalculatorClient />
    </ToolPage>
  );
}
