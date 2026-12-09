import { Page, PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { Prose } from "@/components/ui/content";
import { PageMeta } from "@/components/ui/page-parts";
import { formatCount } from "@/lib/ad-networks/format";
import { joinRule } from "@/lib/ad-networks/join-rules";
import { networkLogo } from "@/lib/ad-networks/logos";
import { getAdNetworkDirectoryData, listAdNetworks } from "@/lib/ad-networks/networks";
import { publishedNichePages } from "@/lib/ad-networks/niche-pages";
import {
  getPublicationState,
  getRegistryMetadata,
  getRegistryStructuredData,
  requireToolPage,
} from "@/lib/pages/registry";
import { Checker } from "./checker";
import Article from "./content/article.mdx";

const path = "/ad-network-checker";

export function generateMetadata() {
  return getRegistryMetadata(path);
}

// Static: the form and the FAQ are built with the site. The result is read in the browser from
// /api/ad-networks/site, so a shared ?site= link works without making this page dynamic.
export default async function AdNetworkCheckerPage() {
  const [page, state, networks, nichePages, directory] = await Promise.all([
    requireToolPage("ad-network-checker"),
    getPublicationState(path),
    listAdNetworks(),
    publishedNichePages(),
    getAdNetworkDirectoryData(),
  ]);
  const structuredData = await getRegistryStructuredData(state);
  const logos = Object.fromEntries(
    networks.map((network) => [network.slug, networkLogo(network.slug)]),
  );
  const joinRules = Object.fromEntries(
    networks.map((network) => [network.slug, joinRule(network.slug)]),
  );
  const sites = formatCount(directory.listed);
  const tracked = formatCount(directory.networks_tracked);

  return (
    <Page width="full">
      <RegistryJsonLd data={structuredData} />
      <PageHeader
        below={<PageMeta updated={page.updated_at} />}
        description={
          <>
            Type any website to see which ad networks sell its ads, which one manages them, and what
            each asks for to join. We track <strong>{sites}</strong> sites across{" "}
            <strong>{tracked}</strong> networks.
          </>
        }
        title={<MarkedTitle title={page.title} />}
      />
      <Checker joinRules={joinRules} logos={logos} nichePages={[...nichePages]} />
      <Prose className="mt-14 md:mt-16">
        <Article networks={tracked} sites={sites} />
      </Prose>
    </Page>
  );
}
