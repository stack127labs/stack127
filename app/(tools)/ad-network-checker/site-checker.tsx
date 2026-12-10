"use client";

import Link from "next/link";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { AhrefsCredit } from "@/components/ad-networks/ahrefs-credit";
import { NetworkLogo } from "@/components/ad-networks/network-card";
import { DrValue, TrafficMeter } from "@/components/ad-networks/sites-table";
import { ArrowUpRight } from "@/components/icons";
import { ActionButton } from "@/components/ui/action-button";
import { BarList } from "@/components/ui/bars";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { SplitBar } from "@/components/ui/meter";
import { DetailList, Stats } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { Tabs } from "@/components/ui/tabs";
import { TextField } from "@/components/ui/text-field";
import {
  type CheckNetwork,
  type CheckRole,
  type CheckStatus,
  normalizeSite,
  type SiteCheck,
  type SiteCheckResponse,
} from "@/lib/ad-networks/checker-shared";
import { domainAge, formatDay } from "@/lib/ad-networks/site-format";

type Outcome =
  | { kind: "found"; site: SiteCheck; asked: string }
  | { kind: "missing"; domain: string }
  | { kind: "error"; domain: string };

class InputError extends Error {}

async function fetchSite(domain: string, signal: AbortSignal): Promise<SiteCheckResponse> {
  const response = await fetch(`/api/ad-networks/site?domain=${encodeURIComponent(domain)}`, {
    signal,
  });
  const data = await response.json().catch(() => null);
  if (response.status === 400)
    throw new InputError(typeof data?.error === "string" ? data.error : "Enter a domain.");
  if (!response.ok || !data) throw new Error("check failed");
  return data as SiteCheckResponse;
}

/** Puts the checked site in the address (?site=), so the page can be shared or reloaded. */
function rememberSite(domain: string | null) {
  const url = new URL(window.location.href);
  if (domain) url.searchParams.set("site", domain);
  else url.searchParams.delete("site");
  window.history.replaceState(window.history.state, "", url);
}

export function SiteChecker() {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);

  async function check(raw: string) {
    const input = normalizeSite(raw);
    if (!input.ok) {
      setError(input.message);
      return;
    }
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setError(null);
    setValue(input.domain);
    setLoading(input.domain);
    try {
      const data = await fetchSite(input.domain, controller.signal);
      setOutcome(
        data.found
          ? { kind: "found", site: data.site, asked: input.domain }
          : { kind: "missing", domain: data.domain },
      );
      rememberSite(data.found ? data.site.domain : data.domain);
    } catch (caught) {
      if (controller.signal.aborted) return;
      if (caught instanceof InputError) setError(caught.message);
      else {
        setOutcome({ kind: "error", domain: input.domain });
        rememberSite(input.domain);
      }
    } finally {
      if (request.current === controller) {
        request.current = null;
        setLoading(null);
      }
    }
  }

  // A shared link (?site=) checks its site right away.
  useEffect(() => {
    const site = new URL(window.location.href).searchParams.get("site");
    if (site) void check(site);
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    void check(value);
  }

  return (
    <div className="flex flex-col">
      <form className="flex items-start gap-2" noValidate onSubmit={submit}>
        <TextField
          autoCapitalize="none"
          autoComplete="off"
          className="min-w-0 flex-1"
          error={error}
          hideLabel
          inputMode="url"
          label="Website"
          name="site"
          onChange={(event) => {
            setValue(event.target.value);
            if (error) setError(null);
          }}
          placeholder="example.com"
          spellCheck={false}
          type="search"
          value={value}
        />
        <Button aria-busy={loading !== null} type="submit" variant="primary">
          Check
        </Button>
      </form>

      <section aria-busy={loading !== null || undefined} aria-label="Result" className="mt-8">
        <StatusMessage className={loading || note(outcome) ? "mb-6" : "sr-only"}>
          {loading ? `Checking ${loading}…` : (note(outcome) ?? announce(outcome))}
        </StatusMessage>
        <div className={cx("transition-opacity", loading && "opacity-50")}>
          {outcome?.kind === "found" ? (
            <Result key={outcome.site.domain} site={outcome.site} />
          ) : outcome?.kind === "missing" ? (
            <EmptyState
              action={
                <ExternalButton href={adsTxtUrl(outcome.domain)}>Open its ads.txt</ExternalButton>
              }
              title={`We haven't checked ${outcome.domain} yet`}
            />
          ) : outcome?.kind === "error" ? (
            <EmptyState
              action={
                <Button onClick={() => void check(outcome.domain)} variant="secondary">
                  Try again
                </Button>
              }
              kind="error"
              title={`Couldn't check ${outcome.domain}. Try again in a moment.`}
            />
          ) : null}
        </div>
      </section>
    </div>
  );
}

