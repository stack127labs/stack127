import { FolderSync } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { transferReadinessCopy } from "./copy";
import { TransferReadinessClient } from "./transfer-readiness-client";

const path = "/transfer-readiness";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, transferReadinessCopy());
}

export default async function TransferReadinessPage() {
  const state = await requirePageState(path);
  const copy = transferReadinessCopy();
  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Transfer readiness", href: path }],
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
            description="Check every public ICANN transfer blocker before moving registrars: transfer lock, waiting period, expiry window, DNSSEC DS records, and registry holds."
            icon={<FolderSync strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={["domain-registrar", "domain-lookup", "dnssec-checker", "domain-expiry"]}
        />
      }
    >
      <TransferReadinessClient />
    </ToolPage>
  );
}
