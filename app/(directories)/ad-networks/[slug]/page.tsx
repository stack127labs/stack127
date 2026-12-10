import { notFound } from "next/navigation";
import { NetworkLogo } from "@/components/ad-networks/network-card";
import { SitesTable } from "@/components/ad-networks/sites-table";
import { ArrowUpRight } from "@/components/icons";
import { Page, PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { EmptyState } from "@/components/ui/empty-state";
import { PageMeta } from "@/components/ui/page-parts";
import { Stats } from "@/components/ui/results";
import { formatCount } from "@/lib/ad-networks/format";
import { networkLogo } from "@/lib/ad-networks/logos";
import { getAdNetworkPageData } from "@/lib/ad-networks/network-page";
import { listAdNetworks } from "@/lib/ad-networks/networks";
import { publishedNichePages } from "@/lib/ad-networks/niche-pages";
import { toSitesTablePage } from "@/lib/ad-networks/site-format";
import {
  getPublicationState,
  getRegistryMetadata,
  getRegistryStructuredData,
  requireDirectoryPage,
} from "@/lib/pages/registry";
import { networkIntros } from "./content";
import { NetworkStats } from "./network-stats";
import { NetworkTerms } from "./network-terms";
import { RecentJoins } from "./recent-joins";

type Props = { params: Promise<{ slug: string }> };

/** Networks that stopped running under their own name. Their pages track sites still listing them. */
const legacy = new Set(["pubnation", "pubgalaxy"]);

// Every published network is built with the site. Any other slug is a 404.
export async function generateStaticParams() {
  return (await listAdNetworks()).map((network) => ({ slug: network.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return getRegistryMetadata(`/ad-networks/${slug}`);
}

export default async function AdNetworkPage({ params }: Props) {
  const { slug } = await params;
  const path = `/ad-networks/${slug}`;
  const [page, state, data] = await Promise.all([
    requireDirectoryPage(`ad-networks/${slug}`),
    getPublicationState(path),
    getAdNetworkPageData(slug),
  ]);
  if (!data) notFound();
  const [structuredData, nichePages] = await Promise.all([
    getRegistryStructuredData(state),
    publishedNichePages(),
  ]);
  const { network, sites, stats } = data;
  const Intro = networkIntros[slug];
  const site = network.official_url ? new URL(network.official_url) : null;
  const old = legacy.has(slug);

  // data-gate: the sync fills the listed and confirmed counts; a network with none shows no numbers.
  const keyNumbers = network.listed_count
    ? [
        {
          label: "Sites",
          value: formatCount(network.listed_count),
          note: old ? `Still list ${network.name}` : undefined,
        },
        {
          label: "Confirmed live",
          value: formatCount(network.verified_count),
          note: "By ads.txt or ad code",
        },
        ...(!old && stats.rank
          ? [
              {
                label: "Rank",
                value: `#${stats.rank}`,
                note: `of ${stats.networks_tracked} networks`,
              },
            ]
          : []),
        // data-gate: needs a snapshot from 90 days ago.
        ...(stats.change_90_days !== null
          ? [
              {
                label: "Last 90 days",
                value: `${stats.change_90_days > 0 ? "+" : ""}${formatCount(stats.change_90_days)}`,
                note: "Sites joined minus left",
              },
            ]
          : []),
      ]
    : [];

  return (
    <Page width="full">
      <RegistryJsonLd data={structuredData} />
      <PageHeader
        above={
          <NetworkLogo className="mb-4" name={network.name} size="lg" src={networkLogo(slug)} />
        }
        actions={
          keyNumbers.length ? (
            <Stats
              className="w-[min(30rem,calc(100vw-2*var(--gutter)))]"
              items={keyNumbers}
              minWidth="6.5rem"
            />
          ) : null
        }
        below={
          <>
            {Intro ? (
              <div className="flex max-w-prose flex-col gap-3 text-muted">
                <Intro />
              </div>
            ) : null}
            <PageMeta
              className="mt-4"
              items={
                site
                  ? [
                      <a
                        className="inline-flex items-center gap-0.5 text-muted underline decoration-line-strong underline-offset-3 hover:text-fg hover:decoration-current"
                        href={network.official_url ?? undefined}
                        key="site"
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        {site.hostname.replace(/^www\./, "")}
                        <ArrowUpRight aria-hidden className="size-3.5" />
                      </a>,
                    ]
                  : []
              }
              updated={page.updated_at}
            />
          </>
        }
        title={<MarkedTitle title={page.title} />}
      />
      <div className="flex flex-col gap-14 md:gap-16">
        {network.listed_count ? (
          <SitesTable
            defaultSort={sites.effectiveSort}
            heading={`Sites using ${network.name}`}
            initial={toSitesTablePage(sites)}
            route={path}
            scope={{ network: slug }}
          />
        ) : (
          <section aria-labelledby="sites">
            <h2 className="mb-4 text-xl" id="sites">
              Sites using {network.name}
            </h2>
            <EmptyState
              description="Sites show up here once we confirm them from their own ads.txt files or ad code."
              title="No sites found yet"
            />
          </section>
        )}
        <NetworkTerms slug={slug} />
        <RecentJoins name={network.name} slug={slug} />
        <NetworkStats name={network.name} nichePages={nichePages} stats={stats} />
      </div>
    </Page>
  );
}
