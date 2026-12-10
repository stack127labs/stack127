import { Fragment } from "react";
import { AhrefsCredit } from "@/components/ad-networks/ahrefs-credit";
import { NetworkCard } from "@/components/ad-networks/network-card";
import { CategoryIcon } from "@/components/icons/category";
import { Page, PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { StackBars } from "@/components/ui/bars";
import { Prose } from "@/components/ui/content";
import { PageMeta } from "@/components/ui/page-parts";
import { formatCount, formatPercent } from "@/lib/ad-networks/format";
import { networkLogo } from "@/lib/ad-networks/logos";
import {
  getAdNetworkDirectoryCardFacts,
  getAdNetworkDirectoryData,
} from "@/lib/ad-networks/networks";
import { loadReportMetadata } from "@/lib/ad-networks/shared";
import { getAdNetworkStatsPageData } from "@/lib/ad-networks/stats-page";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, getPublishedSlugs, requirePageState } from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import { adNetworksCrumb, directoryCopy } from "./copy";
import { DirectoryBrowser, type DirectoryNiche } from "./directory-browser";

const path = "/ad-networks";

/** How we confirmed each link, in words. Keys come from the verifier. */
const methodLabels: Record<string, string> = {
  ads_txt_managerdomain: "ads.txt MANAGERDOMAIN line",
  ads_txt_and_adsense_account: "ads.txt + AdSense account",
  ads_txt_and_page_signature: "ads.txt + page ad setup",
  page_signature: "Page ad setup only",
};
const methodLabel = (key: string) => methodLabels[key] ?? key.replace(/_/g, " ");

// A real confirmed site, shown as an example the search box can check.

export async function generateMetadata() {
  const [state, data] = await Promise.all([getPublicationState(path), getAdNetworkDirectoryData()]);
  return registryPageMetadata(state, directoryCopy(data.networks_tracked));
}

