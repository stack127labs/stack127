import { WalletCards } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import { AdRevenueCalculator } from "./ad-revenue-calculator";
import Article from "./content/article.mdx";
import { revenueCopy } from "./copy";

const path = "/ad-revenue-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, revenueCopy());
}

export default async function AdRevenueCalculatorPage() {
  const state = await requirePageState(path);
  const copy = revenueCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Ad revenue calculator", href: path }],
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
            description="Estimate monthly and yearly display ad earnings, convert CPM to RPM, or calculate your real RPM from traffic and revenue."
            icon={<WalletCards strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "ad-network-requirements-checker",
            "ad-network-checker",
            "ad-networks",
            "ad-networks/niches",
          ]}
        />
      }
    >
      <AdRevenueCalculator />
    </ToolPage>
  );
}
