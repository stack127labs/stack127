export type LaunchDirectorySource = { label: string; url: string; checked_on: string | null };

export type LaunchSubmissionDetails = {
  backlink: "required" | "optional" | "not_required" | "unknown";
  requirements: string[];
  review_time: string | null;
  launch_queue: string | null;
  observations: Array<{
    text: string;
    checked_at: string;
    source_url: string | null;
    method: "public_page" | "signed_in_flow" | "email";
  }>;
};

export const launchLinkTypes = [
  "dofollow",
  "nofollow",
  "ugc",
  "sponsored",
  "multiple",
  "varies",
  "estimated_nofollow",
  "none",
  "unknown",
] as const;

export const launchBillingPeriods = ["once", "week", "month", "year", "listing"] as const;

export type LaunchLinkType = (typeof launchLinkTypes)[number];
export type LaunchBillingPeriod = (typeof launchBillingPeriods)[number];

export type LaunchPriceTier = {
  name: string;
  price_usd: number | null;
  billing: LaunchBillingPeriod | null;
  gets: string | null;
  link_type: LaunchLinkType | null;
};

/** Project an explicitly public, checked object. Never expose the surrounding research evidence. */
export function launchSubmissionDetails(evidence: unknown): LaunchSubmissionDetails | null {
  if (!evidence || typeof evidence !== "object" || Array.isArray(evidence)) return null;
  const value = (evidence as Record<string, unknown>).public_submission;
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const field = value as Record<string, unknown>;
  const text = (v: unknown, limit: number): v is string =>
    typeof v === "string" && v.length > 0 && v === v.trim() && [...v].length <= limit;
  if (
    typeof field.backlink !== "string" ||
    !["required", "optional", "not_required", "unknown"].includes(field.backlink) ||
    !Array.isArray(field.requirements) ||
    field.requirements.length > 8 ||
    !field.requirements.every((v) => text(v, 80)) ||
    !(field.review_time === null || text(field.review_time, 500)) ||
    !(field.launch_queue === null || text(field.launch_queue, 500)) ||
    !Array.isArray(field.observations) ||
    field.observations.length < 1 ||
    field.observations.length > 12
  ) {
    return null;
  }
  const observations: LaunchSubmissionDetails["observations"] = [];
  for (const item of field.observations) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    const observation = item as Record<string, unknown>;
    const date = launchDirectoryDate(observation.checked_at);
    if (
      !text(observation.text, 1200) ||
      !date ||
      date !== observation.checked_at ||
      typeof observation.method !== "string" ||
      !["public_page", "signed_in_flow", "email"].includes(observation.method) ||
      !(observation.source_url === null || sourceUrl(observation.source_url))
    ) {
      return null;
    }
    observations.push({
      text: observation.text,
      checked_at: date,
      source_url: observation.source_url === null ? null : sourceUrl(observation.source_url),
      method: observation.method as LaunchSubmissionDetails["observations"][number]["method"],
    });
  }
  return {
    backlink: field.backlink as LaunchSubmissionDetails["backlink"],
    requirements: [...field.requirements] as string[],
    review_time: field.review_time as string | null,
    launch_queue: field.launch_queue as string | null,
    observations,
  };
}

export const LAUNCH_DIRECTORY_REVISION_SQL =
  "select md5(coalesce(string_agg(to_jsonb(directory)::text, '' order by directory.slug), '')) as fingerprint from public.launch_directories directory";

// PR builds read production before the release applies additive migrations.
// Missing JSON keys read as null during that one compatibility window. After
// migration, the same projection reads the typed, constrained table columns.
export const LAUNCH_DIRECTORY_FACT_SELECT_SQL = `
  (to_jsonb(directory)->>'domain_rating')::smallint as domain_rating,
  to_jsonb(directory)->>'domain_rating_checked_on' as domain_rating_checked_on,
  to_jsonb(directory)->>'traffic_bucket' as traffic_bucket,
  (to_jsonb(directory)->>'listing_indexed')::boolean as listing_indexed,
  to_jsonb(directory)->>'review_wait_label' as review_wait_label,
  (to_jsonb(directory)->>'review_wait_min_days')::numeric as review_wait_min_days,
  (to_jsonb(directory)->>'review_wait_max_days')::numeric as review_wait_max_days,
  (to_jsonb(directory)->>'lowest_paid_price_usd')::numeric as lowest_paid_price_usd,
  to_jsonb(directory)->'price_tiers' as price_tiers`;

const evidenceLabels: Record<string, string> = {
  submission: "Submission",
  cost: "Cost",
  review_time: "Review time",
  eligibility: "Eligibility",
  link_type: "Link type",
  link_policy: "Link policy",
};

function sourceUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

