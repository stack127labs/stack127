import { Users } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { domainOwnerCopy } from "./copy";
import { DomainOwnerClient } from "./domain-owner-client";

const path = "/domain-owner";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, domainOwnerCopy());
}

export default async function DomainOwnerPage() {
  const state = await requirePageState(path);
  const copy = domainOwnerCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Registrant lookup", href: path }],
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
            description="Check public registrant organization, country, GDPR/proxy privacy redaction status, and contact relay paths via live RDAP."
            icon={<Users strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={["domain-registrar", "domain-lookup", "domain-report", "transfer-readiness"]}
        />
      }
    >
      <DomainOwnerClient />
    </ToolPage>
  );
}
