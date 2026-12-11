import { Server } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import { loadSelfHostedAppResourcePlannerEntries } from "@/lib/self-hosted-app-resource-planner/data";
import type { ResourcePlannerCatalogue } from "@/lib/self-hosted-app-resource-planner/engine";
import Article from "./content/article.mdx";
import { selfHostedAppResourcePlannerCopy } from "./copy";
import { ResourcePlannerClient } from "./resource-planner-client";

const path = "/self-hosted-app-resource-planner";

const STARTER_SLUGS = [
  "immich",
  "jellyfin",
  "vaultwarden",
  "nextcloud",
  "paperless-ngx",
  "home-assistant",
  "pi-hole",
  "uptime-kuma",
  "caddy",
  "gitea",
] as const;

const DEFAULT_SELECTED = ["immich", "jellyfin", "vaultwarden"];

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, selfHostedAppResourcePlannerCopy());
}

export default async function SelfHostedAppResourcePlannerPage() {
  const state = await requirePageState(path);
  const copy = selfHostedAppResourcePlannerCopy();

  const entries = await loadSelfHostedAppResourcePlannerEntries(STARTER_SLUGS);
  const initialCatalogue: ResourcePlannerCatalogue = {};
  const starterApps: { slug: string; name: string }[] = [];
  for (const entry of entries) {
    if (!entry) continue;
    initialCatalogue[entry.slug] = entry;
    starterApps.push({ slug: entry.slug, name: entry.name });
  }

  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Self-hosted app resource planner", href: path }],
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
            description="Estimate combined RAM and storage for your self-hosted Docker or homelab stack across 4,800+ curated apps, with OS headroom and host fit."
            icon={<Server strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "docker-compose-checker",
            "lxc-idmap-checker",
            "nfs-firewall-rules",
            "restic-retention-simulator",
          ]}
        />
      }
    >
      <ResourcePlannerClient
        defaultSlugs={DEFAULT_SELECTED}
        initialCatalogue={initialCatalogue}
        starterApps={starterApps}
      />
    </ToolPage>
  );
}