/** A line shown above the result when it's for the parent domain of what was typed. */
function note(outcome: Outcome | null) {
  return outcome?.kind === "found" && outcome.asked !== outcome.site.domain
    ? `${outcome.asked} isn't listed. Showing ${outcome.site.domain}.`
    : null;
}

/** What screen readers hear when a check finishes; hidden on screen. */
function announce(outcome: Outcome | null) {
  if (!outcome) return "";
  if (outcome.kind === "missing") return `We haven't checked ${outcome.domain} yet.`;
  if (outcome.kind === "error") return `Couldn't check ${outcome.domain}.`;
  const live = outcome.site.networks.filter((network) => network.status === "live").length;
  return `${outcome.site.domain}: ${live} live ad ${live === 1 ? "network" : "networks"}.`;
}

/* ---------------- the result ---------------- */

const adsTxtUrl = (domain: string) => `https://${domain}/ads.txt`;
const networkHref = (slug: string) => `/ad-networks/${slug}`;

function ExternalButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      className="inline-flex items-center gap-1.5 text-sm text-fg underline decoration-line-strong underline-offset-3 hover:decoration-current"
      href={href}
      rel="noopener noreferrer nofollow"
      target="_blank"
    >
      {children}
      <ArrowUpRight aria-hidden className="size-3.5" />
    </a>
  );
}

const statusText: Record<CheckStatus, string> = {
  live: "Live",
  stale: "Not seen lately",
  ended: "Ended",
};
const statusDot: Record<CheckStatus, string> = {
  live: "bg-success",
  stale: "bg-warning",
  ended: "bg-faint",
};

/** A small dot and a word, quieter than a badge. */
function Status({ status }: { status: CheckStatus }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 text-sm whitespace-nowrap",
        status === "live" ? "text-fg" : "text-muted",
      )}
    >
      <span aria-hidden className={cx("size-1.5 rounded-full", statusDot[status])} />
      {statusText[status]}
    </span>
  );
}

const roleText: Record<CheckRole, string> = {
  manager: "Ad manager",
  named: "Named as manager",
  seller: "Listed in ads.txt",
  code: "In the ad code",
};

/** "Sep 26", with the year when it isn't this year. */
function day(iso: string | null) {
  if (!iso) return null;
  return formatDay(iso, new Date(iso).getUTCFullYear() !== new Date().getUTCFullYear());
}

/** When the network was on the site: from the first check that found it to now, or to its end. */
function seen(network: CheckNetwork) {
  const from = day(network.firstSeen);
  const to =
    network.status === "live"
      ? "now"
      : day(network.status === "ended" ? (network.endedAt ?? network.lastSeen) : network.lastSeen);
  return from && to ? `${from} – ${to}` : (from ?? to ?? "");
}

function Favicon({ src, domain }: { src: string | null; domain: string }) {
  const [broken, setBroken] = useState(false);
  return (
    <span
      aria-hidden
      className="grid size-6 shrink-0 place-items-center overflow-hidden rounded-sm border border-line bg-surface-2 font-display text-xs font-bold text-muted"
    >
      {src && !broken ? (
        <img
          alt=""
          className="size-4"
          decoding="async"
          loading="lazy"
          onError={() => setBroken(true)}
          referrerPolicy="no-referrer"
          src={src}
        />
      ) : (
        domain.charAt(0).toUpperCase()
      )}
    </span>
  );
}

function Result({ site }: { site: SiteCheck }) {
  return (
    <div className="grid gap-10 border-t border-line pt-8 @3xl:grid-cols-[17rem_minmax(0,1fr)] @3xl:gap-12">
      <Summary site={site} />
      <Inspector site={site} />
    </div>
  );
}

