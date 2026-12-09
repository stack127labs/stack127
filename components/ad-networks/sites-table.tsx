"use client";

import Link from "next/link";
import { type MouseEvent, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choices";
import { type Column, DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterBar } from "@/components/ui/filter-bar";
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import { formatCount } from "@/lib/ad-networks/format";
import { AD_NETWORK_DR_FILTER_STEPS } from "@/lib/ad-networks/report";
import {
  domainAge,
  formatDay,
  managerName,
  nicheName,
  type SitesTablePage,
  type SitesTableRow,
  toSitesTablePage,
  trafficStep,
  trafficText,
} from "@/lib/ad-networks/site-format";
import type { AdNetworkSitesResponse, AdNetworkSitesSort } from "@/lib/ad-networks/types";
import { AhrefsCredit } from "./ahrefs-credit";

type View = {
  q: string;
  niche: string;
  network: string;
  dr: string;
  sort: AdNetworkSitesSort;
  page: number;
};

/** The table lists one network's sites, or one niche's. */
export type SitesTableScope = { network: string } | { niche: string };

type Choice = { slug: string; name: string };

/** One empty list for every network table, so effects that depend on it don't rerun. */
const noChoices: readonly Choice[] = [];

const sortLabels: Record<AdNetworkSitesSort, string> = {
  traffic: "Most traffic",
  "highest-dr": "Highest DR",
  "lowest-dr": "Lowest DR",
  oldest: "Oldest domain",
  newest: "Newest domain",
  checked: "Last checked",
  domain: "A to Z",
};
/** The sort menu's order. Sorts without data yet are left out. */
const sortOrder: AdNetworkSitesSort[] = [
  "traffic",
  "highest-dr",
  "lowest-dr",
  "oldest",
  "newest",
  "domain",
];
const drSteps = AD_NETWORK_DR_FILTER_STEPS.map(String);
const maxQuery = 100;

/** The view from the address. A table fixed to one niche ignores `?niche=`, so a stray value
 * can't count as an active filter. */
function readView(
  defaultSort: AdNetworkSitesSort,
  networks: readonly Choice[],
  fixedNiche: boolean,
): View {
  const search = new URLSearchParams(window.location.search);
  const sort = search.get("sort") as AdNetworkSitesSort | null;
  const page = Number(search.get("page"));
  const niche = search.get("niche") ?? "";
  const network = search.get("network") ?? "";
  const dr = search.get("dr") ?? "";
  return {
    q: (search.get("q") ?? "").slice(0, maxQuery),
    niche: !fixedNiche && nicheName(niche) ? niche : "",
    network: networks.some((choice) => choice.slug === network) ? network : "",
    dr: drSteps.includes(dr) ? dr : "",
    sort: sort && sort in sortLabels ? sort : defaultSort,
    page: Number.isInteger(page) && page > 1 && page <= 10000 ? page : 1,
  };
}

function viewSearch(view: View, defaultSort: AdNetworkSitesSort, page = view.page) {
  const params = new URLSearchParams();
  if (view.q.trim()) params.set("q", view.q.trim());
  if (view.niche) params.set("niche", view.niche);
  if (view.network) params.set("network", view.network);
  if (view.dr) params.set("dr", view.dr);
  if (view.sort !== defaultSort) params.set("sort", view.sort);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `?${query}` : "";
}

const isDefault = (view: View, defaultSort: AdNetworkSitesSort) =>
  !view.q.trim() &&
  !view.niche &&
  !view.network &&
  !view.dr &&
  view.sort === defaultSort &&
  view.page === 1;

/** "Not listed", quieter than a value, for facts we haven't collected for this site. */
function NotListed() {
  return <span className="whitespace-nowrap text-faint">Not listed</span>;
}

/** Chrome's popularity group as words and five small steps. */
export function TrafficMeter({ group }: { group: string | null }) {
  const step = trafficStep(group);
  if (!group || !step) return <NotListed />;
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      {/* One element per row keeps the table's HTML small: five rising bars, `step` of them lit. */}
      <span
        aria-hidden
        className="inline-block h-3.5 w-6"
        style={{
          background: `linear-gradient(to right, var(--accent-text) ${step * 20}%, var(--surface-2) 0)`,
          clipPath: "polygon(0 70%, 100% 0, 100% 100%, 0 100%)",
          maskImage:
            "repeating-linear-gradient(to right, var(--text) 0 3.8px, transparent 0 4.8px)",
        }}
      />
      {trafficText(group)}
    </span>
  );
}

