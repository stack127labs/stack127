import { CircleCheck } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { loadRequirementsPageData } from "@/lib/ad-networks/requirements/page-data";
import { loadReportMetadata } from "@/lib/ad-networks/shared";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { requirementsCopy } from "./copy";
import { RequirementsChecker } from "./requirements-checker";

const path = "/ad-network-requirements-checker";

export async function generateMetadata() {
  const [state, data] = await Promise.all([getPublicationState(path), loadRequirementsPageData()]);
  return registryPageMetadata(state, requirementsCopy(data.activeCount));
}

export default async function AdNetworkRequirementsCheckerPage() {
  const [state, data, report] = await Promise.all([
    requirePageState(path),
    loadRequirementsPageData(),
    loadReportMetadata(null),
  ]);
  const copy = requirementsCopy(data.activeCount);
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state, report.updated_at),
    crumbs: [{ label: "Ad network requirements", href: path }],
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
            description="Enter your niche, traffic, and audience share to see which ad networks your site qualifies for and how many similar sites run each."
            icon={<CircleCheck strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "ad-revenue-calculator",
            "ad-network-checker",
            "ad-networks",
            "ad-networks/niches",
          ]}
        />
      }
    >
      <RequirementsChecker data={data} />
    </ToolPage>
  );
}
