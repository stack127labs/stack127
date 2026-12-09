"use client";

import Link from "next/link";
import { NicheIcon } from "@/components/ad-networks/niche-icon";
import { type Column, DataTable } from "@/components/ui/data-table";
import { formatCount, formatPercent } from "@/lib/ad-networks/format";
import type { AdNetworkNicheSlug } from "@/lib/ad-networks/niches";

export type NicheTableRow = {
  slug: AdNetworkNicheSlug;
  name: string;
  /** The niche's page, once it is published. */
  href?: string;
  sites: number;
  live: number;
  /** Share of all listed sites, 0 to 1. */
  share: number;
  /** The biggest niche's share, so bars are drawn against it. */
  maxShare: number;
  /** The three networks on the most of the niche's sites. `share` is 0 to 100. */
  top: { slug: string; name: string; share: number }[];
  /** The easiest of those three to join, with its rule in words. */
  easiest: { slug: string; name: string; rule: string } | null;
};

const link = "text-fg underline decoration-line-strong underline-offset-3 hover:decoration-current";

const columns: Column<NicheTableRow>[] = [
  {
    key: "name",
    label: "Niche",
    sortable: true,
    render: (row) => (
      <span className="flex min-w-36 items-center gap-2.5">
        <NicheIcon className="size-4 shrink-0 text-faint" slug={row.slug} />
        {row.href ? (
          <Link
            className="font-medium text-fg hover:underline hover:underline-offset-3"
            href={row.href}
            prefetch={false}
          >
            {row.name}
          </Link>
        ) : (
          <span className="font-medium">{row.name}</span>
        )}
      </span>
    ),
  },
  {
    key: "sites",
    label: "Sites",
    type: "number",
    sortable: true,
    render: (row) => (
      <span className="flex flex-col items-end leading-tight">
        {formatCount(row.sites)}
        <span className="text-xs text-faint">{formatCount(row.live)} live</span>
      </span>
    ),
  },
  {
    key: "share",
    label: "Share of all sites",
    type: "number",
    sortable: true,
    hideBelow: "md",
    // One decimal for every row (the share cell type rounds 10% and up to whole numbers).
    render: (row) => (
      <span className="inline-flex items-center justify-end gap-2.5">
        <span aria-hidden className="h-1.5 w-16 overflow-hidden rounded-full bg-surface-2">
          <span
            className="block h-full rounded-full bg-accent-text"
            style={{ width: `${row.maxShare ? (row.share / row.maxShare) * 100 : 0}%` }}
          />
        </span>
        <span className="w-12 text-right">{(row.share * 100).toFixed(1)}%</span>
      </span>
    ),
  },
  {
    key: "top",
    label: "Top networks",
    render: (row) => (
      <span className="flex min-w-52 flex-wrap gap-x-3 gap-y-0.5">
        {row.top.map((network) => (
          <span className="whitespace-nowrap" key={network.slug}>
            <Link className={link} href={`/ad-networks/${network.slug}`} prefetch={false}>
              {network.name}
            </Link>{" "}
            <span className="tabular font-mono text-xs text-muted">
              {formatPercent(network.share)}
            </span>
          </span>
        ))}
      </span>
    ),
  },
  {
    key: "easiest",
    label: "Easiest of these to join",
    hideBelow: "lg",
    render: (row) =>
      row.easiest ? (
        <span className="flex max-w-[28rem] min-w-48 flex-col gap-0.5">
          <Link className={link} href={`/ad-networks/${row.easiest.slug}`} prefetch={false}>
            {row.easiest.name}
          </Link>
          <span className="text-[0.8125rem] text-muted">{row.easiest.rule}</span>
        </span>
      ) : (
        <span className="text-faint">—</span>
      ),
  },
];

/** Every niche with its sites, its share of all sites, its top three networks and the easiest of those to join. */
export function NichesTable({ rows }: { rows: NicheTableRow[] }) {
  return <DataTable columns={columns} label="Ad networks by niche" rowKey="slug" rows={rows} />;
}
