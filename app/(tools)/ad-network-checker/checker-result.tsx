import Link from "next/link";
import type { ReactNode, RefObject } from "react";
import { AdsTxtPreview } from "@/components/ad-networks/ads-txt-preview";
import { AhrefsCredit } from "@/components/ad-networks/ahrefs-credit";
import { HistoryTimeline, type TimelineRow } from "@/components/ad-networks/history-timeline";
import { NetworkLogo } from "@/components/ad-networks/network-card";
import { TrafficMeter } from "@/components/ad-networks/sites-table";
import { ExternalLink } from "@/components/icons";
import { ActionButton } from "@/components/ui/action-button";
import { BarList } from "@/components/ui/bars";
import { Button } from "@/components/ui/button";
import { type Column, DataTable } from "@/components/ui/data-table";
import { SplitBar } from "@/components/ui/meter";
import { SectionHeader } from "@/components/ui/page-parts";
import { Badge, type Stat, Stats } from "@/components/ui/results";

import { StatusMessage } from "@/components/ui/status-message";
import {
  adsTxtUrl,
  allFromAdsTxt,
  eventsFor,
  firstCheck,
  formatDay,
  formatMonth,
  hasChanges,
  isManager,
  leadFor,
  names,
  saysLabel,
  similarNetworks,
  sortedRelationships,
  statusOf,
} from "@/lib/ad-networks/checker";
import { formatCount } from "@/lib/ad-networks/format";
import { checkerHref } from "@/lib/ad-networks/links";
import { domainAge, nicheName } from "@/lib/ad-networks/site-format";
import type { AdNetworkCheckerSiteView, AdNetworkSiteRelationship } from "@/lib/ad-networks/types";

/** Network slug to its logo path (or null), read on the server when the page is built. */
export type Logos = Readonly<Record<string, string | null>>;

type TitleRef = RefObject<HTMLHeadingElement | null>;

const link = "underline decoration-line-strong underline-offset-3 hover:decoration-current";
const networkHref = (slug: string) => `/ad-networks/${slug}`;

/** The result's title: what was checked, focusable so a finished check can move focus to it. */
function ResultTitle({ titleRef, children }: { titleRef: TitleRef; children: ReactNode }) {
  return (
    <h2
      className="text-xl text-pretty outline-none [overflow-wrap:anywhere] md:text-2xl [&_mark]:bg-transparent [&_mark]:text-accent-text"
      ref={titleRef}
      tabIndex={-1}
    >
      {children}
    </h2>
  );
}

function SiteLink({ domain }: { domain: string }) {
  return (
    <a
      className={`inline-flex items-center gap-1 ${link}`}
      href={`https://${domain}`}
      rel="noopener noreferrer nofollow"
      target="_blank"
    >
      {domain}
      <ExternalLink aria-hidden className="size-3.5" />
    </a>
  );
}

/* ---------------- found ---------------- */

function Lead({ view }: { view: AdNetworkCheckerSiteView }) {
  return (
    <p className="max-w-prose text-[0.9375rem] leading-relaxed text-muted">
      {leadFor(view).map((part, position) => (
        <span key={position}>
          {part.manager ? (
            <>
              <span className="text-fg">{view.site.domain}</span> runs{" "}
              <Link
                className={`font-medium text-fg ${link}`}
                href={networkHref(part.manager.slug)}
                prefetch={false}
              >
                {part.manager.name}
              </Link>
            </>
          ) : null}
          {part.text}
        </span>
      ))}
    </p>
  );
}

function facts(view: AdNetworkCheckerSiteView): Stat[] {
  const { site } = view;
  const age = domainAge(site);
  const niche = nicheName(site.niche);
  const items: (Stat | null)[] = [
    // Only a MANAGERDOMAIN line names the main ad network.
    site.managed_by
      ? {
          label: "Main ad network",
          value: (
            <Link className={link} href={networkHref(site.managed_by.slug)} prefetch={false}>
              {site.managed_by.name}
            </Link>
          ),
        }
      : null,
    site.traffic_group
      ? { label: "Traffic", value: <TrafficMeter group={site.traffic_group} /> }
      : null,
    typeof site.domain_rating === "number"
      ? {
          label: "Domain rating",
          value: site.domain_rating,
          note: site.domain_rating_checked_on
            ? formatDay(site.domain_rating_checked_on)
            : undefined,
        }
      : null,
    niche && site.niche
      ? {
          label: "Niche",
          value: (
            <Link className={link} href={`/ad-networks/niches/${site.niche}`} prefetch={false}>
              {niche}
            </Link>
          ),
        }
      : null,
    site.platform ? { label: "Platform", value: site.platform } : null,
    age
      ? {
          label: "Domain registered",
          value: age.year,
          note:
            age.years !== null ? `${age.years} ${age.years === 1 ? "yr" : "yrs"} old` : undefined,
        }
      : null,
    site.publisher_name ? { label: "Publisher", value: site.publisher_name } : null,
  ];
  return items.filter((item): item is Stat => item !== null);
}

