import { ListFilter } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { dockerignoreTesterCopy } from "./copy";
import { DockerignoreTesterClient } from "./dockerignore-tester-client";

const path = "/dockerignore-tester";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, dockerignoreTesterCopy());
}

export default async function DockerignoreTesterPage() {
  const state = await requirePageState(path);
  const copy = dockerignoreTesterCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Dockerignore tester", href: path }],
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
            description="Test .dockerignore rules, ** globs, and ! negations against real file paths using Moby's patternmatcher rules before you run docker build."
            icon={<ListFilter strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "docker-compose-checker",
            "rsync-filter-tester",
            "chmod-calculator",
            "nginx-proxy-pass-calculator",
          ]}
        />
      }
    >
      <DockerignoreTesterClient />
    </ToolPage>
  );
}
