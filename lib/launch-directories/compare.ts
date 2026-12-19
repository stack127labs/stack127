import { formatLaunchLink, formatLaunchTraffic, launchTablePrice } from "./format.ts";
import type { LaunchDirectoryRecord } from "./types.ts";

export const MAX_COMPARE = 3;

export function comparisonPicks(
  raw: string | null,
  catalog: ReadonlyMap<string, LaunchDirectoryRecord>,
) {
  const picks: LaunchDirectoryRecord[] = [];
  for (const slug of new Set(raw?.split(","))) {
    const row = catalog.get(slug);
    if (row) picks.push(row);
    if (picks.length === MAX_COMPARE) break;
  }
  return picks;
}

type Field = [string, (row: LaunchDirectoryRecord) => string | null];
const fields: Field[] = [
  ["Best for", (row) => row.bestFor],
  ["Price", launchTablePrice],
  ["Link type", formatLaunchLink],
  ["DR", (row) => row.domainRating?.toString() ?? null],
  ["Timing", (row) => row.reviewWaitLabel],
  ["Traffic rank", (row) => formatLaunchTraffic(row.trafficBucket)],
  [
    "Backlink",
    (row) =>
      row.backlinkPolicy && row.backlinkPolicy !== "unknown"
        ? { required: "Required", optional: "Optional", not_required: "Not required" }[
            row.backlinkPolicy
          ]
        : null,
  ],
  [
    "Google indexed",
    (row) => (row.listingIndexed === null ? null : row.listingIndexed ? "Yes" : "No"),
  ],
  ["To apply", (row) => row.eligibility],
];

export function comparisonRows(picks: LaunchDirectoryRecord[], differences: boolean) {
  return fields
    .map(([label, read]) => ({ label, values: picks.map((row) => read(row) || null) }))
    .filter(({ values }) => values.some(Boolean) && (!differences || new Set(values).size > 1));
}
