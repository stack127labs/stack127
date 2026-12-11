import { LayoutGrid } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { zfsPaddingCalculatorCopy } from "./copy";
import { ZfsPaddingCalculatorClient } from "./zfs-padding-calculator-client";

const path = "/zfs-padding-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, zfsPaddingCalculatorCopy());
}

export default async function ZfsPaddingCalculatorPage() {
  const state = await requirePageState(path);
  const copy = zfsPaddingCalculatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "ZFS padding calculator", href: path }],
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
            description="Data, parity and padding sectors for one RAIDZ block, with efficiency, allocation multiplier and a nearby block-size ladder."
            icon={<LayoutGrid strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "zfs-capacity-calculator",
            "raidz-expansion-planner",
            "raid-calculator",
            "storage-layout-advisor",
          ]}
        />
      }
    >
      <ZfsPaddingCalculatorClient />
    </ToolPage>
  );
}