function networkColumns(
  view: AdNetworkCheckerSiteView,
  logos: Logos,
): Column<AdNetworkSiteRelationship>[] {
  return [
    {
      key: "name",
      label: "Network",
      render: (row) => (
        <span className="flex min-w-44 items-center gap-3">
          <NetworkLogo name={row.name} src={logos[row.slug] ?? null} />
          <span className="flex min-w-0 flex-col">
            <Link
              className="font-medium text-fg hover:underline hover:underline-offset-3"
              href={networkHref(row.slug)}
              prefetch={false}
            >
              {row.name}
            </Link>
            {isManager(view, row) && row.status === "confirmed" ? (
              <span className="text-[0.8125rem] text-muted">Main ad network</span>
            ) : null}
          </span>
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (row) => {
        const status = statusOf(row);
        return (
          <span className="flex flex-col items-start gap-1">
            <Badge className="whitespace-nowrap" tone={status.tone}>
              {status.label}
            </Badge>
            {status.note ? (
              <span className="text-[0.8125rem] whitespace-nowrap text-muted">{status.note}</span>
            ) : null}
          </span>
        );
      },
    },
    {
      key: "since",
      label: "Since",
      render: (row) => (
        <span className="whitespace-nowrap">{formatMonth(row.first_confirmed_at)}</span>
      ),
    },
    {
      key: "says",
      label: "What its ads.txt says",
      render: (row) => <span className="text-muted">{saysLabel(view, row)}</span>,
    },
  ];
}

/** The answer: the site, the sentence about who runs its ads, its facts and its networks. */
export function FoundResult({
  view,
  logos,
  titleRef,
}: {
  view: AdNetworkCheckerSiteView;
  logos: Logos;
  titleRef: TitleRef;
}) {
  const { site } = view;
  const items = facts(view);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <ResultTitle titleRef={titleRef}>
            Ad networks on <mark>{site.domain}</mark>
          </ResultTitle>
          {/* The address bar already holds this site's link (?site=). */}
          <ActionButton kind="share" label="Copy link" />
        </div>
        <p className="flex flex-wrap items-center gap-x-2 text-[0.8125rem] text-faint">
          {site.last_checked_at ? (
            <>
              <span>Checked {formatDay(site.last_checked_at)}</span>
              <span aria-hidden>·</span>
            </>
          ) : null}
          <SiteLink domain={site.domain} />
        </p>
      </div>
      <Lead view={view} />
      {items.length ? (
        <div className="flex flex-col gap-2">
          {/* Words, not big numbers, so a light grid rather than Stats tiles. */}
          <dl className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-x-6 gap-y-4 border-y border-line py-4">
            {items.map((item) => (
              <div className="flex min-w-0 flex-col gap-0.5" key={String(item.label)}>
                <dt className="text-[0.8125rem] text-muted">{item.label}</dt>
                <dd className="font-medium [overflow-wrap:anywhere]">{item.value}</dd>
                {item.note ? <dd className="text-xs text-faint">{item.note}</dd> : null}
              </div>
            ))}
          </dl>
          {typeof site.domain_rating === "number" ? <AhrefsCredit prefix="DR is" /> : null}
        </div>
      ) : null}
      <div className="flex flex-col gap-2">
        <h3 className="text-base">
          {allFromAdsTxt(view) ? "Networks in its ads.txt file" : "Networks we found on the site"}
        </h3>
        <DataTable
          columns={networkColumns(view, logos)}
          label={`Ad networks on ${site.domain}`}
          rowKey="slug"
          rows={sortedRelationships(view)}
        />
        {/* data-gate: the ads-txt-summary run saves the full seller list that fills this count. */}
        {view.other_sellers ? (
          <p className="text-[0.8125rem] text-muted">
            Its ads.txt also lists {formatCount(view.other_sellers)} other ad{" "}
            {view.other_sellers === 1 ? "seller" : "sellers"}.
            {site.managed_by
              ? ` Most of them work through ${site.managed_by.name}, so we don't count them as separate networks.`
              : " We don't count them as separate networks."}
          </p>
        ) : null}
      </div>
    </div>
  );
}

/* ---------------- sections under the tool ---------------- */

