import { Sprout } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { freeTrialConversionCalculatorCopy } from "./copy";
import { FreeTrialConversionCalculatorClient } from "./free-trial-conversion-calculator-client";

const path = "/free-trial-conversion-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, freeTrialConversionCalculatorCopy());
}

export default async function FreeTrialConversionCalculatorPage() {
  const state = await requirePageState(path);
  const copy = freeTrialConversionCalculatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Free trial conversion calculator", href: path }],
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
            description="Trial-to-paid conversion from mature cohorts, a 95% range, model benchmarks and the monthly value of a 2-point lift."
            icon={<Sprout strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "customer-acquisition-cost-calculator",
            "cac-payback-calculator",
            "mrr-goal-calculator",
            "customer-churn-calculator",
            "saas-metrics-calculator",
          ]}
        />
      }
    >
      <FreeTrialConversionCalculatorClient />
    </ToolPage>
  );
}
