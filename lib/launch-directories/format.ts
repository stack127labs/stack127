import type {
  LaunchCostFilter,
  LaunchDirectoryFilterState,
  LaunchDirectoryRecord,
  LaunchDirectorySort,
  LaunchLinkType,
  LaunchTrafficBucket,
  LaunchTrafficFilter,
} from "./types.ts";

export const LAUNCH_PAGE_SIZE = 25;

export const LAUNCH_DR_STEPS = ["40", "60", "70", "80"] as const;

export const DEFAULT_LAUNCH_FILTER_STATE: LaunchDirectoryFilterState = {
  q: "",
  cost: "",
  link: "",
  minDr: "",
  traffic: "",
  verifiedOnly: false,
  indexedOnly: false,
  sort: "dr",
  page: 1,
};

const VALID_COSTS = new Set<LaunchCostFilter>(["", "has-free", "free-only", "paid-only"]);
const VALID_LINKS = new Set<LaunchLinkType | "">([
  "",
  "dofollow",
  "nofollow",
  "ugc",
  "sponsored",
  "multiple",
  "varies",
  "estimated_nofollow",
  "none",
  "unknown",
]);
const VALID_DR = new Set<string>(["", ...LAUNCH_DR_STEPS]);
const VALID_TRAFFIC = new Set<LaunchTrafficFilter>(["", "top_100k", "top_1m"]);
const VALID_SORTS = new Set<LaunchDirectorySort>(["dr", "traffic", "cost", "name"]);

const LINK_LABELS: Record<LaunchLinkType, string | null> = {
  dofollow: "Dofollow",
  nofollow: "Nofollow",
  ugc: "UGC",
  sponsored: "Sponsored",
  multiple: "Mixed",
  varies: "Varies",
  estimated_nofollow: "Likely nofollow",
  none: "No link",
  unknown: null,
};

const TRAFFIC_LABELS: Record<LaunchTrafficBucket, string> = {
  top_1k: "Top 1K",
  top_10k: "Top 10K",
  top_100k: "Top 100K",
  top_1m: "Top 1M",
  below_1m: "Below 1M",
};

const TRAFFIC_STEPS: Record<LaunchTrafficBucket, number> = {
  top_1k: 5,
  top_10k: 4,
  top_100k: 3,
  top_1m: 2,
  below_1m: 1,
};

/** Only allow http/https URLs without credentials. */
export function normalizeSafeHttpUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password) {
      return null;
    }
    return url.href;
  } catch {
    return null;
  }
}

export function formatLaunchPrice(value: number): string {
  return `$${Number.isInteger(value) ? value : value.toFixed(2)}`;
}

/** Show the cheapest way to list. Keep optional upgrades in the drawer. */
export function launchTablePrice(row: LaunchDirectoryRecord): string | null {
  if (row.costKind === "free_and_paid") return "Free";
  if (row.costKind !== "paid" || row.lowestPaidPriceUsd === null) return formatLaunchCost(row);
  const price = formatLaunchPrice(row.lowestPaidPriceUsd);
  const unit = row.billing === "month" ? "/mo" : row.billing === "year" ? "/yr" : "";
  if (row.tierCount === 1 && row.billing === "once" && !/from/i.test(row.costLabel)) {
    return `${price} once`;
  }
  return `From ${price}${unit}`;
}

/** Short plain-text cost for exports: "Free", "Free + paid", "From $49", "Paid", or null. */
export function formatLaunchCost(
  directory: Pick<LaunchDirectoryRecord, "costKind" | "lowestPaidPriceUsd">,
): string | null {
  const price = directory.lowestPaidPriceUsd;
  if (directory.costKind === "free") return "Free";
  if (directory.costKind === "free_and_paid") return "Free + paid";
  if (directory.costKind === "paid")
    return price !== null ? `From ${formatLaunchPrice(price)}` : "Paid";
  return null;
}

/** Short plain-text link label for tables, or null when unknown. */
export function formatLaunchLink(
  directory: Pick<LaunchDirectoryRecord, "linkTypeKind">,
): string | null {
  return LINK_LABELS[directory.linkTypeKind] ?? null;
}

export function formatLaunchTraffic(bucket: LaunchTrafficBucket | null): string | null {
  return bucket ? TRAFFIC_LABELS[bucket] : null;
}

export function launchTrafficSteps(bucket: LaunchTrafficBucket | null): number | null {
  return bucket ? TRAFFIC_STEPS[bucket] : null;
}

export function isSubmitReady(
  directory: Pick<LaunchDirectoryRecord, "submissionStatus" | "submitUrl">,
): boolean {
  return directory.submissionStatus === "verified" && Boolean(directory.submitUrl);
}

/** Best target link for an "Apply" action: verified submit URL first, then website URL. */
export function launchApplyUrl(
  directory: Pick<LaunchDirectoryRecord, "submitUrl" | "websiteUrl" | "submissionStatus">,
): string {
  return isSubmitReady(directory) && directory.submitUrl
    ? directory.submitUrl
    : directory.websiteUrl;
}

