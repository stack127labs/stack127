import { BookOpen } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { kindleUnlimitedKenpCopy } from "./copy";
import { KindleUnlimitedKenpEarningsCalculatorClient } from "./kindle-unlimited-kenp-earnings-calculator-client";

const path = "/kindle-unlimited-kenp-earnings-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, kindleUnlimitedKenpCopy());
}

export default async function KindleUnlimitedKenpEarningsCalculatorPage() {
  const state = await requirePageState(path);
  const copy = kindleUnlimitedKenpCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Kindle Unlimited KENP calculator", href: path }],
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
            description="Turn KENP pages read into a Kindle Unlimited payout, with a low to high range and a check on whether a full KU read beats a direct eBook sale."
            icon={<BookOpen strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "kdp-royalty-calculator",
            "series-read-through-calculator",
            "kdp-payment-date-calculator",
            "kdp-break-even-acos-calculator",
          ]}
        />
      }
    >
      <KindleUnlimitedKenpEarningsCalculatorClient />
    </ToolPage>
  );
}
