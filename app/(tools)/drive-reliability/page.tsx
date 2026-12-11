import { Activity } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import rawSnapshot from "@/lib/drive-reliability/drive-reliability-snapshot.json" with {
  type: "json",
};
import {
  type DriveReliabilitySnapshot,
  validateDriveReliabilitySnapshot,
} from "@/lib/drive-reliability/engine";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { driveReliabilityCopy } from "./copy";
import { DriveReliabilityClient } from "./drive-reliability-client";

const path = "/drive-reliability";

/** The reviewed Backblaze snapshot, checked once on the server before any page uses it. */
function loadSnapshot(): DriveReliabilitySnapshot {
  const check = validateDriveReliabilitySnapshot(rawSnapshot);
  if (!check.valid) {
    throw new Error(`Drive reliability snapshot is invalid: ${check.errors.join("; ")}`);
  }
  return rawSnapshot as DriveReliabilitySnapshot;
}

/** Distinct drive models across every period, for the live count in the title. */
function modelCount(snapshot: DriveReliabilitySnapshot) {
  return new Set(
    snapshot.rows
      .filter((row) => row.cohortType === "model")
      .map((row) => `${row.manufacturer}:${row.model}`),
  ).size;
}

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, driveReliabilityCopy(modelCount(loadSnapshot())));
}

export default async function DriveReliabilityPage() {
  const state = await requirePageState(path);
  const snapshot = loadSnapshot();
  const copy = driveReliabilityCopy(modelCount(snapshot));
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Drive reliability explorer", href: path }],
    extra: { applicationCategory: "UtilitiesApplication", operatingSystem: "Any" },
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
            description="Search Backblaze Drive Stats by model, size and brand. Pin up to three drives to compare failure rates and how sure the data is."
            icon={<Activity strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "rebuild-calculator",
            "storage-layout-advisor",
            "storage-growth-planner",
            "restic-retention-simulator",
          ]}
        />
      }
    >
      <DriveReliabilityClient snapshot={snapshot} />
    </ToolPage>
  );
}