/** A Domain Rating with a small bar on the 0 to 100 scale. Unrated sites read "Not yet". */
export function DrValue({ rating }: { rating: number | null }) {
  if (rating === null) return <span className="text-faint">Not yet</span>;
  return (
    <span className="inline-flex items-center justify-end gap-2">
      <span aria-hidden className="h-1 w-8 overflow-hidden rounded-full bg-surface-2 max-sm:hidden">
        <span
          className="block h-full rounded-full bg-accent-text"
          style={{ width: `${rating}%` }}
        />
      </span>
      <span className="w-6 text-right">{rating}</span>
    </span>
  );
}

function AgeValue({ row }: { row: SitesTableRow }) {
  const age = domainAge(row);
  if (!age) return <NotListed />;
  if (age.years === null) return <>{age.year}</>;
  return (
    <span className="whitespace-nowrap">
      {age.years} {age.years === 1 ? "yr" : "yrs"} <span className="text-faint">· {age.year}</span>
    </span>
  );
}

const columns: Column<SitesTableRow>[] = [
  {
    key: "domain",
    label: "Site",
    render: (row) => (
      <span className="flex min-w-36 flex-col gap-0.5">
        {/* Plain text until /ad-network-checker exists here. Then link it again:
            <Link href={checkerHref(row.domain)} prefetch={false}> from @/lib/ad-networks/links,
            with hover:underline hover:underline-offset-3. */}
        <span className="font-medium text-fg [overflow-wrap:anywhere]">{row.domain}</span>
        {row.publisher_name ? (
          <span className="text-[0.8125rem] text-muted">{row.publisher_name}</span>
        ) : null}
      </span>
    ),
  },
  {
    // Niche tables only: the networks each site runs.
    key: "networks",
    label: "Networks",
    render: (row) =>
      row.networks?.length ? (
        <span className="flex min-w-32 flex-col gap-0.5">
          {row.networks.map((network) => (
            <Link
              className="whitespace-nowrap text-fg hover:underline hover:underline-offset-3"
              href={`/ad-networks/${network.slug}`}
              key={network.slug}
              prefetch={false}
            >
              {network.name}
            </Link>
          ))}
        </span>
      ) : (
        <NotListed />
      ),
  },
  {
    key: "niche",
    label: "Niche",
    hideBelow: "md",
    render: (row) => nicheName(row.niche) ?? <NotListed />,
  },
  {
    key: "traffic",
    label: "Traffic",
    render: (row) => <TrafficMeter group={row.traffic_group} />,
  },
  {
    key: "domain_rating",
    label: "DR",
    type: "number",
    render: (row) => <DrValue rating={row.domain_rating} />,
  },
  {
    key: "domain_age",
    label: "Domain age",
    type: "number",
    hideBelow: "md",
    render: (row) => <AgeValue row={row} />,
  },
  {
    key: "platform",
    label: "Platform",
    hideBelow: "lg",
    render: (row) => row.platform ?? <NotListed />,
  },
  {
    key: "manager",
    label: "Ads managed by",
    hideBelow: "lg",
    render: (row) => managerName(row) ?? <NotListed />,
  },
  {
    key: "checked",
    label: "Checked",
    type: "number",
    hideBelow: "lg",
    render: (row) => <span className="text-muted">{formatDay(row.last_checked_at) ?? "—"}</span>,
  },
];

/**
 * A long list of sites, one page at a time. The server renders the first page in the default
 * view, so it is in the HTML. Search, the filters, sort and page load from /api/ad-networks/sites
 * and keep their state in the address (`?q=&niche=&dr=&sort=&page=`). A column shows only when
 * some site in scope has that fact.
 *
 * Scoped to a network, it filters by niche. Scoped to a niche, it filters by network
 * (`?network=`), shows each site's networks and hides the niche column.
 */
