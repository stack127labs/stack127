import { Signpost } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { dnsTraceCopy } from "./copy";
import { DnsTraceClient } from "./dns-trace-client";

const path = "/dns-trace";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, dnsTraceCopy());
}

export default async function DnsTracePage() {
  const state = await requirePageState(path);
  const copy = dnsTraceCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "DNS Trace Explorer", href: path }],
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
            description="Follow live DNS delegation hop by hop from root servers through the TLD registry to the authoritative answer."
            icon={<Signpost strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={["dns-lookup", "nameserver-checker", "dnssec-checker", "dns-change-checker"]}
        />
      }
    >
      <DnsTraceClient />
    </ToolPage>
  );
}
