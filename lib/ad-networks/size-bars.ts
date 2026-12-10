// Sites of each traffic group split by their main ad network, for StackBars. Pure.
import { formatCount, shortNetworkName } from "./format.ts";
import { trafficOrder } from "./report.ts";
import { trafficText } from "./site-format.ts";
import type { AdNetworkTrafficShare } from "./types.ts";

/**
 * Each traffic group as its sites split across the biggest networks overall (`shown` of them),
 * with the rest as Other. Other is the sites left over, so rounding never invents a slice.
 */
export function trafficSizeBars(traffic: readonly AdNetworkTrafficShare[], shown = 5) {
  const totals = new Map<string, { name: string; count: number }>();
  for (const group of traffic) {
    for (const network of group.networks) {
      const count = (totals.get(network.slug)?.count ?? 0) + network.count;
      totals.set(network.slug, { name: network.name, count });
    }
  }
  const named = [...totals.entries()].sort((a, b) => b[1].count - a[1].count).slice(0, shown);
  const rows = [...traffic]
    .sort((a, b) => trafficOrder(a.traffic_group) - trafficOrder(b.traffic_group))
    .map((group) => {
      const counts = named.map(
        ([slug]) => group.networks.find((row) => row.slug === slug)?.count ?? 0,
      );
      const rest = Math.max(0, group.sites - counts.reduce((sum, value) => sum + value, 0));
      return {
        label: trafficText(group.traffic_group),
        note: `${formatCount(group.sites)} ${group.sites === 1 ? "site" : "sites"}`,
        values: [...counts, rest],
      };
    });
  return {
    rows,
    series: [
      ...named.map(([, network]) => ({ label: shortNetworkName(network.name) })),
      { label: "Other", muted: true },
    ],
  };
}

/** Domain Rating brackets for the size lists, in order. Keys match loadDrShares. */
export const DR_BRACKETS = [
  { key: "dr-0-10", label: "DR 0–10" },
  { key: "dr-11-30", label: "DR 11–30" },
  { key: "dr-31-50", label: "DR 31–50" },
  { key: "dr-51-plus", label: "DR 51+" },
] as const;

const drOrder = (key: string) => DR_BRACKETS.findIndex((bracket) => bracket.key === key);
const drText = (key: string) => DR_BRACKETS.find((bracket) => bracket.key === key)?.label ?? key;

/**
 * Each group's own top networks (`shown` of them), as shares of the group's sites, for BarLists
 * side by side. `max` is the largest share across groups, so every list uses one scale. Groups
 * are Chrome traffic groups, or Domain Rating brackets with `by: "dr"`.
 */
export function trafficSizeLists(
  traffic: readonly AdNetworkTrafficShare[],
  { shown = 7, by = "traffic" }: { shown?: number; by?: "traffic" | "dr" } = {},
) {
  // Low to high: not ranked first and the top 10k last, like the DR brackets.
  const order = by === "dr" ? drOrder : (key: string) => -trafficOrder(key);
  const text = by === "dr" ? drText : trafficText;
  const groups = [...traffic]
    .filter((group) => group.sites > 0)
    .sort((a, b) => order(a.traffic_group) - order(b.traffic_group))
    .map((group) => ({
      key: group.traffic_group,
      label: text(group.traffic_group),
      note: `${formatCount(group.sites)} ${group.sites === 1 ? "site" : "sites"}`,
      rows: [...group.networks]
        .sort((a, b) => b.count - a.count)
        .slice(0, shown)
        .map((network) => {
          const share = (network.count / group.sites) * 100;
          return {
            slug: network.slug,
            label: shortNetworkName(network.name),
            value: share,
            display: `${Math.round(share)}%`,
          };
        }),
    }));
  const max = Math.max(0, ...groups.flatMap((group) => group.rows.map((row) => row.value)));
  return { groups, max };
}
