import { AhrefsCredit } from "@/components/ad-networks/ahrefs-credit";
import { NetworkCard } from "@/components/ad-networks/network-card";
import { CategoryIcon } from "@/components/icons/category";
import { Page, PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { Prose } from "@/components/ui/content";
import { PageMeta } from "@/components/ui/page-parts";
import { formatCount } from "@/lib/ad-networks/format";
import { checkerHref } from "@/lib/ad-networks/links";
import { networkLogo } from "@/lib/ad-networks/logos";
import {
  getAdNetworkDirectoryCardFacts,
  getAdNetworkDirectoryData,
} from "@/lib/ad-networks/networks";
import {
  getPublicationState,
  getPublishedSlugs,
  getRegistryMetadata,
  getRegistryStructuredData,
  requireDirectoryPage,
} from "@/lib/pages/registry";
import { currentText } from "@/lib/pages/text";
import Article from "./content/article.mdx";
import { DirectoryBrowser, type DirectoryNiche } from "./directory-browser";

const path = "/ad-networks";

// A real confirmed site, shown as an example the search box can check.
const exampleDomain = "bloxodes.com";

export function generateMetadata() {
  return getRegistryMetadata(path);
}

export default async function AdNetworksPage() {
  const [page, state, data, cardFacts] = await Promise.all([
    requireDirectoryPage("ad-networks"),
    getPublicationState(path),
    getAdNetworkDirectoryData(),
    getAdNetworkDirectoryCardFacts(),
  ]);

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
  const [published, structuredData] = await Promise.all([
    getPublishedSlugs(nicheSlugs),
    getRegistryStructuredData(state),
  ]);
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
    { label: exampleDomain, href: checkerHref(exampleDomain) },
    ...(publishedNiches[0]
      ? [
          {
            label: publishedNiches[0].name,
            href: `/ad-networks/niches/${publishedNiches[0].slug}`,
          },
        ]
      : []),
  ];

  const year = currentText("[year]");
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
        below={<PageMeta updated={page.updated_at} />}
        description={intro}
        icon={<CategoryIcon iconKey={page.card_icon_key} strokeWidth={2.2} />}
        title={<MarkedTitle title={page.title} />}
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
    </Page>
  );
}
