import { WalletCards } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { mrrCalculatorCopy } from "./copy";
import { MrrCalculatorClient } from "./mrr-calculator-client";

const path = "/mrr-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, mrrCalculatorCopy());
}

export default async function MrrCalculatorPage() {
  const state = await requirePageState(path);
  const copy = mrrCalculatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "MRR calculator", href: path }],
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
            description="Turn monthly, quarterly and annual plans into one true MRR number, with ARR, ARPA, plan mix and progress toward your next MRR goal."
            icon={<WalletCards strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "arr-calculator",
            "mrr-waterfall-calculator",
            "mrr-goal-calculator",
            "saas-metrics-calculator",
            "annual-plan-discount-calculator",
          ]}
        />
      }
    >
      <MrrCalculatorClient />
    </ToolPage>
  );
}
