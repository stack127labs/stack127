import { CalendarDays } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { startupRunwayCopy } from "./copy";
import { StartupRunwayCalculatorClient } from "./startup-runway-calculator-client";

const path = "/startup-runway-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, startupRunwayCopy());
}

export default async function StartupRunwayCalculatorPage() {
  const state = await requirePageState(path);
  const copy = startupRunwayCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Startup runway calculator", href: path }],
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
            description="Months of cash left, your zero-cash month or Default Alive, burn multiple, and a 0% growth stress test, with hires and raises planned in."
            icon={<CalendarDays strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "break-even-mrr-calculator",
            "mrr-goal-calculator",
            "saas-metrics-calculator",
            "cac-payback-calculator",
            "mrr-calculator",
          ]}
        />
      }
    >
      <StartupRunwayCalculatorClient />
    </ToolPage>
  );
}
