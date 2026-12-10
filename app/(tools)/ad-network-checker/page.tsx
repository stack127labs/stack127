import { Search } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { loadReportMetadata } from "@/lib/ad-networks/shared";
import { getStacking } from "@/lib/ad-networks/stats-charts";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { checkerCopy } from "./copy";
import { SiteChecker } from "./site-checker";

const path = "/ad-network-checker";

/** Every site live on a network we track, the number in the description. */
async function liveSites() {
  const stacking = await getStacking();
  return stacking.counts.reduce((sum, row) => sum + row.sites, 0);
}

export async function generateMetadata() {
  const [state, sites] = await Promise.all([getPublicationState(path), liveSites()]);
  return registryPageMetadata(state, checkerCopy(sites));
}

export default async function AdNetworkCheckerPage() {
  const [state, sites, report] = await Promise.all([
    requirePageState(path),
    liveSites(),
    loadReportMetadata(null),
  ]);
  const copy = checkerCopy(sites);
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state, report.updated_at),
    crumbs: [{ label: "Ad network checker", href: path }],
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
            description="Type any domain to see the ad networks it runs, who manages its ads, and how big and old the site is."
            icon={<Search strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "ad-network-requirements-checker",
            "ad-revenue-calculator",
            "ad-networks",
            "ad-networks/niches",
          ]}
        />
      }
    >
      <SiteChecker />
    </ToolPage>
  );
}
