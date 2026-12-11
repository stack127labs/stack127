import { PiggyBank } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import { AnnualPlanDiscountCalculatorClient } from "./annual-plan-discount-calculator-client";
import Article from "./content/article.mdx";
import { annualPlanDiscountCalculatorCopy } from "./copy";

const path = "/annual-plan-discount-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, annualPlanDiscountCalculatorCopy());
}

export default async function AnnualPlanDiscountCalculatorPage() {
  const state = await requirePageState(path);
  const copy = annualPlanDiscountCalculatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Annual plan discount calculator", href: path }],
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
            description="Check if your annual discount earns more than monthly billing after churn and Stripe or Paddle fees, and find the largest discount that still pays."
            icon={<PiggyBank strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "mrr-calculator",
            "customer-lifetime-value-calculator",
            "churn-rate-converter",
            "customer-churn-calculator",
            "saas-metrics-calculator",
          ]}
        />
      }
    >
      <AnnualPlanDiscountCalculatorClient />
    </ToolPage>
  );
}
