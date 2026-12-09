import type { ReactNode } from "react";
import { AhrefsCredit } from "@/components/ad-networks/ahrefs-credit";
import { ChartColumn } from "@/components/icons";
import { Page, PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { BarList, ColumnBars, StackBars } from "@/components/ui/bars";
import { Chart } from "@/components/ui/chart";
import { Prose } from "@/components/ui/content";
import { DataTable } from "@/components/ui/data-table";
import { PageMeta } from "@/components/ui/page-parts";
import { Panel, PanelGrid, PanelNote } from "@/components/ui/panel";
import { type Stat, Stats } from "@/components/ui/results";
import { formatCount, formatPercent, shortNetworkName } from "@/lib/ad-networks/format";
import { adNetworkNiches } from "@/lib/ad-networks/niches";
import { trafficSizeBars } from "@/lib/ad-networks/size-bars";
import { getAdNetworkStatsPageData } from "@/lib/ad-networks/stats-page";
import type { AdNetworkStatsPageData } from "@/lib/ad-networks/types";
import {
  getPublicationState,
  getRegistryMetadata,
  getRegistryStructuredData,
  requireDirectoryPage,
} from "@/lib/pages/registry";
import Article from "./content/article.mdx";
import Intro from "./content/intro.mdx";

const path = "/ad-networks/stats";

/** The MDX intro runs on in the header's sentence, so its paragraph becomes plain text. */
const inline = { p: ({ children }: { children?: ReactNode }) => <>{children}</> };

const monthLabel = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const weekLabel = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const day = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
const href = (slug: string) => `/ad-networks/${slug}`;

/** How we confirmed each link, in words. Keys come from the verifier. */
const methodLabels: Record<string, string> = {
  ads_txt_managerdomain: "ads.txt MANAGERDOMAIN line",
  ads_txt_and_adsense_account: "ads.txt and AdSense account",
  ads_txt_and_page_signature: "ads.txt and page ad setup",
  page_signature: "Page ad setup only",
};
const methodLabel = (key: string) => methodLabels[key] ?? key.replace(/_/g, " ");

/** Month-end counts of the biggest networks, on the dates every line has. */
function shareOverTime(history: AdNetworkStatsPageData["history"]) {
  const dates = [...new Set(history.flatMap((network) => network.history.map((row) => row.date)))]
    .filter((date) => history.every((network) => network.history.some((row) => row.date === date)))
    .sort();
  return {
    labels: dates.map((date) => monthLabel.format(day(date))),
    series: history.map((network) => ({
      name: shortNetworkName(network.name),
      values: dates.map((date) => network.history.find((row) => row.date === date)?.listed ?? 0),
    })),
  };
}

/** A section: its question as an h2, then its blocks. */
function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h2 className="mb-4 text-xl" id={id}>
        {title}
      </h2>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
}

export function generateMetadata() {
  return getRegistryMetadata(path);
}

