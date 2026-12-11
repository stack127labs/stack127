import { Shield } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { nfsFirewallRulesCopy } from "./copy";
import { NfsFirewallRulesClient } from "./nfs-firewall-rules-client";

const path = "/nfs-firewall-rules";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, nfsFirewallRulesCopy());
}

export default async function NfsFirewallRulesPage() {
  const state = await requirePageState(path);
  const copy = nfsFirewallRulesCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "NFS firewall rules", href: path }],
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
            description="Generate scoped UFW, nftables, and firewalld rules for NFSv4.1+, NFSv4.0, and NFSv3 servers or clients, plus static /etc/nfs.conf port pinning."
            icon={<Shield strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "lxc-idmap-checker",
            "ip-asn-lookup",
            "rsync-filter-tester",
            "nginx-proxy-pass-calculator",
          ]}
        />
      }
    >
      <NfsFirewallRulesClient />
    </ToolPage>
  );
}
