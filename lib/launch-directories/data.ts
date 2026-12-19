import { query } from "@/lib/db";
import { memo } from "@/lib/memo";
import type { SearchEntry } from "@/lib/search";
import { normalizeSafeHttpUrl } from "./format";
import { ALL_LAUNCH_GROUPS, LAUNCH_BASE_PATH, LAUNCH_LIST_PATH } from "./groups";
import type {
  LaunchBacklinkPolicy,
  LaunchCostKind,
  LaunchDirectoryRecord,
  LaunchLinkType,
  LaunchSubmissionStatus,
  LaunchTrafficBucket,
} from "./types";

type DbRow = {
  slug: string;
  name: string;
  website_url: string;
  submit_url: string | null;
  submission_status: string;
  categories: string[] | null;
  summary: string;
  best_for: string;
  cost_kind: string;
  eligibility_label: string;
  cost_label: string;
  billing: string | null;
  tier_count: number;
  cost_tag: string | null;
  lowest_paid_price_usd: number | string | null;
  link_type_kind: string;
  domain_rating: number | string | null;
  traffic_bucket: string | null;
  listing_indexed: boolean | null;
  review_wait_label: string | null;
  review_wait_min_days: number | string | null;
  review_wait_max_days: number | string | null;
  public_submission: unknown;
  checked_on: string | null;
  updated_at: Date | string | null;
};

export type LaunchDirectoryCatalog = {
  directories: LaunchDirectoryRecord[];
  updatedAt: string | null;
};

