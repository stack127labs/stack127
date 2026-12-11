import { Gauge } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import { BreakEvenMrrCalculatorClient } from "./break-even-mrr-calculator-client";
import Article from "./content/article.mdx";
import { breakEvenMrrCalculatorCopy } from "./copy";

const path = "/break-even-mrr-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, breakEvenMrrCalculatorCopy());
}

export default async function BreakEvenMrrCalculatorPage() {
  const state = await requirePageState(path);
  const copy = breakEvenMrrCalculatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Break-even MRR calculator", href: path }],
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
            description="Find the MRR and paying customers you need to cover fixed costs, with and without a founder salary, and how far your current MRR is from it."
            icon={<Gauge strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "startup-runway-calculator",
            "saas-gross-margin-calculator",
            "mrr-goal-calculator",
            "mrr-calculator",
            "customer-acquisition-cost-calculator",
          ]}
        />
      }
    >
      <BreakEvenMrrCalculatorClient />
    </ToolPage>
  );
}
