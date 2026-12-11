import { Users } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { customerChurnCalculatorCopy } from "./copy";
import { CustomerChurnCalculatorClient } from "./customer-churn-calculator-client";

const path = "/customer-churn-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, customerChurnCalculatorCopy());
}

export default async function CustomerChurnCalculatorPage() {
  const state = await requirePageState(path);
  const copy = customerChurnCalculatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Customer churn calculator", href: path }],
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
            description="Logo churn, gross and net MRR churn, yearly rates and a 12-month decay curve from one month of customer and revenue numbers."
            icon={<Users strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "churn-rate-converter",
            "net-revenue-retention-calculator",
            "customer-lifetime-value-calculator",
            "mrr-waterfall-calculator",
            "saas-metrics-calculator",
          ]}
        />
      }
    >
      <CustomerChurnCalculatorClient />
    </ToolPage>
  );
}
