import { Sprout } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import { ArrCalculatorClient } from "./arr-calculator-client";
import Article from "./content/article.mdx";
import { arrCalculatorCopy } from "./copy";

const path = "/arr-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, arrCalculatorCopy());
}

export default async function ArrCalculatorPage() {
  const state = await requirePageState(path);
  const copy = arrCalculatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "ARR calculator", href: path }],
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
            description="Turn MRR or multi-year contracts into ARR, project the next 12 months at your net growth rate, and see when you cross your next ARR milestone."
            icon={<Sprout strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "mrr-calculator",
            "mrr-goal-calculator",
            "net-revenue-retention-calculator",
            "saas-metrics-calculator",
            "startup-runway-calculator",
          ]}
        />
      }
    >
      <ArrCalculatorClient />
    </ToolPage>
  );
}
