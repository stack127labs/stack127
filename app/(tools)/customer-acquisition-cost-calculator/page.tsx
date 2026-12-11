import { Users } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { customerAcquisitionCostCopy } from "./copy";
import { CustomerAcquisitionCostCalculatorClient } from "./customer-acquisition-cost-calculator-client";

const path = "/customer-acquisition-cost-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, customerAcquisitionCostCopy());
}

export default async function CustomerAcquisitionCostCalculatorPage() {
  const state = await requirePageState(path);
  const copy = customerAcquisitionCostCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "CAC calculator", href: path }],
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
            description="Blended CAC, paid-only CAC and where every acquisition dollar goes, split across ads, salaries, agencies and tools."
            icon={<Users strokeWidth={2.2} />}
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
            "saas-metrics-calculator",
            "free-trial-conversion-calculator",
          ]}
        />
      }
    >
      <CustomerAcquisitionCostCalculatorClient />
    </ToolPage>
  );
}
