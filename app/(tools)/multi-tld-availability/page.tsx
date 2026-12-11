import { LayoutGrid } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { multiTldAvailabilityCopy } from "./copy";
import { MultiTldClient } from "./multi-tld-client";

const path = "/multi-tld-availability";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, multiTldAvailabilityCopy());
}

export default async function MultiTldAvailabilityPage() {
  const state = await requirePageState(path);
  const copy = multiTldAvailabilityCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Multi-TLD availability", href: path }],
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
            description="Check one name across up to 12 extensions at once via live RDAP and WHOIS, with instant WHOIS links on taken domains."
            icon={<LayoutGrid strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={["domain-availability", "domain-lookup", "domain-registrar", "punycode-converter"]}
        />
      }
    >
      <MultiTldClient />
    </ToolPage>
  );
}
