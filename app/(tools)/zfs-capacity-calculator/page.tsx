import { Database } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { zfsCapacityCalculatorCopy } from "./copy";
import { ZfsCapacityCalculatorClient } from "./zfs-capacity-calculator-client";

const path = "/zfs-capacity-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, zfsCapacityCalculatorCopy());
}

export default async function ZfsCapacityCalculatorPage() {
  const state = await requirePageState(path);
  const copy = zfsCapacityCalculatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "ZFS capacity calculator", href: path }],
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
            description="OpenZFS usable space across mirrors and RAIDZ vdevs, with parity, ashift, recordsize padding, slop space and fill headroom counted byte for byte."
            icon={<Database strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "zfs-padding-calculator",
            "raidz-expansion-planner",
            "raid-calculator",
            "storage-layout-advisor",
            "storage-growth-planner",
          ]}
        />
      }
    >
      <ZfsCapacityCalculatorClient />
    </ToolPage>
  );
}