function costSortRank(directory: LaunchDirectoryRecord): number {
  if (directory.costKind === "free") return 0;
  if (directory.costKind === "free_and_paid") return 1;
  if (directory.costKind === "paid") return 2;
  return 3;
}

export function parseLaunchFilterParams(search: URLSearchParams): LaunchDirectoryFilterState {
  const q = (search.get("q") ?? "").trim().slice(0, 100);
  const costRaw = (search.get("cost") ?? "") as LaunchCostFilter;
  const linkRaw = (search.get("link") ?? "") as LaunchLinkType | "";
  const minDrRaw = search.get("dr") ?? "";
  const trafficRaw = (search.get("traffic") ?? "") as LaunchTrafficFilter;
  const sortRaw = (search.get("sort") ?? "dr") as LaunchDirectorySort;
  const pageRaw = Number(search.get("page"));

  return {
    q,
    cost: VALID_COSTS.has(costRaw) ? costRaw : "",
    link: VALID_LINKS.has(linkRaw) ? linkRaw : "",
    minDr: VALID_DR.has(minDrRaw) ? minDrRaw : "",
    traffic: VALID_TRAFFIC.has(trafficRaw) ? trafficRaw : "",
    verifiedOnly: search.get("verified") === "1",
    indexedOnly: search.get("indexed") === "1",
    sort: VALID_SORTS.has(sortRaw) ? sortRaw : "dr",
    page: Number.isInteger(pageRaw) && pageRaw > 1 && pageRaw <= 100 ? pageRaw : 1,
  };
}

export function buildLaunchFilterQuery(
  state: LaunchDirectoryFilterState,
  pageOverride?: number,
): string {
  const params = new URLSearchParams();
  const q = state.q.trim().slice(0, 100);
  if (q) params.set("q", q);
  if (state.cost) params.set("cost", state.cost);
  if (state.link) params.set("link", state.link);
  if (state.minDr) params.set("dr", state.minDr);
  if (state.traffic) params.set("traffic", state.traffic);
  if (state.verifiedOnly) params.set("verified", "1");
  if (state.indexedOnly) params.set("indexed", "1");
  if (state.sort !== "dr") params.set("sort", state.sort);
  const page = pageOverride ?? state.page;
  if (page > 1) params.set("page", String(page));
  return params.toString();
}

export function countActiveLaunchFilters(
  state: Pick<
    LaunchDirectoryFilterState,
    "cost" | "link" | "minDr" | "traffic" | "verifiedOnly" | "indexedOnly"
  >,
): number {
  return (
    Number(Boolean(state.cost)) +
    Number(Boolean(state.link)) +
    Number(Boolean(state.minDr)) +
    Number(Boolean(state.traffic)) +
    Number(state.verifiedOnly) +
    Number(state.indexedOnly)
  );
}

