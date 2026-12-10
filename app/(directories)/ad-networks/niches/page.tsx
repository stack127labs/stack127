import type { ReactNode } from "react";
import { Shapes } from "@/components/icons";
import { Page, PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { Prose } from "@/components/ui/content";
import { PageMeta } from "@/components/ui/page-parts";
import { formatCount } from "@/lib/ad-networks/format";
import { networkFacts, shortTrafficRule } from "@/lib/ad-networks/join-rules";
import { networkLogo } from "@/lib/ad-networks/logos";
import { publishedNichePages } from "@/lib/ad-networks/niche-pages";
import { getAdNetworkNichesPageData } from "@/lib/ad-networks/niches-page";
import { loadReportMetadata } from "@/lib/ad-networks/shared";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import { adNetworksCrumb, nichesCopy } from "../copy";
import Article from "./content/article.mdx";
import Intro from "./content/intro.mdx";
import { type NicheNetwork, type NicheRow, NichesTable } from "./niches-table";

const path = "/ad-networks/niches";

/** The MDX intro runs on in the header's sentence, so its paragraph becomes plain text. */
const inline = { p: ({ children }: { children?: ReactNode }) => <>{children}</> };

const crumbs = [adNetworksCrumb, { label: "Niches", href: path }];

export async function generateMetadata() {
  const [state, data] = await Promise.all([
    getPublicationState(path),
    getAdNetworkNichesPageData(),
  ]);
  return registryPageMetadata(state, nichesCopy(data.classified, data.niches.length));
}

export default async function AdNetworkNichesPage() {
  const [state, data, nichePages, report] = await Promise.all([
    requirePageState(path),
    getAdNetworkNichesPageData(),
    publishedNichePages(),
    loadReportMetadata(null),
  ]);
  const copy = nichesCopy(data.classified, data.niches.length);
  const updated = updatedDate(state, report.updated_at);
  const structuredData = pageStructuredData(state, copy, { updated, crumbs });
  const { niches } = data;
  // Link a niche only once its own page is published.
  const nicheHref = (slug: string) =>
    nichePages.has(slug) ? `/ad-networks/niches/${slug}` : undefined;

  // Per niche, the networks with at least 0.5% of its sites, or its top 8 if that is more, so the
  // filters can re-rank without sending every network.
  const rows: NicheRow[] = niches.map((niche) => ({
    slug: niche.slug,
    name: niche.name,
    href: nicheHref(niche.slug),
    sites: niche.listed,
    networks: niche.networks
      .filter((network, index) => network.share >= 0.5 || index < 8)
      .map((network) => ({
        slug: network.slug,
        share: Math.round(network.share * 100) / 100,
        count: network.count,
      })),
  }));
  // Every network those rows mention, with its stored traffic minimum. A revenue rule or no public
  // rule is null, so the traffic filter keeps the network in.
  const names = new Map(niches.flatMap((niche) => niche.networks.map((n) => [n.slug, n.name])));
  const networks: NicheNetwork[] = [
    ...new Set(rows.flatMap((row) => row.networks.map((n) => n.slug))),
  ]
    .map((slug) => {
      const minimum = networkFacts(slug)?.minTraffic ?? null;
      return {
        slug,
        name: names.get(slug) ?? slug,
        logo: networkLogo(slug),
        min: minimum ? { amount: minimum.amount, unit: minimum.unit } : null,
        rule: minimum ? shortTrafficRule(minimum) : null,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <Page width="full">
      <RegistryJsonLd data={structuredData} />
      <PageHeader
        below={<PageMeta updated={updated} />}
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
        title={<MarkedTitle title={copy.h1} />}
      />
      {niches.length ? <NichesTable networks={networks} rows={rows} /> : null}
      <Prose className="mt-14 md:mt-16">
        <Article />
      </Prose>
    </Page>
  );
}
