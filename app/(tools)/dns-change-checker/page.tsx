import { Activity } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { dnsChangeCopy } from "./copy";
import { DnsChangeClient } from "./dns-change-client";

const path = "/dns-change-checker";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, dnsChangeCopy());
}

export default async function DnsChangeCheckerPage() {
  const state = await requirePageState(path);
  const copy = dnsChangeCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "DNS Change Checker", href: path }],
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
            description="Compare authoritative DNS against 7 public resolvers (Cloudflare, Google, Quad9, OpenDNS, AdGuard, Control D, Yandex) with cache TTLs."
            icon={<Activity strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages slugs={["dns-lookup", "soa-checker", "nameserver-checker", "dns-trace"]} />
      }
    >
      <DnsChangeClient />
    </ToolPage>
  );
}
