import { Network } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { nginxProxyPassCalculatorCopy } from "./copy";
import { NginxProxyPassClient } from "./nginx-proxy-pass-client";

const path = "/nginx-proxy-pass-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, nginxProxyPassCalculatorCopy());
}

export default async function NginxProxyPassCalculatorPage() {
  const state = await requirePageState(path);
  const copy = nginxProxyPassCalculatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "NGINX proxy_pass calculator", href: path }],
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
            description="Simulate the exact upstream URL NGINX sends for a location block and proxy_pass target, comparing trailing-slash behavior side by side."
            icon={<Network strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={["docker-compose-checker", "ip-asn-lookup", "nfs-firewall-rules", "dns-lookup"]}
        />
      }
    >
      <NginxProxyPassClient />
    </ToolPage>
  );
}
