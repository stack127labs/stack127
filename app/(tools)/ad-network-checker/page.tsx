import type { ReactNode } from "react";
import { ScanSearch } from "@/components/icons";
import { Page, PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { Callout, Prose } from "@/components/ui/content";
import { PageMeta } from "@/components/ui/page-parts";
import { networkLogo } from "@/lib/ad-networks/logos";
import { listAdNetworks } from "@/lib/ad-networks/networks";
import {
  getPublicationState,
  getRegistryMetadata,
  getRegistryStructuredData,
  requireToolPage,
} from "@/lib/pages/registry";
import { AdNetworkChecker } from "./checker";
import Article from "./content/article.mdx";
import Intro from "./content/intro.mdx";
import Usage from "./content/usage.mdx";

// The ad network checker, at stack127's address. The page is static: the tool reads `?site=`
// in the browser and asks /api/ad-networks/site for that one domain.

const slug = "ad-network-checker";
const path = `/${slug}`;

// A real confirmed site, the same example as the /ad-networks search.
const exampleDomain = "bloxodes.com";

export function generateMetadata() {
  return getRegistryMetadata(path);
}

/** The intro is one paragraph inside the header's own <p>. */
const inline = { p: ({ children }: { children?: ReactNode }) => <>{children}</> };
/** stack127's <Example> box in the usage text. */
const usageComponents = {
  Example: ({ title, children }: { title?: ReactNode; children: ReactNode }) => (
    <Callout title={title ? <>Example: {title}</> : "Example"} tone="tip">
      {children}
    </Callout>
  ),
};

export default async function AdNetworkCheckerPage() {
  const [page, state, networks] = await Promise.all([
    requireToolPage(slug),
    getPublicationState(path),
    listAdNetworks(),
  ]);
  const structuredData = await getRegistryStructuredData(state);
  // Only the networks the site can show (published ones), so the browser gets a small map.
  const logos = Object.fromEntries(
    networks.map((network) => [network.slug, networkLogo(network.slug)]),
  );

  return (
    <Page width="full">
      <RegistryJsonLd data={structuredData} />
      <PageHeader
        below={<PageMeta updated={page.updated_at} />}
        description={<Intro components={inline} />}
        icon={<ScanSearch strokeWidth={2.2} />}
        title={<MarkedTitle title={page.title} />}
      />
      <AdNetworkChecker example={exampleDomain} logos={logos} />
      <Prose className="mt-14 md:mt-16">
        <Usage components={usageComponents} />
        <Article />
      </Prose>
    </Page>
  );
}
