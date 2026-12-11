import { Clock } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { soaCopy } from "./copy";
import { SoaCheckerClient } from "./soa-checker-client";

const path = "/soa-checker";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, soaCopy());
}

export default async function SoaCheckerPage() {
  const state = await requirePageState(path);
  const copy = soaCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "SOA Consistency Checker", href: path }],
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
            description="Query every authoritative nameserver for a domain's Start of Authority (SOA) record to verify serial sync and RFC timers."
            icon={<Clock strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={["nameserver-checker", "dns-change-checker", "dns-lookup", "dns-trace"]}
        />
      }
    >
      <SoaCheckerClient />
    </ToolPage>
  );
}
