import { CalendarDays } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { domainExpiryCopy } from "./copy";
import { DomainExpiryClient } from "./domain-expiry-client";

const path = "/domain-expiry";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, domainExpiryCopy());
}

export default async function DomainExpiryPage() {
  const state = await requirePageState(path);
  const copy = domainExpiryCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Domain expiry", href: path }],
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
            description="Check days left until domain expiration, current ICANN lifecycle phase, estimated drop date, and download a renewal reminder."
            icon={<CalendarDays strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={["domain-age", "transfer-readiness", "domain-registrar", "domain-lookup"]}
        />
      }
    >
      <DomainExpiryClient />
    </ToolPage>
  );
}
