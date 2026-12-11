import { Trophy } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { mrrGoalCalculatorCopy } from "./copy";
import { MrrGoalCalculatorClient } from "./mrr-goal-calculator-client";

const path = "/mrr-goal-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, mrrGoalCalculatorCopy());
}

export default async function MrrGoalCalculatorPage() {
  const state = await requirePageState(path);
  const copy = mrrGoalCalculatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "MRR goal calculator", href: path }],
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
            description="Find the month you hit your MRR goal, or the new customers you need each month, and the churn ceiling that quietly caps your growth."
            icon={<Trophy strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "mrr-calculator",
            "arr-calculator",
            "churn-rate-converter",
            "customer-churn-calculator",
            "break-even-mrr-calculator",
          ]}
        />
      }
    >
      <MrrGoalCalculatorClient />
    </ToolPage>
  );
}
