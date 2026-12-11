import { Gauge } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { ltvCacCopy } from "./copy";
import { LtvCacCalculatorClient } from "./ltv-cac-calculator-client";

const path = "/ltv-cac-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, ltvCacCopy());
}

export default async function LtvCacCalculatorPage() {
  const state = await requirePageState(path);
  const copy = ltvCacCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "LTV:CAC calculator", href: path }],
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
            description="Your LTV:CAC ratio, payback months, profit per customer and a churn × CAC grid that shows how fast the ratio moves."
            icon={<Gauge strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "customer-lifetime-value-calculator",
            "customer-acquisition-cost-calculator",
            "cac-payback-calculator",
            "saas-metrics-calculator",
            "customer-churn-calculator",
          ]}
        />
      }
    >
      <LtvCacCalculatorClient />
    </ToolPage>
  );
}