export default async function AdNetworksPage() {
  const [state, data, cardFacts, stats, report] = await Promise.all([
    requirePageState(path),
    getAdNetworkDirectoryData(),
    getAdNetworkDirectoryCardFacts(),
    getAdNetworkStatsPageData(),
    loadReportMetadata(null),
  ]);
  const copy = directoryCopy(data.networks_tracked);
  const updated = updatedDate(state, report.updated_at);

  // data-gate: by_niche fills once niche coverage passes; until then the By niche sort, niche
  // search and the niche example stay hidden.
  const niches: DirectoryNiche[] = data.by_niche.map(({ niche, networks }) => ({
    slug: niche.slug,
    name: niche.name,
    order: [...networks]
      .sort((a, b) => b.niche_count - a.niche_count)
      .map((network) => network.slug),
  }));
  const nicheSlugs = niches.map((niche) => `ad-networks/niches/${niche.slug}`);
  const published = await getPublishedSlugs(nicheSlugs);
  const structuredData = pageStructuredData(state, copy, { updated, crumbs: [adNetworksCrumb] });
  const publishedNiches = niches
    .filter((niche) => published.has(`ad-networks/niches/${niche.slug}`))
    .map(({ slug, name }) => ({ slug, name }));

  const networks = data.most_sites.map(({ name, slug }) => ({ name, slug }));
  const cards = Object.fromEntries(
    data.most_sites.map((network) => [
      network.slug,
      <NetworkCard
        averageDr={cardFacts[network.slug]?.average_dr}
        href={`/ad-networks/${network.slug}`}
        key={network.slug}
        logo={networkLogo(network.slug)}
        name={network.name}
        sites={network.listed_count}
        topNiches={cardFacts[network.slug]?.top_niches}
      />,
    ]),
  );
  const anyOpen = data.easiest_to_join.some((network) => network.minTraffic?.amount === 0);
  const showsDr = Object.values(cardFacts).some((facts) => facts.average_dr !== null);

  const top = data.most_sites[0];
  const examples = [
    ...(top ? [{ label: top.name, href: `/ad-networks/${top.slug}` }] : []),
    ...(publishedNiches[0]
      ? [
          {
            label: publishedNiches[0].name,
            href: `/ad-networks/niches/${publishedNiches[0].slug}`,
          },
        ]
      : []),
  ];

  // How fresh is this data? One sentence of the numbers we have, then how links are confirmed.
  const { checked_share: checked, new_last_week: newSites } = stats.freshness;
  const live = stats.confirmed_share;
  const facts = [
    checked === null && live === null ? null : checked !== null && live !== null ? (
      <Fragment key="checked">
        We checked <strong>{formatPercent(checked)}</strong> of these sites in the last 7 days, and{" "}
        <strong>{live.toFixed(1)}%</strong> are confirmed live.
      </Fragment>
    ) : checked !== null ? (
      <Fragment key="checked">
        We checked <strong>{formatPercent(checked)}</strong> of these sites in the last 7 days.
      </Fragment>
    ) : (
      <Fragment key="checked">
        <strong>{live?.toFixed(1)}%</strong> of these sites are confirmed live.
      </Fragment>
    ),
    newSites === null ? null : (
      <Fragment key="new">
        {" "}
        Last week we found <strong>{formatCount(newSites)}</strong> new sites.
      </Fragment>
    ),
  ].filter(Boolean);
  const methods = stats.verification_methods.filter((row) => row.count > 0);
  const methodTotal = methods.reduce((sum, row) => sum + row.count, 0);

  const year = new Date().getUTCFullYear();
  const intro = data.listed ? (
    <>
      We found ads on <strong>{formatCount(data.listed)}</strong> websites so far. These are the top{" "}
      <strong>{formatCount(data.networks_tracked)}</strong> ad networks in {year}, ranked by how
      many of those sites use each.
    </>
  ) : (
    <>
      Here are the top <strong>{formatCount(data.networks_tracked)}</strong> ad networks in {year}.
    </>
  );

  return (
    <Page width="full">
      <RegistryJsonLd data={structuredData} />
      <PageHeader
        below={<PageMeta updated={updated} />}
        description={intro}
        icon={<CategoryIcon iconKey="ad-networks" strokeWidth={2.2} />}
        title={<MarkedTitle title={copy.h1} />}
      />
      <DirectoryBrowser
        cards={cards}
        credit={showsDr ? <AhrefsCredit className="mt-1" prefix="Avg DR is the average" /> : null}
        easiest={data.easiest_to_join.map((network) => network.slug)}
        easiestNote={
          anyOpen
            ? "Networks with no traffic minimum first, then the lowest minimums. Networks that don't publish one come last."
            : "The lowest traffic minimums first. Networks that don't publish one come last."
        }
        examples={examples}
        networks={networks}
        niches={niches}
        publishedNiches={publishedNiches}
        sorts={data.availableSorts}
      />
      <Prose className="mt-14 md:mt-16">
        <Article sites={formatCount(data.listed)} />
      </Prose>
      {facts.length || methods.length ? (
        <section aria-labelledby="freshness" className="mt-12 max-w-prose">
          <h2 className="mb-3 text-xl" id="freshness">
            How fresh is this data?
          </h2>
          {facts.length ? <p className="mb-5 text-pretty">{facts}</p> : null}
          {methods.length ? (
            <StackBars
              label="How each site's ad network link is confirmed"
              rows={[{ label: "", values: methods.map((row) => row.count) }]}
              series={methods.map((row) => ({
                label: `${methodLabel(row.key)} ${formatPercent((row.count / methodTotal) * 100)}`,
              }))}
            />
          ) : null}
        </section>
      ) : null}
      <Prose className="mt-8">
        <p>
          Follow us on <a href="https://x.com/RaviTejaKNTS">X</a> and{" "}
          <a href="https://stack127.substack.com/">Substack</a> for more from this data.
        </p>
      </Prose>
    </Page>
  );
}
