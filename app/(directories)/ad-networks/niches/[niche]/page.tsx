import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { NicheIcon } from "@/components/ad-networks/niche-icon";
import { SitesTable } from "@/components/ad-networks/sites-table";
import { Page, PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { BarList } from "@/components/ui/bars";
import { PageMeta } from "@/components/ui/page-parts";
import { Panel, PanelGrid } from "@/components/ui/panel";
import { Stats } from "@/components/ui/results";
import { formatCount, shortNetworkName } from "@/lib/ad-networks/format";
import { joinLabel, joinOrder, NOT_PUBLIC } from "@/lib/ad-networks/join-rules";
import { networkLogo } from "@/lib/ad-networks/logos";
import { publishedNichePages } from "@/lib/ad-networks/niche-pages";
import type { AdNetworkNicheSlug } from "@/lib/ad-networks/niches";
import { getAdNetworkNichePageData } from "@/lib/ad-networks/niches-page";
import { toSitesTablePage } from "@/lib/ad-networks/site-format";
import { trafficSizeLists } from "@/lib/ad-networks/size-bars";
import {
  getPublicationState,
  getRegistryMetadata,
  getRegistryStructuredData,
  requireDirectoryPage,
} from "@/lib/pages/registry";
import { nicheIntros } from "./content";
import { type NicheNetworkRow, NicheNetworks } from "./niche-networks";

type Props = { params: Promise<{ niche: string }> };

/** The MDX intro runs on in the header's sentence, so its paragraph becomes plain text. */
const inline = { p: ({ children }: { children?: ReactNode }) => <>{children}</> };

const link = "text-fg underline decoration-line-strong underline-offset-3 hover:decoration-current";

// Every niche with a published page is built with the site. Any other niche is a 404.
export async function generateStaticParams() {
  return [...(await publishedNichePages())].map((niche) => ({ niche }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Props) {
  const { niche } = await params;
  return getRegistryMetadata(`/ad-networks/niches/${niche}`);
}

export default async function AdNetworkNichePage({ params }: Props) {
  const { niche: slug } = await params;
  const path = `/ad-networks/niches/${slug}`;
  const [page, state, data] = await Promise.all([
    requireDirectoryPage(`ad-networks/niches/${slug}`),
    getPublicationState(path),
    getAdNetworkNichePageData(slug),
  ]);
  // data-gate: the niche run sorts sites into this niche; below coverage the loader returns null.
  if (!data) notFound();
  const structuredData = await getRegistryStructuredData(state);
  const { niche, sites, switches } = data;
  // Every niche has an intro today; the header still reads right if one is missing.
  const Intro = nicheIntros[slug] as (typeof nicheIntros)[string] | undefined;
  const noun = `${niche.name.toLowerCase()} sites`;
  const leader = niche.networks[0];

  const keyNumbers = [
    { label: "Sites", value: formatCount(niche.listed) },
    {
      label: "Confirmed live",
      value: formatCount(niche.confirmed),
      note: "By ads.txt or ad code",
    },
    {
      label: "Networks",
      value: formatCount(niche.networks.length),
      note: `Run on ${noun}`,
    },
  ];

  const networkRows: NicheNetworkRow[] = niche.networks.map((network) => {
    const rule = joinLabel(network.slug).value;
    return {
      slug: network.slug,
      name: network.name,
      logo: networkLogo(network.slug),
      sites: network.count,
      share: network.share / 100,
      rule: rule === NOT_PUBLIC || rule === "Not listed" ? null : rule,
      ruleRank: joinOrder(network.slug),
    };
  });

  const sizes = trafficSizeLists(data.traffic);
  const moves = switches.slice(0, 6);

  return (
    <Page width="full">
      <RegistryJsonLd data={structuredData} />
      <PageHeader
        actions={
          niche.listed ? (
            <Stats
              className="w-[min(30rem,calc(100vw-2*var(--gutter)))]"
              items={keyNumbers}
              minWidth="6.5rem"
            />
          ) : null
        }
        below={<PageMeta updated={page.updated_at} />}
        description={
          <>
            {Intro ? <Intro components={inline} /> : null}
            {/* "Them" needs the intro before it; without one the sentence names the sites. */}
            {leader ? (
              <>
                {Intro ? " " : null}
                <Link className={link} href={`/ad-networks/${leader.slug}`}>
                  {leader.name}
                </Link>{" "}
                runs on more {Intro ? "of them" : noun} than any other network.
              </>
            ) : null}
          </>
        }
        icon={<NicheIcon slug={niche.slug as AdNetworkNicheSlug} />}
        title={<MarkedTitle title={page.title} />}
      />
      <div className="flex flex-col gap-14 md:gap-16">
        <SitesTable
          defaultSort={sites.effectiveSort}
          heading={`Which ${noun} run ads?`}
          initial={toSitesTablePage(sites, { networks: true })}
          networks={niche.networks.map(({ slug: network, name }) => ({ slug: network, name }))}
          noun={noun}
          route={path}
          scope={{ niche: niche.slug }}
        />

        {networkRows.length ? (
          <section aria-labelledby="networks">
            <h2 className="mb-1 text-xl" id="networks">
              Which ad networks do {noun} use?
            </h2>
            <p className="mb-4 text-sm text-muted">
              Every network on {noun}, and what it takes to join. Sort by To join for the easiest
              first.
            </p>
            <NicheNetworks noun={noun} rows={networkRows} />
          </section>
        ) : null}

        {/* data-gate: the traffic run and resolved main managers fill the size groups. */}
        {sizes.groups.length ? (
          <section aria-labelledby="sizes">
            <h2 className="mb-1 text-xl" id="sizes">
              What do {noun} of each size run?
            </h2>
            <p className="mb-4 max-w-prose text-sm text-muted">
              Sites grouped by their place in Chrome's list of the most visited sites. Each site
              counts once, under its main ad network.
            </p>
            <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
              {sizes.groups.map((group) => (
                <div className="min-w-0" key={group.key}>
                  <h3 className="text-sm font-semibold">{group.label}</h3>
                  <p className="tabular mb-3 font-mono text-xs text-muted">{group.note}</p>
                  <BarList
                    max={sizes.max}
                    rows={group.rows.map((row) => ({
                      label: row.label,
                      value: row.value,
                      display: row.display,
                      href: `/ad-networks/${row.slug}`,
                    }))}
                  />
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* data-gate: the verifier's manager replacements fill switches. */}
        {moves.length ? (
          <section aria-labelledby="moves">
            <h2 className="mb-4 text-xl" id="moves">
              Which networks are {noun} moving to?
            </h2>
            <PanelGrid className="max-w-4xl" layout="grid">
              <Panel title="Switches, last 90 days">
                <BarList
                  rows={moves.map((row) => ({
                    label: `${shortNetworkName(row.from.name)} → ${shortNetworkName(row.to.name)}`,
                    value: row.count,
                    display: formatCount(row.count),
                  }))}
                />
              </Panel>
            </PanelGrid>
          </section>
        ) : null}
      </div>
    </Page>
  );
}
