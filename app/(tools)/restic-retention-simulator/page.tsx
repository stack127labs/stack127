import { CalendarDays } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { resticRetentionSimulatorCopy } from "./copy";
import { ResticRetentionSimulatorClient } from "./restic-retention-simulator-client";

const path = "/restic-retention-simulator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, resticRetentionSimulatorCopy());
}

export default async function ResticRetentionSimulatorPage() {
  const state = await requirePageState(path);
  const copy = resticRetentionSimulatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Restic retention simulator", href: path }],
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
            description="Test restic forget --keep-last, --keep-daily, --keep-weekly, --keep-monthly, and --keep-yearly policies before pruning live backups."
            icon={<CalendarDays strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "rsync-filter-tester",
            "dockerignore-tester",
            "nfs-firewall-rules",
            "self-hosted-app-resource-planner",
          ]}
        />
      }
    >
      <ResticRetentionSimulatorClient />
    </ToolPage>
  );
}
