import { Page, PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { Prose } from "@/components/ui/content";
import { PageMeta } from "@/components/ui/page-parts";
import { networkLogo } from "@/lib/ad-networks/logos";
import { listAdNetworks } from "@/lib/ad-networks/networks";
import { publishedNichePages } from "@/lib/ad-networks/niche-pages";
import {
  getPublicationState,
  getRegistryMetadata,
  getRegistryStructuredData,
  requireToolPage,
} from "@/lib/pages/registry";
import { Checker } from "./checker";
import Faq from "./content/faq.mdx";

const path = "/ad-network-checker";

export function generateMetadata() {
  return getRegistryMetadata(path);
}

// Static: the form and the FAQ are built with the site. The result is read in the browser from
// /api/ad-networks/site, so a shared ?site= link works without making this page dynamic.
export default async function AdNetworkCheckerPage() {
  const [page, state, networks, nichePages] = await Promise.all([
    requireToolPage("ad-network-checker"),
    getPublicationState(path),
    listAdNetworks(),
    publishedNichePages(),
  ]);
  const structuredData = await getRegistryStructuredData(state);
  const logos = Object.fromEntries(
    networks.map((network) => [network.slug, networkLogo(network.slug)]),
  );

  return (
    <Page width="full">
      <RegistryJsonLd data={structuredData} />
      <PageHeader
        below={<PageMeta updated={page.updated_at} />}
        description="Enter a website to see which ad networks run its ads."
        title={<MarkedTitle title={page.title} />}
      />
      <Checker logos={logos} nichePages={[...nichePages]} />
      <Prose className="mt-14 md:mt-16">
        <Faq />
      </Prose>
    </Page>
  );
}
