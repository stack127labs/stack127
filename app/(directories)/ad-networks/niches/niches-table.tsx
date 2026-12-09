"use client";

import Link from "next/link";
import { NetworkLogo } from "@/components/ad-networks/network-card";
import { NicheIcon } from "@/components/ad-networks/niche-icon";
import { type Column, DataTable } from "@/components/ui/data-table";
import { formatPercent } from "@/lib/ad-networks/format";
import type { AdNetworkNicheSlug } from "@/lib/ad-networks/niches";

export type NicheTableRow = {
  slug: AdNetworkNicheSlug;
  name: string;
  /** The niche's page, once it is published. */
  href?: string;
  sites: number;
  /** The three networks on the most of the niche's sites. `share` is 0 to 100. */
  top: { slug: string; name: string; logo: string | null; share: number }[];
  /** The easiest of those three to join, with its traffic minimum in a few words. */
  easiest: { slug: string; name: string; rule: string } | null;
};

// Network names stay plain text until hovered, so a row of three reads calmly.
const link = "text-fg hover:underline hover:underline-offset-3";

const columns: Column<NicheTableRow>[] = [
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
    render: (row) => (
      <span className="flex flex-col gap-1.5 lg:grid lg:grid-cols-[repeat(3,minmax(0,11rem))] lg:gap-x-4">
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
    ),
  },
  {
    key: "easiest",
    label: "Easiest to join",
    hideBelow: "md",
    render: (row) =>
      row.easiest ? (
        <span className="whitespace-nowrap">
          <Link className={link} href={`/ad-networks/${row.easiest.slug}`} prefetch={false}>
            {row.easiest.name}
          </Link>
          <span className="text-muted"> · {row.easiest.rule}</span>
        </span>
      ) : (
        <span className="text-faint">
          <span aria-hidden>—</span>
          <span className="sr-only">None of these publishes a traffic minimum</span>
        </span>
      ),
  },
];

/** Every niche with its sites, its top three networks and the easiest of those to join. */
export function NichesTable({ rows }: { rows: NicheTableRow[] }) {
  return (
    <DataTable
      // Narrower cell padding on phones, so three columns fit without scrolling sideways.
      className="max-sm:[&_td]:px-2.5 max-sm:[&_th]:px-2.5"
      columns={columns}
      label="Ad networks by niche"
      rowKey="slug"
      rows={rows}
    />
  );
}
