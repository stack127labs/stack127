import { Briefcase } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { domainRegistrarCopy } from "./copy";
import { DomainRegistrarClient } from "./domain-registrar-client";

const path = "/domain-registrar";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, domainRegistrarCopy());
}

export default async function DomainRegistrarPage() {
  const state = await requirePageState(path);
  const copy = domainRegistrarCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Registrar lookup", href: path }],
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
            description="Find a domain's sponsoring registrar, IANA ID, abuse contact, registry, and transfer lock via live RDAP."
            icon={<Briefcase strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={["domain-lookup", "transfer-readiness", "domain-owner", "domain-expiry"]}
        />
      }
    >
      <DomainRegistrarClient />
    </ToolPage>
  );
}
