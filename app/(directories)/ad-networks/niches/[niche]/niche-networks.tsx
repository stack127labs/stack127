"use client";

import Link from "next/link";
import { NetworkLogo } from "@/components/ad-networks/network-card";
import { type Column, DataTable } from "@/components/ui/data-table";
import { formatCount, formatPercent } from "@/lib/ad-networks/format";

export type NicheNetworkRow = {
  slug: string;
  name: string;
  /** From `networkLogo(slug)` on the server. */
  logo: string | null;
  /** The niche's sites that run it. */
  sites: number;
  /** Share of the niche's sites, 0 to 1. */
  share: number;
  /** What it takes to join, or null when the network doesn't say. */
  rule: string | null;
  /** Monthly traffic needed, for sorting by how easy it is to join. Null sorts last. */
  ruleRank: number | null;
};

/** The niche's networks, most sites first. Sort by "To join" for the easiest first. */
export function NicheNetworks({ rows, noun }: { rows: NicheNetworkRow[]; noun: string }) {
  const top = Math.max(0, ...rows.map((row) => row.share));
  const columns: Column<NicheNetworkRow>[] = [
    {
      key: "name",
      label: "Network",
      sortable: true,
      render: (row) => (
        <span className="flex min-w-40 items-center gap-2.5">
          <NetworkLogo className="size-6 [&_img]:size-4" name={row.name} src={row.logo} />
          <span className="flex min-w-0 flex-col gap-0.5">
            <Link
              className="font-medium text-fg hover:underline hover:underline-offset-3"
              href={`/ad-networks/${row.slug}`}
              prefetch={false}
            >
              {row.name}
            </Link>
            {/* The To join column is hidden on phones; its rule shows here instead. */}
            {row.rule ? (
              <span className="text-[0.8125rem] text-muted md:hidden">{row.rule}</span>
            ) : null}
          </span>
        </span>
      ),
    },
    {
      key: "sites",
      label: noun.charAt(0).toUpperCase() + noun.slice(1),
      type: "number",
      sortable: true,
      render: (row) => formatCount(row.sites),
    },
    {
      key: "share",
      label: "Share",
      type: "number",
      hideBelow: "sm",
      // Drawn here so tiny shares read "<1%", never "0.0%".
      render: (row) => (
        <span className="inline-flex items-center justify-end gap-2.5">
          <span aria-hidden className="h-1.5 w-16 overflow-hidden rounded-full bg-surface-2">
            <span
              className="block h-full rounded-full bg-accent-text"
              style={{ width: `${top ? (row.share / top) * 100 : 0}%` }}
            />
          </span>
          <span className="w-10 text-right">{formatPercent(row.share * 100)}</span>
        </span>
      ),
    },
    {
      key: "rule",
      label: "To join",
      sortable: true,
      hideBelow: "md",
      value: (row) => row.ruleRank,
      render: (row) =>
        row.rule ? (
          <span className="block max-w-[34rem] min-w-56 text-[0.8125rem]">{row.rule}</span>
        ) : (
          <span className="text-[0.8125rem] text-faint">Not public</span>
        ),
    },
  ];
  return (
    <DataTable columns={columns} label={`Ad networks ${noun} use`} rowKey="slug" rows={rows} />
  );
}
