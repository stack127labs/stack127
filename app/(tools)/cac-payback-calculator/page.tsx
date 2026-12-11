import { Clock } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import { CacPaybackCalculatorClient } from "./cac-payback-calculator-client";
import Article from "./content/article.mdx";
import { cacPaybackCopy } from "./copy";

const path = "/cac-payback-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, cacPaybackCopy());
}

export default async function CacPaybackCalculatorPage() {
  const state = await requirePageState(path);
  const copy = cacPaybackCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "CAC payback calculator", href: path }],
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
            description="Months to earn back CAC on gross margin, with churn, and on revenue alone, plus the cash recovery curve per customer."
            icon={<Clock strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "customer-acquisition-cost-calculator",
            "ltv-cac-calculator",
            "customer-lifetime-value-calculator",
            "saas-gross-margin-calculator",
            "saas-metrics-calculator",
          ]}
        />
      }
    >
      <CacPaybackCalculatorClient />
    </ToolPage>
  );
}
