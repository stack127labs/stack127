import { ServerCog } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import { CephCapacityCalculatorClient } from "./ceph-capacity-calculator-client";
import Article from "./content/article.mdx";
import { cephCapacityCalculatorCopy } from "./copy";

const path = "/ceph-capacity-calculator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, cephCapacityCalculatorCopy());
}

export default async function CephCapacityCalculatorPage() {
  const state = await requirePageState(path);
  const copy = cephCapacityCalculatorCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Ceph capacity calculator", href: path }],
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
            description="Model replicated (size 3) and erasure coded (k+m) pools with a nearfull reserve, and see what happens when your largest host or rack goes down."
            icon={<ServerCog strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "zfs-capacity-calculator",
            "storage-growth-planner",
            "rebuild-calculator",
            "drive-reliability",
            "backup-321-calculator",
          ]}
        />
      }
    >
      <CephCapacityCalculatorClient />
    </ToolPage>
  );
}
