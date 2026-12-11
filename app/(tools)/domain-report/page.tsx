import { LayoutDashboard } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { domainReportCopy } from "./copy";
import { DomainReportClient } from "./domain-report-client";

const path = "/domain-report";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, domainReportCopy());
}

export default async function DomainReportPage() {
  const state = await requirePageState(path);
  const copy = domainReportCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Domain report", href: path }],
    extra: { applicationCategory: "DeveloperApplication", operatingSystem: "Any" },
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
            description="Combined domain audit cross-checking live RDAP registration records, EPP locks, expiry, and authoritative DNS delegation in one exportable report."
            icon={<LayoutDashboard strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={["domain-lookup", "nameserver-checker", "transfer-readiness", "dnssec-checker"]}
        />
      }
    >
      <DomainReportClient />
    </ToolPage>
  );
}
