import { Globe } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { dnsLookupCopy } from "./copy";
import { DnsLookupClient } from "./dns-lookup-client";

const path = "/dns-lookup";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, dnsLookupCopy());
}

export default async function DnsLookupPage() {
  const state = await requirePageState(path);
  const copy = dnsLookupCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "DNS lookup", href: path }],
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
            description="Query A, AAAA, CNAME, MX, TXT, NS, SOA, CAA, and DNSSEC records across 7 public resolvers or direct from authoritative nameservers."
            icon={<Globe strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={["dns-trace", "dns-change-checker", "dnssec-checker", "nameserver-checker"]}
        />
      }
    >
      <DnsLookupClient />
    </ToolPage>
  );
}
