import { CircleCheck } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { domainAvailabilityCopy } from "./copy";
import { DomainAvailabilityClient } from "./domain-availability-client";

const path = "/domain-availability";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, domainAvailabilityCopy());
}

export default async function DomainAvailabilityPage() {
  const state = await requirePageState(path);
  const copy = domainAvailabilityCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Domain availability", href: path }],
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
            description="Check live domain availability straight from RDAP and WHOIS registries with automatic sibling TLD checks."
            icon={<CircleCheck strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={["multi-tld-availability", "domain-lookup", "domain-registrar", "domain-expiry"]}
        />
      }
    >
      <DomainAvailabilityClient />
    </ToolPage>
  );
}
