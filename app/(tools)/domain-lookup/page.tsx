import { FileText } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { domainLookupCopy } from "./copy";
import { DomainLookupClient } from "./domain-lookup-client";

const path = "/domain-lookup";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, domainLookupCopy());
}

export default async function DomainLookupPage() {
  const state = await requirePageState(path);
  const copy = domainLookupCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Domain lookup", href: path }],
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
            description="Clean RDAP and WHOIS record viewer with decoded EPP status codes, nameservers, key dates, contacts, and raw payload."
            icon={<FileText strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={["domain-report", "domain-registrar", "domain-expiry", "transfer-readiness"]}
        />
      }
    >
      <DomainLookupClient />
    </ToolPage>
  );
}
