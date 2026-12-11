import { Code2 } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { punycodeConverterCopy } from "./copy";
import { PunycodeConverterClient } from "./punycode-converter-client";

const path = "/punycode-converter";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, punycodeConverterCopy());
}

export default async function PunycodeConverterPage() {
  const state = await requirePageState(path);
  const copy = punycodeConverterCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Punycode converter", href: path }],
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
            description="Convert internationalized domain names (Unicode ↔ ASCII xn--) with pinned UTS-46 validation and mixed-script homograph detection."
            icon={<Code2 strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={["domain-lookup", "domain-availability", "dns-lookup", "caa-checker"]}
        />
      }
    >
      <PunycodeConverterClient />
    </ToolPage>
  );
}
