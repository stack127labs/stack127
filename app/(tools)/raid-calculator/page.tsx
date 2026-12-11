import { HardDrive } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { raidCalculatorCopy } from "./copy";
import { RaidCalculatorClient } from "./raid-calculator-client";

const path = "/raid-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, raidCalculatorCopy());
}

export default async function RaidCalculatorPage() {
  const state = await requirePageState(path);
  const copy = raidCalculatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "RAID calculator", href: path }],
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
            description="Usable capacity, parity cost, mixed-drive waste, fault tolerance and random-write penalty for RAID 0, 1, 5, 6, 10, 50, 60, Linear and JBOD."
            icon={<HardDrive strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "rebuild-calculator",
            "zfs-capacity-calculator",
            "shr-calculator",
            "unraid-calculator",
            "storage-layout-advisor",
          ]}
        />
      }
    >
      <RaidCalculatorClient />
    </ToolPage>
  );
}
