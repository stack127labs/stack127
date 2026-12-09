"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { NetworkLogo } from "@/components/ad-networks/network-card";
import { NicheIcon } from "@/components/ad-networks/niche-icon";
import { ChoiceGroup } from "@/components/ui/choices";
import { type Column, DataTable } from "@/components/ui/data-table";
import { FilterBar } from "@/components/ui/filter-bar";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import { formatPercent, shortNetworkName } from "@/lib/ad-networks/format";
import type { AdNetworkNicheSlug } from "@/lib/ad-networks/niches";

export type NicheRow = {
  slug: AdNetworkNicheSlug;
  name: string;
  /** The niche's page, once it is published. */
  href?: string;
  sites: number;
  /** Its networks, most sites first. `share` is 0 to 100. */
  networks: { slug: string; share: number; count: number }[];
};

export type NicheNetwork = {
  slug: string;
  name: string;
  logo: string | null;
  /** The stored monthly traffic minimum. Null when it publishes none, or only a revenue rule. */
  min: { amount: number; unit: string } | null;
  /** The minimum in a few words: "25K pageviews/mo", "No minimum". */
  rule: string | null;
};

type Filters = { hide: string[]; traffic: string };

/**
 * Monthly traffic ranges. A network drops out when its minimum is above the top of the range;
 * "Under 10K" stops short of 10K, so a 10K minimum is already out of reach.
 */
const trafficRanges = [
  { value: "any", label: "Any", top: Number.POSITIVE_INFINITY },
  { value: "under-10k", label: "Under 10K", top: 9_999 },
  { value: "10k-50k", label: "10K–50K", top: 50_000 },
  { value: "50k-100k", label: "50K–100K", top: 100_000 },
  { value: "100k-250k", label: "100K–250K", top: 250_000 },
  { value: "250k-1m", label: "250K–1M", top: 1_000_000 },
  { value: "1m-plus", label: "1M+", top: Number.POSITIVE_INFINITY },
] as const;

const none: Filters = { hide: [], traffic: "any" };

/** The filters in the address, ignoring unknown networks and ranges. */
function readFilters(known: Set<string>): Filters {
  const search = new URLSearchParams(window.location.search);
  const hide = [
    ...new Set((search.get("hide") ?? "").split(",").filter((slug) => known.has(slug))),
  ];
  const traffic = search.get("traffic") ?? "";
  return {
    hide,
    traffic: trafficRanges.some((range) => range.value === traffic) ? traffic : "any",
  };
}

function filtersHref(filters: Filters) {
  const search = new URLSearchParams();
  if (filters.hide.length) search.set("hide", filters.hide.join(","));
  if (filters.traffic !== "any") search.set("traffic", filters.traffic);
  // Keep the commas readable in a shared link.
  const query = search.toString().replaceAll("%2C", ",");
  return query ? `${window.location.pathname}?${query}` : window.location.pathname;
}

type Shown = { slug: string; name: string; logo: string | null; share: number };

type TableRow = {
  slug: AdNetworkNicheSlug;
  name: string;
  href?: string;
  sites: number;
  top: Shown[];
  easiest: { slug: string; name: string; rule: string } | null;
};

// Network names stay plain text until hovered, so a row of three reads calmly.
const link = "text-fg hover:underline hover:underline-offset-3";

const columns: Column<TableRow>[] = [
  {
    key: "name",
    label: "Niche",
    sortable: true,
    render: (row) => (
      <span className="flex items-center gap-2.5 sm:min-w-36">
        <NicheIcon className="size-4 shrink-0 text-faint max-sm:hidden" slug={row.slug} />
        {row.href ? (
          <Link className={`font-medium ${link}`} href={row.href} prefetch={false}>
            {row.name}
          </Link>
        ) : (
          <span className="font-medium">{row.name}</span>
        )}
      </span>
    ),
  },
  { key: "sites", label: "Sites", type: "number", sortable: true },
  {
    key: "top",
    label: "Top networks",
    className: "max-md:col-span-2 max-md:pt-0 max-md:pb-1.5",
    render: (row) =>
      row.top.length ? (
        <span className="flex flex-wrap gap-x-4 gap-y-1.5 md:flex-col md:flex-nowrap lg:grid lg:grid-cols-[repeat(3,minmax(0,11rem))] lg:gap-x-4">
          {row.top.map((network) => (
            <span className="flex items-center gap-2 whitespace-nowrap" key={network.slug}>
              <NetworkLogo name={network.name} size="sm" src={network.logo} />
              <Link className={link} href={`/ad-networks/${network.slug}`} prefetch={false}>
                {network.name}
              </Link>
              <span className="tabular text-muted">{formatPercent(network.share)}</span>
            </span>
          ))}
        </span>
      ) : (
        <span className="text-muted">No networks left</span>
      ),
  },
  {
    key: "easiest",
    label: "Easiest to join",
    className: "max-md:col-span-2 max-md:pt-1",
    render: (row) => (
      <span className="flex flex-wrap items-baseline gap-x-2">
        {/* The column header is hidden on phones, where this cell sits under the networks. */}
        <span className="text-xs text-muted md:hidden">Easiest to join</span>
        {row.easiest ? (
          <span className="whitespace-nowrap">
            <Link className={link} href={`/ad-networks/${row.easiest.slug}`} prefetch={false}>
              {row.easiest.name}
            </Link>
            <span className="text-muted"> · {row.easiest.rule}</span>
          </span>
        ) : (
          <span className="text-faint">
            <span aria-hidden>—</span>
            <span className="sr-only">None publishes a traffic minimum</span>
          </span>
        )}
      </span>
    ),
  },
];