export function filterAndSortLaunchDirectories(
  directories: readonly LaunchDirectoryRecord[],
  state: LaunchDirectoryFilterState,
): LaunchDirectoryRecord[] {
  const needle = state.q.trim().toLowerCase();
  const minDr = state.minDr ? Number(state.minDr) : null;

  const filtered = directories.filter((dir) => {
    if (needle) {
      const hay = `${dir.name} ${dir.slug} ${dir.bestFor} ${dir.summary}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    if (state.cost === "has-free" && dir.costKind !== "free" && dir.costKind !== "free_and_paid") {
      return false;
    }
    if (state.cost === "free-only" && dir.costKind !== "free") return false;
    if (state.cost === "paid-only" && dir.costKind !== "paid") return false;
    if (state.link && dir.linkTypeKind !== state.link) return false;
    if (minDr !== null && (dir.domainRating === null || dir.domainRating < minDr)) return false;
    if (state.traffic === "top_100k") {
      if (
        dir.trafficBucket !== "top_1k" &&
        dir.trafficBucket !== "top_10k" &&
        dir.trafficBucket !== "top_100k"
      ) {
        return false;
      }
    } else if (state.traffic === "top_1m") {
      if (
        dir.trafficBucket !== "top_1k" &&
        dir.trafficBucket !== "top_10k" &&
        dir.trafficBucket !== "top_100k" &&
        dir.trafficBucket !== "top_1m"
      ) {
        return false;
      }
    }
    if (state.verifiedOnly && !isSubmitReady(dir)) return false;
    if (state.indexedOnly && dir.listingIndexed !== true) return false;
    return true;
  });

  return filtered.sort((a, b) => {
    if (state.sort === "name") {
      return a.name.localeCompare(b.name, "en", { sensitivity: "base" });
    }
    if (state.sort === "traffic") {
      const aStep = launchTrafficSteps(a.trafficBucket) ?? 0;
      const bStep = launchTrafficSteps(b.trafficBucket) ?? 0;
      if (bStep !== aStep) return bStep - aStep;
      const aDr = a.domainRating ?? -1;
      const bDr = b.domainRating ?? -1;
      if (bDr !== aDr) return bDr - aDr;
      return a.name.localeCompare(b.name, "en", { sensitivity: "base" });
    }
    if (state.sort === "cost") {
      const rankDiff = costSortRank(a) - costSortRank(b);
      if (rankDiff !== 0) return rankDiff;
      const aPrice = a.lowestPaidPriceUsd ?? Infinity;
      const bPrice = b.lowestPaidPriceUsd ?? Infinity;
      if (aPrice !== bPrice) return aPrice - bPrice;
      const aDr = a.domainRating ?? -1;
      const bDr = b.domainRating ?? -1;
      if (bDr !== aDr) return bDr - aDr;
      return a.name.localeCompare(b.name, "en", { sensitivity: "base" });
    }
    // Default: highest DR first, then traffic, then name.
    const aDr = a.domainRating ?? -1;
    const bDr = b.domainRating ?? -1;
    if (bDr !== aDr) return bDr - aDr;
    const aStep = launchTrafficSteps(a.trafficBucket) ?? 0;
    const bStep = launchTrafficSteps(b.trafficBucket) ?? 0;
    if (bStep !== aStep) return bStep - aStep;
    return a.name.localeCompare(b.name, "en", { sensitivity: "base" });
  });
}

/** Plain text copy: one clean line per directory with submit URL and key facts. */
export function formatPlainLaunchList(items: readonly LaunchDirectoryRecord[]): string {
  return items
    .map((item, index) => {
      const cost = formatLaunchCost(item) ?? "Cost not stated";
      const link = formatLaunchLink(item) ?? "Link unknown";
      const dr = item.domainRating !== null ? `DR ${item.domainRating}` : "DR not yet";
      return `${index + 1}. ${item.name} (${cost}, ${link}, ${dr}) - ${launchApplyUrl(item)}`;
    })
    .join("\n");
}

/** Structured prompt + full directory list ready to hand to an AI agent. */
export function formatAgentLaunchPrompt(items: readonly LaunchDirectoryRecord[]): string {
  const rows = items.map((item, index) => {
    const cost = formatLaunchCost(item) ?? "Not stated";
    const link = formatLaunchLink(item) ?? "Unknown";
    const dr = item.domainRating !== null ? `DR ${item.domainRating}` : "DR not yet";
    const extras: string[] = [];
    if (item.reviewWaitLabel) extras.push(`Review wait: ${item.reviewWaitLabel}`);
    if (item.backlinkPolicy && item.backlinkPolicy !== "unknown") {
      extras.push(`Backlink: ${item.backlinkPolicy.replaceAll("_", " ")}`);
    }
    if (item.requirements.length > 0) {
      extras.push(`Needs: ${item.requirements.join(", ")}`);
    }
    const detailLine = extras.length > 0 ? `\n   Notes: ${extras.join(" | ")}` : "";
    return `${index + 1}. ${item.name} (${cost}, ${link}, ${dr})\n   Submit URL: ${launchApplyUrl(item)}\n   Site: ${item.websiteUrl}${detailLine}`;
  });

  return [
    `You are helping me submit my product to ${items.length} launch ${items.length === 1 ? "directory" : "directories"} from stack127.com.`,
    "",
    "Instructions:",
    "1. First ask me for my product name, URL, short tagline (under 60 chars), 2-sentence description, pricing model, category, logo/screenshot links, and founder email.",
    "2. Work through the directories below one at a time, starting from #1.",
    "3. For each directory, draft tailored copy that fits its rules and open the Submit URL.",
    "4. Pause before final submission or payment on every site so I can review and approve, and never bypass CAPTCHAs or sign-in walls on your own.",
    "5. Keep a running checklist of submitted, pending review, and skipped directories.",
    "",
    "Launch list:",
    ...rows,
  ].join("\n");
}

/** Downloadable markdown file with checklist status + AI agent instructions. */
export function formatLaunchListMarkdown(
  items: readonly LaunchDirectoryRecord[],
  appliedSlugs: ReadonlySet<string>,
): string {
  const checklist = items.map((item) => {
    const box = appliedSlugs.has(item.slug) ? "x" : " ";
    const cost = formatLaunchCost(item) ?? "Not stated";
    const link = formatLaunchLink(item) ?? "Unknown";
    const dr = item.domainRating !== null ? `DR ${item.domainRating}` : "DR not yet";
    return `- [${box}] **${item.name}** (${cost}, ${link}, ${dr}) - ${launchApplyUrl(item)}`;
  });

  return [
    "# My Launch List",
    "",
    `Exported from stack127.com (${items.length} ${items.length === 1 ? "directory" : "directories"}).`,
    "",
    "## Checklist",
    "",
    ...checklist,
    "",
    "## AI Agent Prompt",
    "",
    "```text",
    formatAgentLaunchPrompt(items),
    "```",
    "",
  ].join("\n");
}