export function launchDirectoryDate(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(value)) return null;
  const day = value.slice(0, 10);
  const calendar = new Date(`${day}T00:00:00Z`);
  if (!Number.isFinite(calendar.getTime()) || calendar.toISOString().slice(0, 10) !== day) {
    return null;
  }
  if (value.length === 10) return day;
  const timestamp = new Date(value);
  return Number.isFinite(timestamp.getTime()) ? timestamp.toISOString().slice(0, 10) : null;
}

/** Only source URLs and their actual dates are public; research notes stay private. */
export function launchDirectorySources(
  evidence: unknown,
  sources: unknown,
): LaunchDirectorySource[] {
  const links: LaunchDirectorySource[] = [];
  const seen = new Map<string, number>();
  const add = (label: string, value: unknown, checked: unknown) => {
    const url = sourceUrl(value);
    if (!url) return;
    const key = `${label}\n${url}`;
    const checked_on = launchDirectoryDate(checked);
    const existing = seen.get(key);
    if (existing !== undefined) {
      const current = links[existing];
      if (checked_on && (!current.checked_on || checked_on > current.checked_on)) {
        current.checked_on = checked_on;
      }
      return;
    }
    seen.set(key, links.length);
    links.push({ label, url, checked_on });
  };
  if (evidence && typeof evidence === "object" && !Array.isArray(evidence)) {
    for (const [key, label] of Object.entries(evidenceLabels)) {
      const value = (evidence as Record<string, unknown>)[key];
      if (!value || typeof value !== "object" || Array.isArray(value)) continue;
      const field = value as Record<string, unknown>;
      add(label, field.source_url, field.checked_at ?? field.date);
      if (Array.isArray(field.related_source_urls)) {
        for (const related of field.related_source_urls) {
          add(label, related, field.checked_at ?? field.date);
        }
      }
      if (Array.isArray(field.observations)) {
        for (const observation of field.observations) {
          if (!observation || typeof observation !== "object" || Array.isArray(observation)) {
            continue;
          }
          const source = observation as Record<string, unknown>;
          add(label, source.source_url, source.checked_at ?? source.date);
        }
      }
    }
  }
  if (Array.isArray(sources)) {
    for (const source of sources) {
      const url = sourceUrl(source);
      if (url && !links.some((link) => link.url === url)) add("Source", url, null);
    }
  }
  return links;
}

export function latestLaunchEvidenceDate(evidence: unknown): string | null {
  if (!evidence || typeof evidence !== "object") return null;
  let latest: string | null = null;
  for (const [key, value] of Object.entries(evidence)) {
    const checked =
      key === "checked_at" || key === "date"
        ? launchDirectoryDate(value)
        : latestLaunchEvidenceDate(value);
    if (checked && (!latest || checked > latest)) latest = checked;
  }
  return latest;
}

export function launchDirectoryRevisionMatches(html: string, revision: string) {
  if (revision === "unpublished") return !html.includes("data-launch-directories-revision=");
  return (
    /^[a-f0-9]{32}$/.test(revision) &&
    html.includes(`data-launch-directories-revision="${revision}"`)
  );
}

/** PostgreSQL numeric values arrive as strings; reject blanks and nonfinite values. */
export function launchDirectoryNumber(value: unknown): number | null {
  if (
    typeof value !== "number" &&
    (typeof value !== "string" || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(value))
  ) {
    return null;
  }
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

/** Validate every tier independently so one bad row does not hide sound prices. */
export function parseLaunchPriceTiers(value: unknown): LaunchPriceTier[] {
  if (!Array.isArray(value)) return [];
  const tiers: LaunchPriceTier[] = [];
  const text = (v: unknown, limit: number): v is string =>
    typeof v === "string" && v.length > 0 && v === v.trim() && [...v].length <= limit;
  for (const entry of value) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const tier = entry as Record<string, unknown>;
    if (
      Object.keys(tier).some(
        (key) => !["name", "price_usd", "billing", "gets", "link_type"].includes(key),
      ) ||
      !text(tier.name, 120) ||
      !(tier.price_usd === null || launchDirectoryNumber(tier.price_usd) !== null) ||
      !(
        tier.billing === null || launchBillingPeriods.some((billing) => billing === tier.billing)
      ) ||
      !(tier.gets === null || text(tier.gets, 1000)) ||
      !(tier.link_type === null || launchLinkTypes.some((type) => type === tier.link_type))
    ) {
      continue;
    }
    tiers.push({
      name: tier.name,
      price_usd: launchDirectoryNumber(tier.price_usd),
      billing: tier.billing as LaunchBillingPeriod | null,
      gets: tier.gets as string | null,
      link_type: tier.link_type as LaunchLinkType | null,
    });
  }
  return tiers;
}
