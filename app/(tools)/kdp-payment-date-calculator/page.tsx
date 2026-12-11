import { CalendarDays } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { kdpPaymentDateCopy } from "./copy";
import { KdpPaymentDateCalculatorClient } from "./kdp-payment-date-calculator-client";

const path = "/kdp-payment-date-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, kdpPaymentDateCopy());
}

export default async function KdpPaymentDateCalculatorPage() {
  const state = await requirePageState(path);
  const copy = kdpPaymentDateCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "KDP payment date calculator", href: path }],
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
            description="Pick a sales month and payout method to see the day KDP pays you, the full 12-month payday schedule, and a calendar file with every payday."
            icon={<CalendarDays strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "kdp-royalty-calculator",
            "kindle-unlimited-kenp-earnings-calculator",
            "series-read-through-calculator",
            "kdp-break-even-acos-calculator",
          ]}
        />
      }
    >
      <KdpPaymentDateCalculatorClient />
    </ToolPage>
  );
}
