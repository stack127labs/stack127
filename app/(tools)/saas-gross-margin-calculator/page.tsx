import { PiggyBank } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { saasGrossMarginCalculatorCopy } from "./copy";
import { SaasGrossMarginCalculatorClient } from "./saas-gross-margin-calculator-client";

const path = "/saas-gross-margin-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, saasGrossMarginCalculatorCopy());
}

export default async function SaasGrossMarginCalculatorPage() {
  const state = await requirePageState(path);
  const copy = saasGrossMarginCalculatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "SaaS gross margin calculator", href: path }],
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
            description="Gross margin, gross profit and each cost of revenue line as a share of revenue, checked against classic and AI SaaS benchmarks."
            icon={<PiggyBank strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "customer-lifetime-value-calculator",
            "ltv-cac-calculator",
            "cac-payback-calculator",
            "break-even-mrr-calculator",
            "saas-metrics-calculator",
          ]}
        />
      }
    >
      <SaasGrossMarginCalculatorClient />
    </ToolPage>
  );
}