function Section({
  id,
  title,
  note,
  children,
}: {
  id: string;
  title: string;
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="border-t border-line pt-8">
      <SectionHeader id={id} note={note} title={title} />
      {children}
    </section>
  );
}

function timelineTone(view: AdNetworkCheckerSiteView, row: AdNetworkSiteRelationship) {
  if (row.status === "ended") return "ended";
  if (row.status === "stale") return "stale";
  return isManager(view, row) ? "main" : "current";
}

function HistorySection({ view }: { view: AdNetworkCheckerSiteView }) {
  const rows: TimelineRow[] = sortedRelationships(view).flatMap((row) => {
    const from = row.first_confirmed_at;
    if (!from) return [];
    return [
      {
        label: row.name,
        from: from.slice(0, 7),
        to:
          row.status === "ended"
            ? (row.last_confirmed_at ?? row.ended_at ?? from).slice(0, 7)
            : null,
        tone: timelineTone(view, row),
        note: row.status === "stale" ? "verification stale" : undefined,
      },
    ];
  });
  const events = eventsFor(view);
  const start = firstCheck(view);
  const end = (view.site.last_checked_at ?? new Date().toISOString()).slice(0, 7);
  return (
    <Section
      id="checker-history"
      note={
        allFromAdsTxt(view)
          ? "When each network first and last appeared in its ads.txt file."
          : "When we first and last confirmed each network on the site."
      }
      title="How have its ad networks changed?"
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {rows.length ? <HistoryTimeline end={end} rows={rows} /> : null}
        {events.length ? (
          <ol className="flex flex-col divide-y divide-line border-y border-line">
            {events.map((event, position) => (
              <li className="flex gap-4 py-2.5 text-sm" key={position}>
                <span className="tabular w-20 shrink-0 text-muted">{event.date}</span>
                <span>{event.text}</span>
              </li>
            ))}
          </ol>
        ) : null}
      </div>
      {start ? (
        <p className="mt-4 text-[0.8125rem] text-muted">
          Our checks of this site started on {formatDay(start)}. A network found on that first check
          may have been there for years.
        </p>
      ) : null}
    </Section>
  );
}

function AdsTxtSection({ view }: { view: AdNetworkCheckerSiteView }) {
  const { domain, last_checked_at: checkedAt } = view.site;
  // Seller lines of networks confirmed live read brighter; stale and ended networks don't.
  const live = [
    ...new Set(
      view.relationships
        .filter((row) => row.status === "confirmed")
        .flatMap((row) => row.ad_system_domains ?? []),
    ),
  ];
  const summary = view.ads_txt_summary;
  const preview = view.ads_txt_preview ?? summary?.preview ?? null;
  const sellers = summary?.top_sellers.slice(0, 5) ?? [];
  const shown = preview
    ? preview
        .replace(/\r\n?/g, "\n")
        .split("\n")
        .filter((line) => line.trim()).length
    : 0;
  const more = summary && preview ? Math.max(0, summary.lines - shown) : 0;
  return (
    <Section
      id="checker-ads-txt"
      note={
        checkedAt
          ? `The public list of companies allowed to sell its ad space, as we read it on ${formatDay(checkedAt)}.`
          : "The public list of companies allowed to sell its ad space."
      }
      title="What is in its ads.txt file?"
    >
      <div className="grid items-start gap-8 lg:grid-cols-2">
        {summary ? (
          <div className="flex min-w-0 flex-col gap-6">
            <Stats
              items={[
                { label: "Lines", value: formatCount(summary.lines) },
                { label: "Companies", value: formatCount(summary.companies) },
                { label: "Direct", value: formatCount(summary.direct) },
                { label: "Resellers", value: formatCount(summary.reseller) },
              ]}
              minWidth="4.5rem"
            />
            {summary.direct + summary.reseller ? (
              <SplitBar
                format={formatCount}
                label="Direct and reseller lines"
                segments={[
                  { label: "Direct", value: summary.direct, tone: "accent" },
                  { label: "Reseller", value: summary.reseller, tone: "neutral" },
                ]}
              />
            ) : null}
            {sellers.length ? (
              <div className="flex flex-col gap-3">
                <h3 className="text-sm font-medium text-muted">Companies with the most lines</h3>
                <BarList
                  rows={sellers.map((seller) => ({
                    label: seller.name,
                    value: seller.lines,
                    display: formatCount(seller.lines),
                  }))}
                />
              </div>
            ) : null}
          </div>
        ) : null}
        {preview ? (
          <AdsTxtPreview
            className="min-w-0"
            fileHref={adsTxtUrl(domain)}
            highlight={live}
            label="First lines of the ads.txt file"
            more={more}
            text={preview}
          />
        ) : null}
      </div>
    </Section>
  );
}

