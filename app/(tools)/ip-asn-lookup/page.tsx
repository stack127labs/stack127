import { Globe } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { ipAsnLookupCopy } from "./copy";
import { IpAsnLookupClient } from "./ip-asn-lookup-client";

const path = "/ip-asn-lookup";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, ipAsnLookupCopy());
}

export default async function IpAsnLookupPage() {
  const state = await requirePageState(path);
  const copy = ipAsnLookupCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "IP & ASN lookup", href: path }],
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
            description="Look up IPv4, IPv6, and ASN ownership directly from live RIR RDAP servers and Team Cymru BGP routing tables, with abuse contacts."
            icon={<Globe strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={["dns-lookup", "domain-registrar", "domain-lookup", "nfs-firewall-rules"]}
        />
      }
    >
      <IpAsnLookupClient />
    </ToolPage>
  );
}