const VALID_COST_KINDS = new Set<LaunchCostKind>(["free", "free_and_paid", "paid", "unknown"]);
const VALID_LINK_TYPES = new Set<LaunchLinkType>([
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
const VALID_TRAFFIC = new Set<LaunchTrafficBucket>([
  "top_1k",
  "top_10k",
  "top_100k",
  "top_1m",
  "below_1m",
]);
const VALID_SUBMISSION = new Set<LaunchSubmissionStatus>(["verified", "unavailable", "not_found"]);
const VALID_BACKLINK = new Set<LaunchBacklinkPolicy>([
  "required",
  "optional",
  "not_required",
  "unknown",
]);

function toNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

function toIso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function parsePublicSubmission(value: unknown): {
  backlinkPolicy: LaunchBacklinkPolicy | null;
  requirements: string[];
} {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { backlinkPolicy: null, requirements: [] };
  }
  const obj = value as Record<string, unknown>;
  const rawBacklink =
    typeof obj.backlink === "string" ? (obj.backlink as LaunchBacklinkPolicy) : null;
  const backlinkPolicy = rawBacklink && VALID_BACKLINK.has(rawBacklink) ? rawBacklink : null;
  const requirements = Array.isArray(obj.requirements)
    ? obj.requirements
        .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
        .map((item) => item.trim())
        .slice(0, 8)
    : [];
  return { backlinkPolicy, requirements };
}

function mapRow(row: DbRow): LaunchDirectoryRecord | null {
  const websiteUrl = normalizeSafeHttpUrl(row.website_url);
  if (!websiteUrl) return null;
  const submitUrl = normalizeSafeHttpUrl(row.submit_url);
  const costKind = VALID_COST_KINDS.has(row.cost_kind as LaunchCostKind)
    ? (row.cost_kind as LaunchCostKind)
    : "unknown";
  const linkTypeKind = VALID_LINK_TYPES.has(row.link_type_kind as LaunchLinkType)
    ? (row.link_type_kind as LaunchLinkType)
    : "unknown";
  const trafficBucket =
    row.traffic_bucket && VALID_TRAFFIC.has(row.traffic_bucket as LaunchTrafficBucket)
      ? (row.traffic_bucket as LaunchTrafficBucket)
      : null;
  const submissionStatus = VALID_SUBMISSION.has(row.submission_status as LaunchSubmissionStatus)
    ? (row.submission_status as LaunchSubmissionStatus)
    : "not_found";
  const { backlinkPolicy, requirements } = parsePublicSubmission(row.public_submission);

  return {
    slug: row.slug,
    name: row.name.trim(),
    websiteUrl,
    submitUrl,
    submissionStatus,
    categories: Array.isArray(row.categories) ? row.categories.filter(Boolean) : [],
    summary: row.summary?.trim() ?? "",
    bestFor: row.best_for?.trim() ?? "",
    costKind,
    eligibility: ["Couldn't verify", "Not stated on their site"].includes(row.eligibility_label)
      ? null
      : row.eligibility_label?.trim() || null,
    costLabel: row.cost_label?.trim() ?? "",
    billing: row.billing,
    tierCount: row.tier_count,
    costTag: row.cost_tag?.trim() || null,
    lowestPaidPriceUsd: toNumber(row.lowest_paid_price_usd),
    linkTypeKind,
    domainRating: toNumber(row.domain_rating),
    trafficBucket,
    listingIndexed: typeof row.listing_indexed === "boolean" ? row.listing_indexed : null,
    reviewWaitLabel: row.review_wait_label?.trim() || null,
    reviewWaitMinDays: toNumber(row.review_wait_min_days),
    reviewWaitMaxDays: toNumber(row.review_wait_max_days),
    backlinkPolicy,
    requirements,
    checkedOn: row.checked_on,
    updatedAt: toIso(row.updated_at),
  };
}

/** Read all published launch directories once per process/build. */
export const getLaunchDirectoryCatalog = memo(async (): Promise<LaunchDirectoryCatalog> => {
  const result = await query<DbRow>(`
    select
      slug,
      name,
      website_url,
      submit_url,
      submission_status,
      categories,
      summary,
      best_for,
      cost_kind,
      eligibility_label,
      cost_label,
      (select tier->>'billing' from jsonb_array_elements(price_tiers) tier
       where tier->'price_usd' = to_jsonb(lowest_paid_price_usd) limit 1) as billing,
      coalesce(jsonb_array_length(price_tiers), 0) as tier_count,
      cost_tag,
      lowest_paid_price_usd,
      link_type_kind,
      domain_rating,
      traffic_bucket,
      listing_indexed,
      review_wait_label,
      review_wait_min_days,
      review_wait_max_days,
      evidence->'public_submission' as public_submission,
      to_char(checked_on, 'YYYY-MM-DD') as checked_on,
      updated_at
    from public.launch_directories
    where is_published = true
    order by domain_rating desc nulls last, name asc
  `);

  const directories: LaunchDirectoryRecord[] = [];
  let updatedAt: string | null = null;
  for (const row of result.rows) {
    const mapped = mapRow(row);
    if (!mapped) continue;
    directories.push(mapped);
    if (mapped.updatedAt && (!updatedAt || mapped.updatedAt > updatedAt)) {
      updatedAt = mapped.updatedAt;
    }
  }

  return { directories, updatedAt };
});

export async function getPublishedLaunchDirectories(): Promise<LaunchDirectoryRecord[]> {
  return (await getLaunchDirectoryCatalog()).directories;
}

/** Static site-search entries for the launch directories hub, launch list, and categories. */
export function launchDirectorySearchEntries(): SearchEntry[] {
  return [
    {
      title: "Launch directories",
      href: LAUNCH_BASE_PATH,
      kind: "Directory",
      keywords: "launch directories submit startup product hunt alternatives backlinks dofollow dr",
    },
    {
      title: "My Launch List",
      href: LAUNCH_LIST_PATH,
      kind: "Workspace",
      keywords: "my launch list checklist submit product ai agent prompt copy directories",
    },
    ...ALL_LAUNCH_GROUPS.map((group) => ({
      title: `${group.label} launch directories`,
      href: group.href,
      kind: "Category",
      keywords: group.keywords,
    })),
  ];
}
