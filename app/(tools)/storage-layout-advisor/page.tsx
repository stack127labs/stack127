import { HardDrive } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { storageLayoutAdvisorCopy } from "./copy";
import { StorageLayoutAdvisorClient } from "./storage-layout-advisor-client";

const path = "/storage-layout-advisor";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, storageLayoutAdvisorCopy());
}

export default async function StorageLayoutAdvisorPage() {
  const state = await requirePageState(path);
  const copy = storageLayoutAdvisorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Storage layout advisor", href: path }],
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
            description="Tell us your drives, platform, workload and how many failures you want to survive. We rank every layout that qualifies."
            icon={<HardDrive strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "rebuild-calculator",
            "storage-growth-planner",
            "drive-reliability",
            "nfs-firewall-rules",
          ]}
        />
      }
    >
      <StorageLayoutAdvisorClient />
    </ToolPage>
  );
}
