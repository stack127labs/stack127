import { KeyRound } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import { CaaCheckerClient } from "./caa-checker-client";
import Article from "./content/article.mdx";
import { caaCopy } from "./copy";

const path = "/caa-checker";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, caaCopy());
}

export default async function CaaCheckerPage() {
  const state = await requirePageState(path);
  const copy = caaCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "CAA Policy Checker", href: path }],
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
            description="Inspect live CAA records with parent-zone inheritance, test Certificate Authorities, and generate copy-ready DNS CAA records."
            icon={<KeyRound strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={["dnssec-checker", "dns-lookup", "nameserver-checker", "dns-change-checker"]}
        />
      }
    >
      <CaaCheckerClient />
    </ToolPage>
  );
}
