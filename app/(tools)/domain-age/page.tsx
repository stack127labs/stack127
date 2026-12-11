import { Clock } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { domainAgeCopy } from "./copy";
import { DomainAgeClient } from "./domain-age-client";

const path = "/domain-age";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, domainAgeCopy());
}

export default async function DomainAgePage() {
  const state = await requirePageState(path);
  const copy = domainAgeCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Domain age", href: path }],
    extra: { applicationCategory: "UtilitiesApplication", operatingSystem: "Any" },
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
            description="Check exact registration age, creation date, last update, and renewal timeline via live RDAP and WHOIS."
            icon={<Clock strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={["domain-expiry", "domain-lookup", "transfer-readiness", "domain-report"]}
        />
      }
    >
      <DomainAgeClient />
    </ToolPage>
  );
}
