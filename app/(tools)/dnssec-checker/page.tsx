import { Shield } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { dnssecCopy } from "./copy";
import { DnssecCheckerClient } from "./dnssec-checker-client";

const path = "/dnssec-checker";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, dnssecCopy());
}

export default async function DnssecCheckerPage() {
  const state = await requirePageState(path);
  const copy = dnssecCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "DNSSEC Chain Checker", href: path }],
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
            description="Validate the full DNSSEC chain of trust from Root KSK through parent DS records to zone DNSKEY and RRSIG expiry."
            icon={<Shield strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages slugs={["dns-trace", "dns-lookup", "nameserver-checker", "caa-checker"]} />
      }
    >
      <DnssecCheckerClient />
    </ToolPage>
  );
}
