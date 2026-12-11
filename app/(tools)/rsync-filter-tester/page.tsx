import { FolderSync } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { rsyncFilterTesterCopy } from "./copy";
import { RsyncFilterTesterClient } from "./rsync-filter-tester-client";

const path = "/rsync-filter-tester";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, rsyncFilterTesterCopy());
}

export default async function RsyncFilterTesterPage() {
  const state = await requirePageState(path);
  const copy = rsyncFilterTesterCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Rsync filter tester", href: path }],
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
            description="Test rsync + include and - exclude filter rules against file and folder paths, catching first-match precedence and unvisited subdirectories."
            icon={<FolderSync strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "restic-retention-simulator",
            "dockerignore-tester",
            "chmod-calculator",
            "nfs-firewall-rules",
          ]}
        />
      }
    >
      <RsyncFilterTesterClient />
    </ToolPage>
  );
}
