import { KeyRound } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import { ChmodCalculatorClient } from "./chmod-calculator-client";
import Article from "./content/article.mdx";
import { chmodCalculatorCopy } from "./copy";

const path = "/chmod-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, chmodCalculatorCopy());
}

export default async function ChmodCalculatorPage() {
  const state = await requirePageState(path);
  const copy = chmodCalculatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Chmod calculator", href: path }],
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
            description="Convert Linux chmod octal and symbolic permissions with owner, group, and others checkboxes, special bits, and a ready-to-copy command."
            icon={<KeyRound strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "lxc-idmap-checker",
            "rsync-filter-tester",
            "docker-compose-checker",
            "dockerignore-tester",
          ]}
        />
      }
    >
      <ChmodCalculatorClient />
    </ToolPage>
  );
}