// Phones: each row becomes two lines and a block. Niche and sites side by side, then the top
// networks, then the easiest to join, so no column is dropped and nothing scrolls sideways.
const stacked = cx(
  "max-sm:[&_td]:px-2.5 max-sm:[&_th]:px-2.5",
  "max-md:[&_table]:block max-md:[&_tbody]:block max-md:[&_thead]:block",
  "max-md:[&_tr]:grid max-md:[&_tr]:grid-cols-[minmax(0,1fr)_auto]",
  "max-md:[&_thead_th:nth-child(n+3)]:hidden",
  "max-md:[&_tbody_tr>*]:border-b-0 max-md:[&_tbody_tr]:border-b max-md:[&_tbody_tr]:border-line",
  "max-md:[&_tbody_tr:last-child]:border-b-0",
);

/**
 * Every niche with its sites, its top three networks and the easiest of its networks to join.
 * Hiding networks or setting a traffic range re-ranks each row from the networks still in.
 */
export function NichesTable({ rows, networks }: { rows: NicheRow[]; networks: NicheNetwork[] }) {
  const bySlug = useMemo(() => new Map(networks.map((n) => [n.slug, n])), [networks]);
  const [filters, setFilters] = useState<Filters>(none);
  const [query, setQuery] = useState("");

  // A shared link's filters, after hydration, and the back and forward buttons.
  useEffect(() => {
    const known = new Set(bySlug.keys());
    const sync = () => setFilters(readFilters(known));
    if (window.location.search) sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [bySlug]);

  const update = (patch: Partial<Filters>) => {
    const next = { ...filters, ...patch };
    window.history.pushState(null, "", filtersHref(next));
    setFilters(next);
  };

  const tableRows = useMemo<TableRow[]>(() => {
    const hidden = new Set(filters.hide);
    const top = trafficRanges.find((range) => range.value === filters.traffic)?.top;
    const isIn = (slug: string) => {
      if (hidden.has(slug)) return false;
      const min = bySlug.get(slug)?.min;
      return !(min && top !== undefined && min.amount > top);
    };
    return rows.map((row) => {
      const left = row.networks.filter((network) => isIn(network.slug));
      // The lowest traffic minimum among networks on at least 1% of the niche's sites. A tie goes
      // to the network more of its sites run.
      const easiest = left
        .filter((network) => network.share >= 1 && bySlug.get(network.slug)?.min)
        .sort(
          (a, b) =>
            (bySlug.get(a.slug)?.min?.amount ?? 0) - (bySlug.get(b.slug)?.min?.amount ?? 0) ||
            b.share - a.share,
        )[0];
      const info = (slug: string) => bySlug.get(slug);
      return {
        slug: row.slug,
        name: row.name,
        href: row.href,
        sites: row.sites,
        top: left.slice(0, 3).map((network) => ({
          slug: network.slug,
          name: shortNetworkName(info(network.slug)?.name ?? network.slug),
          logo: info(network.slug)?.logo ?? null,
          share: network.share,
        })),
        easiest: easiest
          ? {
              slug: easiest.slug,
              name: shortNetworkName(info(easiest.slug)?.name ?? easiest.slug),
              rule: info(easiest.slug)?.rule ?? "",
            }
          : null,
      };
    });
  }, [bySlug, filters, rows]);

  const needle = query.trim().toLowerCase();
  const shown = needle
    ? tableRows.filter((row) => row.name.toLowerCase().includes(needle))
    : tableRows;
  const activeFilters = Number(filters.hide.length > 0) + Number(filters.traffic !== "any");

  return (
    <div className="flex flex-col gap-3">
      <FilterBar
        activeFilters={activeFilters}
        count={
          shown.length === rows.length
            ? `${rows.length} niches`
            : `${shown.length} of ${rows.length} niches`
        }
        filters={
          <>
            <ChoiceGroup
              choices={trafficRanges.map(({ value, label }) => ({ value, label }))}
              hint="Networks that ask for more drop out."
              label="Your monthly traffic"
              look="chips"
              onChange={(value) => update({ traffic: String(value) })}
              value={filters.traffic}
            />
            <ChoiceGroup
              choices={[...networks]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((network) => ({ value: network.slug, label: shortNetworkName(network.name) }))}
              label="Hide networks"
              look="chips"
              multiple
              onChange={(value) => update({ hide: value as string[] })}
              value={filters.hide}
            />
          </>
        }
        onClearFilters={() => update(none)}
        search={
          <TextField
            autoComplete="off"
            hideLabel
            label="Find a niche"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find a niche"
            spellCheck={false}
            type="search"
            value={query}
          />
        }
      />
      <DataTable
        className={stacked}
        columns={columns}
        label="Ad networks by niche"
        rowKey="slug"
        rows={shown}
      />
    </div>
  );
}
