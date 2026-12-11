import { PiggyBank } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { customerLifetimeValueCopy } from "./copy";
import { CustomerLifetimeValueCalculatorClient } from "./customer-lifetime-value-calculator-client";

const path = "/customer-lifetime-value-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, customerLifetimeValueCopy());
}

export default async function CustomerLifetimeValueCalculatorPage() {
  const state = await requirePageState(path);
  const copy = customerLifetimeValueCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Customer lifetime value calculator", href: path }],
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
            description="Gross-profit LTV, revenue LTV, average lifespan and how much of that value you actually collect in the first one, two and three years."
            icon={<PiggyBank strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "ltv-cac-calculator",
            "customer-acquisition-cost-calculator",
            "customer-churn-calculator",
            "churn-rate-converter",
            "saas-gross-margin-calculator",
          ]}
        />
      }
    >
      <CustomerLifetimeValueCalculatorClient />
    </ToolPage>
  );
}