export default async function AdNetworkStatsPage() {
  const [page, state, data] = await Promise.all([
    requireDirectoryPage("ad-networks/stats"),
    getPublicationState(path),
    getAdNetworkStatsPageData(),
  ]);
  const structuredData = await getRegistryStructuredData(state);

  // Which ad networks do most sites use?
  const summary: Stat[] = [
    { label: "Sites listed", value: formatCount(data.listed) },
    { label: "Confirmed live", value: formatCount(data.confirmed) },
    { label: "Networks tracked", value: formatCount(data.networks_tracked) },
    ...(data.multiple_networks_share === null
      ? []
      : [{ label: "Run 2+ networks", value: formatPercent(data.multiple_networks_share) }]),
  ];
  const shares = data.market_share.filter((row) => row.count > 0).slice(0, 12);
  const lines = shareOverTime(data.history);

  // Which ad networks are growing?
  const changes = [...data.net_change].sort((a, b) => b.change - a.change);
  const changeRows = changes.length > 10 ? [...changes.slice(0, 5), ...changes.slice(-5)] : changes;
  const switches = data.switches.slice(0, 6);

  const sizes = trafficSizeBars(data.traffic);

  // How many ad networks does a site run?
  const perSiteTotal = data.networks_per_site.reduce((sum, row) => sum + row.count, 0);
  const pairs = data.pairs.slice(0, 5);

  // How do the networks compare?
  const rules = data.joining_rules;
  const typical = rules
    .filter((rule) => /^(typically|around|about)\b/i.test(rule.label ?? ""))
    .map((rule) => shortNetworkName(rule.name));
  const ages = data.median_domain_age.slice(0, 9);
  const wordpress = data.wordpress_share.slice(0, 8);
  const ratings = (data.domain_rating_by_network ?? []).slice(0, 8);

  const ads = data.ads_txt_metrics;
  const fileTop = Math.max(0, ...data.ads_txt.file_sizes.map((row) => row.count));

  // How fresh is this data?
  const fresh = data.freshness;
  const freshNumbers: Stat[] = [
    ...(fresh.checked_share === null
      ? []
      : [{ label: "Checked in the last 7 days", value: formatPercent(fresh.checked_share) }]),
    ...(data.confirmed_share === null
      ? []
      : [{ label: "Confirmed live", value: `${data.confirmed_share.toFixed(1)}%` }]),
    ...(fresh.new_last_week === null
      ? []
      : [{ label: "New sites last week", value: formatCount(fresh.new_last_week) }]),
  ];
  const weeks = fresh.weekly;
  const fromChecker = weeks.reduce((sum, row) => sum + row.checker, 0);
  const weekTotal = weeks.reduce((sum, row) => sum + row.discovered + row.checker, 0);
  const methods = data.verification_methods;
  const methodTotal = methods.reduce((sum, row) => sum + row.count, 0);

  const compare = [
    rules.length > 1 ? (
      <Panel key="rules" title="Joining rule vs sites">
        <DataTable
          columns={[
            { key: "network", label: "Network", type: "link" },
            { key: "rule", label: "Traffic to join" },
            { key: "sites", label: "Sites", type: "number" },
          ]}
          label="Monthly traffic each network asks for, and its sites"
          rowKey="slug"
          rows={rules.map((rule) => ({
            slug: rule.slug,
            network: { label: shortNetworkName(rule.name), href: href(rule.slug) },
            rule: rule.amount
              ? (rule.label ?? `${formatCount(rule.amount)} ${rule.unit}`)
              : "No minimum",
            sites: rule.sites,
          }))}
        />
        <PanelNote>
          Only networks with a public traffic rule, easiest first.
          {typical.length
            ? ` ${typical.length === 1 ? typical[0] : `${typical.slice(0, -1).join(", ")} and ${typical.at(-1)}`} give a typical level, not a firm minimum.`
            : ""}
        </PanelNote>
      </Panel>
    ) : null,
    // data-gate: the domain-age run fills median ages.
    ages.length ? (
      <Panel key="age" title="Median domain age">
        <BarList
          rows={ages.map((row) => ({
            label: row.name,
            value: row.years,
            display: `${Math.round(row.years)} yrs`,
            href: href(row.slug),
          }))}
        />
        <PanelNote>How long each network's site domains have been registered.</PanelNote>
      </Panel>
    ) : null,
    // data-gate: the platform run fills WordPress shares.
    wordpress.length ? (
      <Panel key="wordpress" title="WordPress share">
        <BarList
          max={100}
          rows={wordpress.map((row) => ({
            label: row.name,
            value: row.share,
            display: formatPercent(row.share),
            href: href(row.slug),
          }))}
        />
        <PanelNote>Share of each network's sites built on WordPress.</PanelNote>
      </Panel>
    ) : null,
    // data-gate: only networks with enough rated sites (AD_NETWORK_DR_GATE).
    ratings.length ? (
      <Panel key="dr" title="Average Domain Rating">
        <BarList
          max={100}
          rows={ratings.map((row) => ({
            label: row.name,
            value: row.average,
            display: `${Math.round(row.average)} · ${formatCount(row.rated)} rated`,
            href: href(row.slug),
          }))}
        />
        <PanelNote>
          Backlink strength from 0 to 100, rated sites only. Networks with too few rated sites are
          left out.
        </PanelNote>
        <AhrefsCredit />
      </Panel>
    ) : null,
  ].filter(Boolean);

  return (
    <Page width="full">
      <RegistryJsonLd data={structuredData} />
      <PageHeader
        below={<PageMeta updated={page.updated_at} />}
        description={
          <>
            <Intro components={inline} /> From our checks of{" "}
            <strong>{formatCount(data.listed)}</strong> sites across{" "}
            <strong>{formatCount(data.networks_tracked)}</strong> networks, with{" "}
            <strong>{formatCount(data.confirmed)}</strong> confirmed live.
          </>
        }
        icon={<ChartColumn strokeWidth={2.2} />}
        title={<MarkedTitle title={page.title} />}
      />
      <div className="flex flex-col gap-14 md:gap-16">
        <Section id="market-share" title="Which ad networks do most sites use?">
          <Stats items={summary} minWidth="8rem" />
          <PanelGrid layout="grid">
            {shares.length ? (
              <Panel title="Market share">
                <BarList
                  rows={shares.map((row) => ({
                    label: row.name,
                    value: row.count,
                    display: `${row.share.toFixed(1)}% · ${formatCount(row.count)}`,
                    href: href(row.slug),
                  }))}
                />
                <PanelNote>Share of all sites we list. A site can run more than one.</PanelNote>
              </Panel>
            ) : null}
            {/* data-gate: daily snapshots fill two month ends for the biggest networks. */}
            {lines.labels.length > 1 ? (
              <Panel title="Share over time">
                <Chart
                  height={240}
                  label="Sites on the biggest networks at the end of each month"
                  labels={lines.labels}
                  scaled
                  series={lines.series}
                  type="line"
                />
                <PanelNote>Sites on the biggest networks at the end of each month.</PanelNote>
              </Panel>
            ) : null}
          </PanelGrid>
        </Section>

        {/* data-gate: 90 days of snapshots fill net change; manager replacements fill switches. */}
        {changeRows.length || switches.length ? (
          <Section id="growing" title="Which ad networks are growing?">
            <PanelGrid layout="grid">
              {changeRows.length ? (
                <Panel title="Net change, last 90 days">
                  <BarList
                    rows={changeRows.map((row) => ({
                      label: row.name,
                      value: Math.abs(row.change),
                      display: `${row.change > 0 ? "+" : ""}${formatCount(row.change)}`,
                      href: href(row.slug),
                      muted: row.change < 0,
                    }))}
                  />
                  <PanelNote>Sites gained minus sites lost. Grey bars are losses.</PanelNote>
                </Panel>
              ) : null}
              {switches.length ? (
                <Panel title="Biggest switches, last 90 days">
                  <BarList
                    rows={switches.map((row) => ({
                      label: `${shortNetworkName(row.from.name)} → ${shortNetworkName(row.to.name)}`,
                      value: row.count,
                      display: formatCount(row.count),
                    }))}
                  />
                  <PanelNote>The most common moves from one network to another.</PanelNote>
                </Panel>
              ) : null}
            </PanelGrid>
          </Section>
        ) : null}

        {/* data-gate: the traffic run and resolved main managers fill the size groups. */}
        {sizes.rows.length ? (
          <Section id="sizes" title="What do sites of each size run?">
            <p className="-mt-2 max-w-prose text-sm text-muted">
              Sites grouped by their place in Chrome's list of the most visited sites. Each site
              counts once, under its main ad network.
            </p>
            <StackBars
              className="max-w-4xl"
              label="Main ad network of sites in each traffic group"
              rows={sizes.rows}
              series={sizes.series}
            />
          </Section>
        ) : null}

        {perSiteTotal || pairs.length ? (
          <Section id="per-site" title="How many ad networks does a site run?">
            <PanelGrid layout="grid">
              {perSiteTotal ? (
                <Panel title="Networks per site">
                  <ColumnBars
                    height={120}
                    items={data.networks_per_site.map((row, index) => ({
                      label: row.key === "1" ? "1 network" : `${row.label} networks`,
                      tick: row.label,
                      value: row.count,
                      display: formatPercent((row.count / perSiteTotal) * 100),
                      highlight: index === 0,
                    }))}
                    label="Share of sites by how many networks they run"
                  />
                  <PanelNote>Networks from our list found on each site.</PanelNote>
                </Panel>
              ) : null}
              {pairs.length ? (
                <Panel title="Most common pairs">
                  <BarList
                    rows={pairs.map((row) => ({
                      label: `${shortNetworkName(row.first.name)} + ${shortNetworkName(row.second.name)}`,
                      value: row.count,
                      display: formatCount(row.count),
                    }))}
                  />
                  <PanelNote>Networks that run together on the same site.</PanelNote>
                </Panel>
              ) : null}
            </PanelGrid>
          </Section>
        ) : null}

        {compare.length ? (
          <Section id="compare" title="How do the networks compare?">
            <PanelGrid layout="grid">{compare}</PanelGrid>
          </Section>
        ) : null}

        {/* data-gate: the ads-txt-summary run fills these numbers and the file sizes. */}
        {ads ? (
          <Section id="ads-txt" title="What do ads.txt files look like?">
            <Stats
              items={[
                { label: "Name an ad manager", value: formatPercent(ads.manager_share) },
                ...(ads.median_lines === null
                  ? []
                  : [{ label: "Median lines", value: formatCount(Math.round(ads.median_lines)) }]),
                { label: "Have broken lines", value: formatPercent(ads.broken_share) },
              ]}
              minWidth="8rem"
            />
            {data.ads_txt.file_sizes.length ? (
              <PanelGrid layout="grid">
                <Panel title="File size">
                  <ColumnBars
                    height={120}
                    items={data.ads_txt.file_sizes.map((row) => ({
                      label: `${row.label} lines`,
                      tick: row.label,
                      value: row.count,
                      display: formatPercent(
                        data.ads_txt.measured ? (row.count / data.ads_txt.measured) * 100 : 0,
                      ),
                      highlight: row.count === fileTop,
                    }))}
                    label="Sites by the number of lines in their ads.txt file"
                  />
                  <PanelNote>Sites by the number of lines in their ads.txt file.</PanelNote>
                </Panel>
              </PanelGrid>
            ) : null}
          </Section>
        ) : null}

        {freshNumbers.length || weeks.length || methods.length ? (
          <Section id="freshness" title="How fresh is this data?">
            {freshNumbers.length ? <Stats items={freshNumbers} minWidth="8rem" /> : null}
            <PanelGrid layout="grid">
              {/* data-gate: real new-site observations with a source for each site fill the weeks. */}
              {weeks.length ? (
                <Panel title="New sites per week">
                  <ColumnBars
                    height={120}
                    items={weeks.map((row, index) => ({
                      label: `Week of ${weekLabel.format(day(row.week))}`,
                      tick: weekLabel.format(day(row.week)),
                      value: row.discovered + row.checker,
                      display: formatCount(row.discovered + row.checker),
                      highlight: index === weeks.length - 1,
                    }))}
                    label="New sites added to the directory each week"
                  />
                  <PanelNote>
                    {fromChecker
                      ? `${formatCount(fromChecker)} of ${formatCount(weekTotal)} came from people using the checker; the rest from our scans.`
                      : "All found by our scans; none came from the checker."}
                  </PanelNote>
                </Panel>
              ) : null}
              {methods.length ? (
                <Panel title="How each link is confirmed">
                  <BarList
                    rows={methods.map((row) => ({
                      label: methodLabel(row.key),
                      value: row.count,
                      display: `${formatPercent(methodTotal ? (row.count / methodTotal) * 100 : 0)} · ${formatCount(row.count)}`,
                    }))}
                  />
                  <PanelNote>A site with two networks has two links.</PanelNote>
                </Panel>
              ) : null}
            </PanelGrid>
          </Section>
        ) : null}
      </div>
      <Prose className="mt-14 md:mt-16">
        <Article
          networks={formatCount(data.networks_tracked)}
          niches={formatCount(adNetworkNiches.length)}
        />
      </Prose>
    </Page>
  );
}