const leadName =
  "font-display text-[1.625rem] leading-tight font-semibold tracking-tight text-accent-text";

/**
 * The answer at the top: the site's ad manager when it has one (tracked or not), else its one
 * live network, else how many networks are live. Never a pick among several.
 */
function Headline({ site }: { site: SiteCheck }) {
  const live = site.networks.filter((network) => network.status === "live");
  const managerRow = site.manager
    ? site.networks.find((network) => network.slug === site.manager?.slug)
    : undefined;
  const single = !site.manager && !site.managerDomain && live.length === 1 ? live[0] : null;
  const shown = managerRow ?? single;
  const others = live.filter((network) => network.slug !== shown?.slug).length;

  let label = "Ad networks";
  let body: ReactNode = <p className="font-display text-xl font-semibold">None found</p>;
  if (site.manager || site.managerDomain) label = "Ad manager";
  else if (single) label = "Ad network";

  if (shown) {
    body = (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <NetworkLogo name={shown.name} size="md" src={shown.logo} />
        <Link
          className={cx(leadName, "hover:underline hover:underline-offset-4")}
          href={networkHref(shown.slug)}
          prefetch={false}
        >
          {shown.name}
        </Link>
        <Status status={shown.status} />
        {others ? <span className="text-sm text-muted">+{others} more</span> : null}
      </div>
    );
  } else if (site.manager) {
    body = (
      <Link
        className={cx(leadName, "hover:underline hover:underline-offset-4")}
        href={networkHref(site.manager.slug)}
        prefetch={false}
      >
        {site.manager.name}
      </Link>
    );
  } else if (site.managerDomain) {
    // A manager I don't track: its domain, as the file names it.
    body = <p className="font-display text-xl font-semibold break-all">{site.managerDomain}</p>;
  } else if (live.length > 1) {
    body = (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="flex -space-x-1.5">
          {live.slice(0, 4).map((network) => (
            <NetworkLogo key={network.slug} name={network.name} size="md" src={network.logo} />
          ))}
        </span>
        <span className={leadName}>{live.length} live</span>
      </div>
    );
  }
  return (
    <div className="mt-6 mb-5">
      <p className="mb-2 text-sm text-muted">{label}</p>
      {body}
    </div>
  );
}

function Summary({ site }: { site: SiteCheck }) {
  const age = site.registered
    ? domainAge({ domain_created_on: site.registered, last_checked_at: site.checkedAt })
    : null;
  const facts = [
    { label: "Traffic", value: <TrafficMeter group={site.traffic} /> },
    site.domainRating !== null && {
      label: "Domain Rating",
      value: <DrValue rating={site.domainRating} />,
    },
    age && {
      label: "Domain age",
      value:
        age.years === null ? (
          age.year
        ) : (
          <>
            {age.years} {age.years === 1 ? "yr" : "yrs"}{" "}
            <span className="font-mono text-xs text-faint">{age.year}</span>
          </>
        ),
    },
    site.niche && {
      label: "Niche",
      value: site.niche.href ? (
        <Link
          className="underline decoration-line-strong underline-offset-3 hover:decoration-current"
          href={site.niche.href}
          prefetch={false}
        >
          {site.niche.name}
        </Link>
      ) : (
        site.niche.name
      ),
    },
    site.platform && { label: "Platform", value: site.platform },
    site.checkedAt && { label: "Checked", value: day(site.checkedAt) },
  ].filter((fact) => !!fact);

  return (
    <div className="flex min-w-0 flex-col">
      <div className="flex items-center justify-between gap-3">
        <a
          className="flex min-w-0 items-center gap-2.5 font-medium hover:underline hover:underline-offset-3"
          href={`https://${site.domain}`}
          rel="noopener noreferrer nofollow"
          target="_blank"
        >
          <Favicon domain={site.domain} src={site.favicon} />
          <span className="truncate">{site.domain}</span>
        </a>
        <ActionButton kind="share" title={`Ad networks on ${site.domain}`} variant="ghost" />
      </div>

      <Headline site={site} />

      <DetailList inline items={facts} />
      {site.domainRating !== null ? <AhrefsCredit className="mt-3" /> : null}
    </div>
  );
}

