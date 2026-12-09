import type { ReactNode } from "react";
import { Shapes } from "@/components/icons";
import { Page, PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { Prose } from "@/components/ui/content";
import { Heatmap } from "@/components/ui/heatmap";
import { PageMeta } from "@/components/ui/page-parts";
import { formatCount, shortNetworkName } from "@/lib/ad-networks/format";
import { joinLabel } from "@/lib/ad-networks/join-rules";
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

/** Networks shown as columns in the grid: the ones on the most sites. */
const gridNetworks = 9;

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
    live: niche.confirmed,
    share: niche.share / 100,
    maxShare: Math.max(0, ...niches.map((row) => row.share)) / 100,
    top: niche.networks.slice(0, 3).map((network) => ({
      slug: network.slug,
      name: shortNetworkName(network.name),
      share: network.share,
    })),
    easiest: niche.easiest_to_join
      ? {
          slug: niche.easiest_to_join.slug,
          name: shortNetworkName(niche.easiest_to_join.name),
          rule: joinLabel(niche.easiest_to_join.slug).value,
        }
      : null,
  }));
  const columns = data.networks.slice(0, gridNetworks);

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
      {niches.length ? (
        <div className="flex flex-col gap-14 md:gap-16">
          <section aria-labelledby="by-niche">
            <h2 className="mb-1 text-xl" id="by-niche">
              Which ad networks does each niche use?
            </h2>
            <p className="mb-4 text-sm text-muted">
              The top three networks in each niche, and the easiest of them to join.
            </p>
            <NichesTable rows={rows} />
          </section>
          {columns.length ? (
            <section aria-labelledby="grid">
              <h2 className="mb-1 text-xl" id="grid">
                Which networks lead in each niche?
              </h2>
              <p className="mb-4 text-sm text-muted">
                Each niche's share of sites that run each network.
              </p>
              <Heatmap
                caption="Share of each niche's sites that run each network, in percent"
                columns={columns.map((network) => ({
                  key: network.slug,
                  label: shortNetworkName(network.name),
                  href: `/ad-networks/${network.slug}`,
                }))}
                corner="Niche"
                format={(value) => (value > 0 && value < 1 ? "<1" : String(Math.round(value)))}
                note="Numbers are % of the niche's sites. Stronger color means a bigger share."
                rows={niches.map((niche) => ({
                  label: niche.name,
                  href: nicheHref(niche.slug),
                  values: columns.map((network) => {
                    const share = niche.networks.find((row) => row.slug === network.slug)?.share;
                    return share === undefined ? null : share;
                  }),
                }))}
              />
            </section>
          ) : null}
        </div>
      ) : null}
      <Prose className="mt-14 md:mt-16">
        <Article />
      </Prose>
    </Page>
  );
}