export function SitesTable({
  route,
  heading,
  headingId = "sites",
  initial,
  defaultSort,
  scope,
  networks = noChoices,
  noun = "sites",
}: {
  /** The page's address. Page links and shared views add their query to it. */
  route: string;
  heading: string;
  headingId?: string;
  /** The first page in the default view, from `toSitesTablePage` on the server. */
  initial: SitesTablePage;
  /** The sort `initial` was loaded with. */
  defaultSort: AdNetworkSitesSort;
  /** The fixed scope of the whole table: this network, or this niche. */
  scope: SitesTableScope;
  /** Niche tables: the networks to filter by, most sites first. */
  networks?: readonly Choice[];
  /** Words for the count line, such as "sites". */
  noun?: string;
}) {
  const [view, setView] = useState<View>({
    q: "",
    niche: "",
    network: "",
    dr: "",
    sort: defaultSort,
    page: 1,
  });
  const nicheScope = "niche" in scope ? scope.niche : null;
  const networkScope = "network" in scope ? scope.network : null;
  const [data, setData] = useState<SitesTablePage>(initial);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [attempt, setAttempt] = useState(0);
  const section = useRef<HTMLElement>(null);

  // A shared link's view, after hydration, and the back button.
  useEffect(() => {
    const sync = () => setView(readView(defaultSort, networks, nicheScope !== null));
    if (window.location.search) sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [defaultSort, networks, nicheScope]);

  useEffect(() => {
    if (isDefault(view, defaultSort)) {
      setData(initial);
      setStatus("idle");
      return;
    }
    const controller = new AbortController();
    // Wait for a pause in typing; filters, sort and pages load at once.
    const timer = window.setTimeout(
      async () => {
        setStatus("loading");
        const params = new URLSearchParams();
        const network = networkScope ?? view.network;
        const niche = nicheScope ?? view.niche;
        if (network) params.set("network", network);
        if (niche) params.set("niche", niche);
        if (view.q.trim()) params.set("q", view.q.trim().toLowerCase());
        if (view.dr) params.set("dr", view.dr);
        params.set("sort", view.sort);
        if (view.page > 1) params.set("page", String(view.page));
        params.set("pageSize", String(initial.pageSize));
        try {
          const response = await fetch(`/api/ad-networks/sites?${params}`, {
            signal: controller.signal,
          });
          if (!response.ok) throw new Error(String(response.status));
          setData(
            toSitesTablePage((await response.json()) as AdNetworkSitesResponse, {
              networks: Boolean(nicheScope),
            }),
          );
          setStatus("idle");
        } catch {
          if (!controller.signal.aborted) setStatus("error");
        }
      },
      view.q ? 250 : 0,
    );
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
    // `attempt` reruns the same request after "Try again".
  }, [attempt, defaultSort, initial, networkScope, nicheScope, view]);

  const update = (patch: Partial<View>, push = false) => {
    const next = { ...view, page: 1, ...patch };
    const href = `${route}${viewSearch(next, defaultSort)}`;
    if (push) window.history.pushState(null, "", href);
    else window.history.replaceState(null, "", href);
    setView(next);
  };

  // Page links change the view in place instead of reloading the static page.
  const onPagerClick = (event: MouseEvent<HTMLDivElement>) => {
    const link = (event.target as Element).closest("a[href]");
    if (
      !(link instanceof HTMLAnchorElement) ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    const page = Number(new URL(link.href).searchParams.get("page") ?? "1");
    update({ page: Number.isInteger(page) && page > 0 ? page : 1 }, true);
    section.current?.scrollIntoView({ block: "start" });
  };

  // The response says which sorts, filters and columns have data. An active filter stays so it
  // can be cleared.
  const sorts = sortOrder.filter(
    (sort) => sort === defaultSort || data.availableSorts.includes(sort),
  );
  const shownSort = status === "loading" ? view.sort : data.effectiveSort;
  // Niche choices come from the unfiltered first page: a filtered answer lists only its own niche.
  const nicheChoices = [
    ...initial.niches,
    ...(view.niche && !initial.niches.some((niche) => niche.slug === view.niche)
      ? [{ slug: view.niche, name: nicheName(view.niche) ?? view.niche }]
      : []),
  ];
  const showNiche =
    !nicheScope && (initial.availableFilters.includes("niche") || Boolean(view.niche));
  const showNetwork = Boolean(nicheScope && networks.length);
  const showDr = initial.availableFilters.includes("domain_rating") || Boolean(view.dr);
  const shown = columns.filter((column) =>
    column.key === "networks"
      ? Boolean(nicheScope)
      : column.key === "niche"
        ? !nicheScope && data.availableColumns.includes("niche")
        : column.key === "domain" || data.availableColumns.some((key) => key === column.key),
  );
  const activeFilters =
    Number(Boolean(view.niche)) + Number(Boolean(view.network)) + Number(Boolean(view.dr));
  const filtered = Boolean(view.q.trim() || view.niche || view.network || view.dr);
  const clear = () => update({ q: "", niche: "", network: "", dr: "" });

  const first = data.total ? (data.page - 1) * data.pageSize + 1 : 0;
  const last = Math.min(data.total, data.page * data.pageSize);
  const count =
    status === "error"
      ? null
      : data.total
        ? `${formatCount(first)}–${formatCount(last)} of ${formatCount(data.total)} ${noun}`
        : `No ${noun}`;

  return (
    <section aria-labelledby={headingId} className="scroll-mt-20" ref={section}>
      <h2 className="mb-4 text-xl" id={headingId}>
        {heading}
      </h2>
      <FilterBar
        activeFilters={activeFilters}
        count={count}
        filters={
          showNiche || showNetwork || showDr ? (
            <>
              {showNetwork ? (
                <Select
                  label="Network"
                  onChange={(value) => update({ network: value && value !== "any" ? value : "" })}
                  options={[
                    { value: "any", label: "Any network" },
                    ...networks.map((network) => ({ value: network.slug, label: network.name })),
                  ]}
                  searchable
                  value={view.network || "any"}
                />
              ) : null}
              {showNiche ? (
                <ChoiceGroup
                  choices={[
                    { value: "", label: "All" },
                    ...nicheChoices.map((niche) => ({ value: niche.slug, label: niche.name })),
                  ]}
                  label="Niche"
                  look="chips"
                  onChange={(value) => update({ niche: String(value) })}
                  value={view.niche}
                />
              ) : null}
              {showDr ? (
                <ChoiceGroup
                  choices={[
                    { value: "", label: "Any" },
                    ...drSteps.map((step) => ({ value: step, label: `${step}+` })),
                  ]}
                  hint={<AhrefsCredit as="span" />}
                  label="Domain Rating"
                  look="chips"
                  onChange={(value) => update({ dr: String(value) })}
                  value={view.dr}
                />
              ) : null}
            </>
          ) : null
        }
        onClearFilters={() => update({ niche: "", network: "", dr: "" })}
        search={
          <TextField
            autoComplete="off"
            hideLabel
            label="Search sites"
            maxLength={maxQuery}
            onChange={(event) => update({ q: event.target.value.slice(0, maxQuery) })}
            placeholder="Find a site"
            spellCheck={false}
            type="search"
            value={view.q}
          />
        }
        sort={
          sorts.length > 1 ? (
            <Select
              hideLabel
              label="Sort"
              onChange={(value) => value && update({ sort: value as AdNetworkSitesSort })}
              options={sorts.map((sort) => ({ value: sort, label: sortLabels[sort] }))}
              value={shownSort}
            />
          ) : null
        }
      />
      <div className="mt-3">
        {status === "error" ? (
          <EmptyState
            action={<Button onClick={() => setAttempt((n) => n + 1)}>Try again</Button>}
            description="Check your connection and try again."
            kind="error"
            title="Sites could not be loaded"
          />
        ) : !data.rows.length ? (
          filtered ? (
            <EmptyState
              action={<Button onClick={clear}>Show all {noun}</Button>}
              description="Try another part of the domain, or clear the filters."
              title={`No ${noun} match`}
            />
          ) : (
            <EmptyState
              description="Sites show up here once we confirm them from their own ads.txt files or ad code."
              title={`No ${noun} listed yet`}
            />
          )
        ) : (
          <>
            <div
              aria-busy={status === "loading"}
              className={cx("transition-opacity", status === "loading" && "opacity-50")}
            >
              <DataTable columns={shown} label={heading} rowKey="domain" rows={data.rows} />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
              {shown.some((column) => column.key === "domain_rating") ? <AhrefsCredit /> : <span />}
              <div className="max-sm:w-full" onClickCapture={onPagerClick}>
                <Pagination
                  href={(page) => `${route}${viewSearch(view, defaultSort, page)}`}
                  page={data.page}
                  totalPages={data.totalPages}
                />
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