function Inspector({ site }: { site: SiteCheck }) {
  const items = [
    {
      id: "networks",
      label: <TabLabel count={site.networks.length}>Ad networks</TabLabel>,
      content: <NetworksTab site={site} />,
    },
  ];
  if (site.adsTxt) {
    items.push({
      id: "ads-txt",
      label: <TabLabel count={site.adsTxt.lines}>ads.txt</TabLabel>,
      content: <AdsTxtTab site={site} />,
    });
    if (site.adsTxt.preview?.trim())
      items.push({ id: "raw", label: <>Raw file</>, content: <RawTab site={site} /> });
  }
  return <Tabs className="min-w-0" items={items} keepMounted label="Site details" />;
}

function TabLabel({ children, count }: { children: ReactNode; count: number }) {
  return (
    <>
      {children}
      <span className="tabular ml-1.5 font-mono text-xs text-faint">
        <span className="sr-only">(</span>
        {count.toLocaleString("en-US")}
        <span className="sr-only">)</span>
      </span>
    </>
  );
}

function NetworksTab({ site }: { site: SiteCheck }) {
  if (!site.networks.length)
    return (
      <EmptyState
        action={<ExternalButton href={adsTxtUrl(site.domain)}>Open its ads.txt</ExternalButton>}
        title="No tracked ad network on this site"
      />
    );
  return (
    <DataTable
      columns={[
        {
          key: "network",
          label: "Network",
          type: "name",
          value: (row: CheckNetwork) => ({
            name: row.name,
            href: networkHref(row.slug),
            icon: <NetworkLogo name={row.name} size="sm" src={row.logo} />,
            summary: roleText[row.role],
          }),
        },
        {
          key: "seen",
          label: "Seen",
          render: (row: CheckNetwork) => (
            <span className="tabular font-mono text-xs whitespace-nowrap text-muted">
              {seen(row)}
            </span>
          ),
          value: (row: CheckNetwork) => seen(row),
          hideBelow: "sm",
        },
        {
          key: "status",
          label: "Status",
          // On phones the Seen column is hidden, so its dates sit under the status.
          render: (row: CheckNetwork) => (
            <span className="inline-flex flex-col items-end gap-0.5">
              <Status status={row.status} />
              <span
                aria-hidden
                className="tabular font-mono text-xs whitespace-nowrap text-muted sm:hidden"
              >
                {seen(row)}
              </span>
            </span>
          ),
          value: (row: CheckNetwork) => statusText[row.status],
          className: "text-right",
        },
      ]}
      label={`Ad networks on ${site.domain}`}
      rowKey="slug"
      rows={site.networks}
    />
  );
}

function AdsTxtTab({ site }: { site: SiteCheck }) {
  const ads = site.adsTxt;
  if (!ads) return null;
  const count = (value: number) => value.toLocaleString("en-US");
  return (
    <div className="flex flex-col gap-6">
      <Stats
        items={[
          { label: "Lines", value: count(ads.lines) },
          { label: "Companies", value: count(ads.companies) },
        ]}
        minWidth="8rem"
      />
      {ads.direct + ads.reseller > 0 ? (
        <SplitBar
          format={count}
          label="Seller lines, direct and through resellers"
          segments={[
            { label: "Direct", value: ads.direct, tone: "data-1" },
            { label: "Reseller", value: ads.reseller, tone: "data-2" },
          ]}
        />
      ) : null}
      {ads.top.length ? (
        <div>
          <h3 className="mb-3 text-sm text-muted">Companies with the most lines</h3>
          <BarList
            rows={ads.top.map((seller) => ({
              label: seller.name,
              value: seller.lines,
              display: count(seller.lines),
            }))}
          />
        </div>
      ) : null}
      <ExternalButton href={adsTxtUrl(site.domain)}>Open full file</ExternalButton>
    </div>
  );
}

function RawTab({ site }: { site: SiteCheck }) {
  const preview = (site.adsTxt?.preview ?? "").replace(/\r\n?/g, "\n").trimEnd();
  return (
    <div className="flex flex-col gap-4">
      <CodeBlock
        code={preview}
        highlight={(line) => /^\s*managerdomain\s*=/i.test(line)}
        maxHeight="24rem"
        title={`${site.domain}/ads.txt`}
      />
      <ExternalButton href={adsTxtUrl(site.domain)}>Open full file</ExternalButton>
    </div>
  );
}
