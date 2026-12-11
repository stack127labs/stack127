import { WalletCards } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { kdpRoyaltyCalculatorCopy } from "./copy";
import { KdpRoyaltyCalculatorClient } from "./kdp-royalty-calculator-client";

const path = "/kdp-royalty-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, kdpRoyaltyCalculatorCopy());
}

export default async function KdpRoyaltyCalculatorPage() {
  const state = await requirePageState(path);
  const copy = kdpRoyaltyCalculatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "KDP royalty calculator", href: path }],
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
            description="Work out your KDP royalty per sale for paperback, hardcover or eBook, see the minimum list price KDP allows, and solve the price for the royalty you want."
            icon={<WalletCards strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "kdp-break-even-acos-calculator",
            "kdp-page-count-estimator",
            "kdp-book-setup-calculator",
            "kindle-unlimited-kenp-earnings-calculator",
            "kdp-payment-date-calculator",
          ]}
        />
      }
    >
      <KdpRoyaltyCalculatorClient />
    </ToolPage>
  );
}
