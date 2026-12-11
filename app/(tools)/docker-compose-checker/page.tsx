import { Box } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { dockerComposeCheckerCopy } from "./copy";
import { DockerComposeCheckerClient } from "./docker-compose-checker-client";

const path = "/docker-compose-checker";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, dockerComposeCheckerCopy());
}

export default async function DockerComposeCheckerPage() {
  const state = await requirePageState(path);
  const copy = dockerComposeCheckerCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Docker Compose checker", href: path }],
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
            description="Validate compose.yaml syntax, .env interpolation, port collisions, missing volumes or networks, and static security advisories in your browser."
            icon={<Box strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "dockerignore-tester",
            "self-hosted-app-resource-planner",
            "nginx-proxy-pass-calculator",
            "chmod-calculator",
          ]}
        />
      }
    >
      <DockerComposeCheckerClient />
    </ToolPage>
  );
}
