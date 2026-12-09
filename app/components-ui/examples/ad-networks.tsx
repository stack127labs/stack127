import { AdsTxtPreview } from "@/components/ad-networks/ads-txt-preview";
import { AhrefsCredit } from "@/components/ad-networks/ahrefs-credit";
import { HistoryTimeline } from "@/components/ad-networks/history-timeline";
import { NetworkCard, NetworkGrid, NetworkLogo } from "@/components/ad-networks/network-card";
import { NicheIcon } from "@/components/ad-networks/niche-icon";
import { DrValue, SitesTable, TrafficMeter } from "@/components/ad-networks/sites-table";
import { adNetworkNiches } from "@/lib/ad-networks/niches";
import type { SitesTablePage } from "@/lib/ad-networks/site-format";
import { Example } from "../gallery";

// Sample numbers, so the page works without the database.

const sampleSites: SitesTablePage = {
  rows: [
    {
      domain: "example-recipes.com",
      publisher_name: "Example Media LLC",
      niche: "food",
      traffic_group: "top-100k",
      domain_created_on: "2012-04-02",
      platform: "WordPress",
      last_checked_at: "2026-12-07T10:00:00Z",
      managed_by: { slug: "mediavine", name: "Mediavine" },
      manager_domain: "mediavine.com",
      domain_rating: 58,
    },
    {
      domain: "example-travel.net",
      publisher_name: null,
      niche: null,
      traffic_group: "not-ranked",
      domain_created_on: null,
      platform: null,
      last_checked_at: "2026-11-24T10:00:00Z",
      managed_by: null,
      manager_domain: null,
      domain_rating: null,
    },
  ],
  total: 2,
  page: 1,
  pageSize: 20,
  totalPages: 1,
  effectiveSort: "traffic",
  availableColumns: [
    "domain",
    "niche",
    "traffic",
    "domain_age",
    "platform",
    "checked",
    "manager",
    "domain_rating",
  ],
  availableSorts: ["domain", "traffic", "oldest", "newest", "highest-dr", "lowest-dr"],
  availableFilters: ["niche", "domain_rating"],
  niches: [{ slug: "food", name: "Food" }],
};
export function AdNetworksExamples() {
  return (
    <>
      <Example
        components={["NetworkCard", "NetworkGrid", "AhrefsCredit"]}
        note="One network in the /ad-networks grid. The whole card links to the network's page. Average DR and top niches are optional; a page that shows DR adds the AhrefsCredit line once under the grid. The grid fits as many 14rem cards as there is room for."
        source="components/ad-networks/network-card.tsx"
        title="Network card"
        usage={`<NetworkCard name="Mediavine" href="/ad-networks/mediavine" logo={networkLogo("mediavine")} sites={8453} averageDr={33} topNiches={[…]} />`}
      >
        <NetworkGrid>
          <NetworkCard
            averageDr={33}
            href="/ad-networks/mediavine"
            logo="/ad-networks/logos/mediavine.png"
            name="Mediavine"
            sites={8453}
            topNiches={[
              { slug: "food", name: "Food", share: 22 },
              { slug: "travel", name: "Travel", share: 13 },
              { slug: "lifestyle", name: "Lifestyle", share: 8 },
            ]}
          />
          <NetworkCard
            averageDr={48}
            href="/ad-networks/anymind-anymanager"
            logo="/ad-networks/logos/anymind-anymanager.png"
            name="AnyMind / AnyManager"
            sites={526}
            topNiches={[
              { slug: "news", name: "News", share: 25 },
              { slug: "tech", name: "Tech", share: 8 },
              { slug: "entertainment", name: "Entertainment", share: 7 },
            ]}
          />
          <NetworkCard href="/ad-networks/example" logo={null} name="No logo yet" sites={1} />
          <NetworkCard
            href="/ad-networks/sovrn"
            logo="/ad-networks/logos/sovrn.png"
            name="Sovrn"
            sites={0}
          />
        </NetworkGrid>
        <AhrefsCredit className="mt-3" prefix="Avg DR is the average" />
      </Example>
      <Example
        components={["NetworkLogo"]}
        note="A network's logo on a white tile, so every logo reads in both themes. Without a logo file the tile shows the first letter. Sizes: md (cards, table rows) and lg (beside a title)."
        source="components/ad-networks/network-card.tsx"
        title="Network logo"
      >
        <div className="flex flex-wrap items-center gap-3">
          <NetworkLogo name="Google AdSense" src="/ad-networks/logos/google-adsense.png" />
          <NetworkLogo name="Raptive" src="/ad-networks/logos/raptive.png" />
          <NetworkLogo name="Example" src={null} />
          <NetworkLogo name="Ezoic" size="lg" src="/ad-networks/logos/ezoic.png" />
          <NetworkLogo name="Example" size="lg" src={null} />
        </div>
      </Example>
      <Example
        components={["NicheIcon"]}
        note="One icon per niche, the same on every ad network page."
        source="components/ad-networks/niche-icon.tsx"
        title="Niche icons"
      >
        <ul className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
          {adNetworkNiches.map((niche) => (
            <li className="flex items-center gap-2" key={niche.slug}>
              <NicheIcon className="size-4 text-muted" slug={niche.slug} />
              {niche.name}
            </li>
          ))}
        </ul>
      </Example>
      <Example
        components={["SitesTable", "TrafficMeter", "DrValue"]}
        note="A network's sites, one page at a time. The server renders the first page (toSitesTablePage cuts the loader's answer to what the table draws); search, the Filters drawer (niche, Domain Rating), sort and pages load from /api/ad-networks/sites and stay in the address. Columns show only when some site has the fact; the Ahrefs credit shows under the table whenever DR does. Scoped to a niche instead (scope={{ niche }}, as on /ad-networks/niches/[niche]), it filters by network, shows each site's networks and hides the niche column; pass toSitesTablePage(sites, { networks: true }) and the niche's networks. This demo's sample rows are replaced by real Mediavine rows once you search or filter."
        source="components/ad-networks/sites-table.tsx"
        title="Sites table"
        usage={`<SitesTable route="/ad-networks/mediavine" heading="Sites using Mediavine" initial={toSitesTablePage(sites)} defaultSort={sites.effectiveSort} scope={{ network: "mediavine" }} />`}
      >
        <SitesTable
          defaultSort="traffic"
          heading="Sites using Mediavine"
          headingId="sites-demo"
          initial={sampleSites}
          route="/components-ui/ad-networks"
          scope={{ network: "mediavine" }}
        />
        <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm">
          <TrafficMeter group="top-10k" />
          <TrafficMeter group="top-1m" />
          <TrafficMeter group={null} />
          <DrValue rating={72} />
          <DrValue rating={null} />
        </div>
      </Example>
      <Example
        components={["HistoryTimeline"]}
        note="When each network was on a site, one bar per network across a month axis (at least six months). Open bars run to the latest check. Tones: main (the manager), current, stale, ended. Screen readers get one sentence. Used by /ad-network-checker."
        source="components/ad-networks/history-timeline.tsx"
        title="History timeline"
        usage={`<HistoryTimeline end="2026-12" rows={[{ label: "Mediavine", from: "2026-10", to: null, tone: "main" }, …]} />`}
      >
        <HistoryTimeline
          end="2026-12"
          rows={[
            { label: "Mediavine", from: "2026-10", to: null, tone: "main" },
            { label: "Amazon APS", from: "2026-08", to: null, tone: "current" },
            {
              label: "Infolinks",
              from: "2026-07",
              to: null,
              tone: "stale",
              note: "verification stale",
            },
            { label: "Journey by Mediavine", from: "2026-06", to: "2026-10", tone: "ended" },
          ]}
        />
      </Example>
      <Example
        components={["AdsTxtPreview"]}
        note="The first lines of a site's ads.txt. The MANAGERDOMAIN line is marked; seller lines of the networks in highlight read brighter; comments are quiet. Long lines wrap. Used by /ad-network-checker."
        source="components/ad-networks/ads-txt-preview.tsx"
        title="ads.txt preview"
        usage={`<AdsTxtPreview text={preview} highlight={["mediavine.com"]} more={144} fileHref="https://example.com/ads.txt" label="First lines of the ads.txt file" />`}
      >
        <AdsTxtPreview
          fileHref="https://example.com/ads.txt"
          highlight={["mediavine.com"]}
          label="First lines of the ads.txt file"
          more={144}
          text={[
            "# Example ads.txt",
            "managerdomain=mediavine.com",
            "ownerdomain=example.com",
            "mediavine.com, 17cdf62bd5a2cfb18c8ef7ff289b6eee, DIRECT, 1363c924529b3998",
            "rubiconproject.com, 16928, RESELLER, 0bfd66d529a55807",
            "appnexus.com, 3626, DIRECT, f5ab79cb980f11d1",
          ].join("\n")}
        />
      </Example>
    </>
  );
}
