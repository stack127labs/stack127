import { Clock } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import { ChurnRateConverterClient } from "./churn-rate-converter-client";
import Article from "./content/article.mdx";
import { churnRateConverterCopy } from "./copy";

const path = "/churn-rate-converter";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, churnRateConverterCopy());
}

export default async function ChurnRateConverterPage() {
  const state = await requirePageState(path);
  const copy = churnRateConverterCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Churn rate converter", href: path }],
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
            description="Compounded monthly, quarterly and annual churn, the error in the quick ×12 guess, lifespan, half-life and a cohort of 100 over three years."
            icon={<Clock strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "customer-churn-calculator",
            "net-revenue-retention-calculator",
            "customer-lifetime-value-calculator",
            "saas-metrics-calculator",
          ]}
        />
      }
    >
      <ChurnRateConverterClient />
    </ToolPage>
  );
}
