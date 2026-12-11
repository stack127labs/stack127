import { ServerCog } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { lxcIdmapCheckerCopy } from "./copy";
import { LxcIdmapCheckerClient } from "./lxc-idmap-checker-client";

const path = "/lxc-idmap-checker";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, lxcIdmapCheckerCopy());
}

export default async function LxcIdmapCheckerPage() {
  const state = await requirePageState(path);
  const copy = lxcIdmapCheckerCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "LXC IDMap checker", href: path }],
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
            description="Generate and validate Proxmox unprivileged LXC lxc.idmap, /etc/subuid, and /etc/subgid entries for bind-mount UID/GID passthrough."
            icon={<ServerCog strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "chmod-calculator",
            "nfs-firewall-rules",
            "self-hosted-app-resource-planner",
            "docker-compose-checker",
          ]}
        />
      }
    >
      <LxcIdmapCheckerClient />
    </ToolPage>
  );
}
