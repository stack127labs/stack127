"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Button as AriaButton,
  ComboBox,
  Group,
  Input,
  Label,
  ListBox,
  ListBoxItem,
  Popover,
} from "react-aria-components";
import { NetworkLogo } from "@/components/ad-networks/network-card";
import { NicheIcon } from "@/components/ad-networks/niche-icon";
import { Check, ChevronDown, X } from "@/components/icons";
import { ChoiceGroup } from "@/components/ui/choices";
import { type Column, DataTable } from "@/components/ui/data-table";
import { Select } from "@/components/ui/select";
import { controlBox, cx, labelText, popoverBox } from "@/components/ui/styles";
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

const ADSENSE = "google-adsense";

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

/** A multi-select of networks to hide, with type-to-filter. */
function HideNetworks({
  networks,
  value,
  onChange,
}: {
  networks: NicheNetwork[];
  value: string[];
  onChange: (value: string[]) => void;
}) {
  return (
    <ComboBox
      allowsEmptyCollection
      className="flex w-64 min-w-0 flex-col gap-1.5 max-sm:w-full"
      defaultItems={networks.map((network) => ({ id: network.slug, ...network }))}
      menuTrigger="focus"
      onChange={(keys) => onChange(keys.map(String))}
      selectionMode="multiple"
      value={value}
    >
      <Label className={labelText}>Hide networks</Label>
      <Group
        className={cx(
          controlBox,
          "flex h-9 items-center data-focus-within:border-accent-text data-focus-within:ring-2 data-focus-within:ring-accent-text/25",
        )}
      >
        <Input
          autoComplete="off"
          className="h-full min-w-0 flex-1 bg-transparent px-3 text-base outline-none placeholder:text-faint sm:text-[0.9375rem]"
          placeholder="Search networks"
        />
        <AriaButton className="grid h-full w-9 place-items-center text-faint outline-none">
          <ChevronDown aria-hidden className="size-4" />
        </AriaButton>
      </Group>
      <Popover
        className={cx(popoverBox, "min-w-(--trigger-width) p-1")}
        offset={4}
        placement="bottom start"
      >
        <ListBox className="max-h-72 outline-none">
          {(network: NicheNetwork & { id: string }) => (
            <ListBoxItem
              className="group flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-fg outline-none data-focused:bg-surface-2"
              id={network.id}
              textValue={network.name}
            >
              <NetworkLogo name={network.name} size="sm" src={network.logo} />
              <span className="min-w-0 flex-1 truncate">{network.name}</span>
              <Check
                aria-hidden
                className="size-4 shrink-0 text-accent-text opacity-0 group-data-selected:opacity-100"
              />
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </ComboBox>
  );
}

/**
 * Every niche with its sites, its top three networks and the easiest of its networks to join.
 * Hiding networks or setting a traffic range re-ranks each row from the networks still in.
 */
export function NichesTable({ rows, networks }: { rows: NicheRow[]; networks: NicheNetwork[] }) {
  const bySlug = useMemo(() => new Map(networks.map((n) => [n.slug, n])), [networks]);
  const [filters, setFilters] = useState<Filters>(none);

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

  const active = filters.hide.length > 0 || filters.traffic !== "any";
  const others = filters.hide.filter((slug) => slug !== ADSENSE);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <HideNetworks
            networks={networks}
            onChange={(hide) => update({ hide })}
            value={filters.hide}
          />
          {bySlug.has(ADSENSE) ? (
            <ChoiceGroup
              choices={[{ value: ADSENSE, label: "Hide AdSense" }]}
              className="[&_label]:h-9"
              hideLabel
              label="Hide AdSense"
              look="chips"
              multiple
              onChange={(value) =>
                update({
                  hide: (value as string[]).includes(ADSENSE)
                    ? [...filters.hide, ADSENSE]
                    : filters.hide.filter((slug) => slug !== ADSENSE),
                })
              }
              value={filters.hide.includes(ADSENSE) ? [ADSENSE] : []}
            />
          ) : null}
          <Select
            className="w-44 max-sm:flex-1"
            label="Your monthly traffic"
            onChange={(traffic) => update({ traffic: traffic ?? "any" })}
            options={trafficRanges.map(({ value, label }) => ({ value, label }))}
            value={filters.traffic}
          />
          {active ? (
            <button
              className="h-9 rounded-sm px-1 text-sm text-muted hover:text-fg hover:underline hover:underline-offset-3 focus-visible:outline-2 focus-visible:outline-accent-text"
              onClick={() => update(none)}
              type="button"
            >
              Reset
            </button>
          ) : null}
        </div>
        {others.length ? (
          <ul className="flex flex-wrap gap-2">
            {others.map((slug) => {
              const network = bySlug.get(slug);
              if (!network) return null;
              return (
                <li key={slug}>
                  <button
                    aria-label={`Stop hiding ${network.name}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line-strong pr-2 pl-1 text-[0.8125rem] text-fg transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-accent-text"
                    onClick={() => update({ hide: filters.hide.filter((s) => s !== slug) })}
                    type="button"
                  >
                    <NetworkLogo
                      className="rounded-full"
                      name={network.name}
                      size="sm"
                      src={network.logo}
                    />
                    {shortNetworkName(network.name)}
                    <X aria-hidden className="size-3.5 text-muted" />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
      <DataTable
        className={stacked}
        columns={columns}
        label="Ad networks by niche"
        rowKey="slug"
        rows={tableRows}
      />
    </div>
  );
}