function SimilarSection({ view }: { view: AdNetworkCheckerSiteView }) {
  const matched = similarNetworks(view);
  const niche = view.basis === "niche" ? nicheName(view.site.niche) : null;
  const sameSize =
    Boolean(view.site.traffic_group) &&
    view.similar_sites.every((site) => site.traffic_group === view.site.traffic_group);
  const what = matched.length === 1 ? matched[0]?.name : "the same networks";
  const kind = niche ? `${niche.toLowerCase()} sites` : "sites";
  // Links to every network read as a wall when a site runs many, so they stay for one or two.
  const links = [
    ...(matched.length <= 2
      ? matched.map((network) => ({
          href: networkHref(network.slug),
          label: `${network.name} sites`,
        }))
      : []),
    ...(niche && view.site.niche
      ? [{ href: `/ad-networks/niches/${view.site.niche}`, label: `${niche.toLowerCase()} sites` }]
      : []),
  ];
  return (
    <Section
      id="checker-similar"
      note={`Other ${kind}${sameSize ? " of the same size" : ""} that run ${names(matched, "or")}.`}
      title={`Which ${niche ? "similar" : "other"} sites use ${what}?`}
    >
      <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        {view.similar_sites.map((site) => (
          <li
            className="flex items-center justify-between gap-3 border-b border-line py-2.5 text-sm"
            key={site.domain}
          >
            {/* The checker catches this click and checks the site in place. */}
            <a
              className={`min-w-0 font-medium [overflow-wrap:anywhere] ${link}`}
              href={checkerHref(site.domain)}
            >
              {site.domain}
            </a>
            <span className="shrink-0 text-[0.8125rem] text-muted">
              <TrafficMeter group={site.traffic_group} />
            </span>
          </li>
        ))}
      </ul>
      {links.length ? (
        <p className="mt-4 text-[0.8125rem] text-muted">
          See all{" "}
          {links.map((item, position) => (
            <span key={item.href}>
              {position ? (position === links.length - 1 ? " or all " : ", ") : null}
              <Link className={link} href={item.href} prefetch={false}>
                {item.label}
              </Link>
            </span>
          ))}
          .
        </p>
      ) : null}
    </Section>
  );
}

/** The longer parts of a found site's result, under the tool: history, ads.txt, similar sites. */
export function CheckerSections({ view }: { view: AdNetworkCheckerSiteView }) {
  const history = hasChanges(view);
  const adsTxt = Boolean(view.ads_txt_summary || view.ads_txt_preview);
  const similar = view.similar_sites.length > 0;
  if (!history && !adsTxt && !similar) return null;
  return (
    <div className="mt-12 flex flex-col gap-12">
      {/* data-gate: recorded events (joins and departures) fill the history. */}
      {history ? <HistorySection view={view} /> : null}
      {/* data-gate: the ads-txt-summary run fills the counts, top sellers and file preview. */}
      {adsTxt ? <AdsTxtSection view={view} /> : null}
      {similar ? <SimilarSection view={view} /> : null}
    </div>
  );
}

/* ---------------- other outcomes ---------------- */

/** A domain we have no record of. Unknown, not network-free. */
export function MissingResult({ domain, titleRef }: { domain: string; titleRef: TitleRef }) {
  return (
    <div className="flex flex-col gap-3">
      <ResultTitle titleRef={titleRef}>
        No record of <mark>{domain}</mark>
      </ResultTitle>
      <p className="max-w-prose text-[0.9375rem] leading-relaxed text-muted">
        We haven&apos;t confirmed an ad network we track on this site. That doesn&apos;t mean it
        runs none:{" "}
        <a
          className={`text-fg ${link}`}
          href={adsTxtUrl(domain)}
          rel="noopener noreferrer nofollow"
          target="_blank"
        >
          open its ads.txt file
        </a>{" "}
        to see who it names.
      </p>
    </div>
  );
}

export function ErrorResult({
  domain,
  message,
  onRetry,
  titleRef,
}: {
  domain: string;
  message: string;
  onRetry: () => void;
  titleRef: TitleRef;
}) {
  return (
    <div className="flex flex-col items-start gap-3">
      <ResultTitle titleRef={titleRef}>
        Couldn&apos;t check <mark>{domain}</mark>
      </ResultTitle>
      <StatusMessage tone="danger">{message}</StatusMessage>
      <Button onClick={onRetry}>Try again</Button>
    </div>
  );
}
