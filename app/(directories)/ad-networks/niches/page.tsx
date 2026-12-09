import type { ReactNode } from "react";
import { Shapes } from "@/components/icons";
import { Page, PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { Prose } from "@/components/ui/content";
import { PageMeta } from "@/components/ui/page-parts";
import { formatCount, shortNetworkName } from "@/lib/ad-networks/format";
import { shortTrafficRule } from "@/lib/ad-networks/join-rules";
import { networkLogo } from "@/lib/ad-networks/logos";
import { publishedNichePages } from "@/lib/ad-networks/niche-pages";
import { getAdNetworkNichesPageData } from "@/lib/ad-networks/niches-page";
import {
  getPublicationState,
  getRegistryMetadata,
  getRegistryStructuredData,
  requireDirectoryPage,
} from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import Intro from "./content/intro.mdx";
import { NichesTable, type NicheTableRow } from "./niches-table";

const path = "/ad-networks/niches";

/** The MDX intro runs on in the header's sentence, so its paragraph becomes plain text. */
const inline = { p: ({ children }: { children?: ReactNode }) => <>{children}</> };

export function generateMetadata() {
  return getRegistryMetadata(path);
}

export default async function AdNetworkNichesPage() {
  const [page, state, data, nichePages] = await Promise.all([
    requireDirectoryPage("ad-networks/niches"),
    getPublicationState(path),
    getAdNetworkNichesPageData(),
    publishedNichePages(),
  ]);
  const structuredData = await getRegistryStructuredData(state);
  const { niches } = data;
  // Link a niche only once its own page is published.
  const nicheHref = (slug: string) =>
    nichePages.has(slug) ? `/ad-networks/niches/${slug}` : undefined;

  const rows: NicheTableRow[] = niches.map((niche) => ({
    slug: niche.slug,
    name: niche.name,
    href: nicheHref(niche.slug),
    sites: niche.listed,
    top: niche.networks.slice(0, 3).map((network) => ({
      slug: network.slug,
      name: shortNetworkName(network.name),
      logo: networkLogo(network.slug),
      share: network.share,
    })),
    easiest: niche.easiest_to_join
      ? {
          slug: niche.easiest_to_join.slug,
          name: shortNetworkName(niche.easiest_to_join.name),
          rule: shortTrafficRule(niche.easiest_to_join),
        }
      : null,
  }));

  return (
    <Page width="full">
      <RegistryJsonLd data={structuredData} />
      <PageHeader
        below={<PageMeta updated={page.updated_at} />}
        description={
          <>
            <Intro components={inline} />
            {/* data-gate: the niche run sorts sites into niches; below coverage the loader returns none. */}
            {niches.length ? (
              <>
                {" "}
                We sort <strong>{formatCount(data.classified)}</strong> of the{" "}
                <strong>{formatCount(data.listed)}</strong> sites we list into{" "}
                <strong>{niches.length}</strong> niches.
                {data.unclassified ? (
                  <>
                    {" "}
                    The other <strong>{formatCount(data.unclassified)}</strong> aren't sorted yet.
                  </>
                ) : null}
              </>
            ) : null}
          </>
        }
        icon={<Shapes strokeWidth={2.2} />}
        title={<MarkedTitle title={page.title} />}
      />
      {niches.length ? <NichesTable rows={rows} /> : null}
      <Prose className="mt-14 md:mt-16">
        <Article />
      </Prose>
    </Page>
  );
}
