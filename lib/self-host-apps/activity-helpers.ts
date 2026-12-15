import { computeRecommendedScore, normalizeSafeHttpUrl } from "./search.ts";
import type { SelfHostAppRecord } from "./types.ts";

export type SelfHostReleaseItem = {
  tag: string;
  name: string | null;
  url: string | null;
  publishedAt: string | null;
  isPrerelease: boolean;
};

export type SelfHostCommitWeek = {
  weekStartSec: number;
  total: number;
  days: [number, number, number, number, number, number, number];
};

export type SelfHostCommitActivity = {
  weeks: SelfHostCommitWeek[];
  total52w: number;
  activeWeeks52w: number;
};

export type SelfHostCatalogVersion = {
  source: string;
  label: string;
  version: string;
  updatedAt: string | null;
  behindUpstream: boolean;
};

export type SelfHostFundingLink = {
  platform: string;
  url: string;
};

export type SelfHostSimilarApp = {
  slug: string;
  name: string;
  iconUrl: string | null;
};

export type SelfHostMetricPoint = {
  recordedOn: string;
  value: number;
};

export type SelfHostHistorySeries = {
  stars: SelfHostMetricPoint[];
  forks: SelfHostMetricPoint[];
  openIssues: SelfHostMetricPoint[];
  closedIssues: SelfHostMetricPoint[];
  mergedPrs: SelfHostMetricPoint[];
  dockerPulls: SelfHostMetricPoint[];
};

export type HeatmapCell = {
  key: string;
  level: 0 | 1 | 2 | 3 | 4;
  count: number;
  dateLabel: string;
  tip: string;
};

export type LanguageSlice = {
  name: string;
  percent: number;
  muted?: boolean;
};

const CATALOG_PRIORITY = [
  "umbrel_apps",
  "truenas_apps",
  "casaos_apps",
  "yunohost_apps",
  "unraid_apps",
] as const;

const CATALOG_LABELS: Record<string, string> = {
  umbrel_apps: "Umbrel",
  truenas_apps: "TrueNAS",
  casaos_apps: "CasaOS",
  yunohost_apps: "YunoHost",
  unraid_apps: "Unraid",
};

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function parseRecentReleases(raw: unknown): SelfHostReleaseItem[] {
  if (!Array.isArray(raw)) return [];
  const out: SelfHostReleaseItem[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const tag = typeof obj.tag === "string" ? obj.tag.trim() : "";
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    const name = typeof obj.name === "string" && obj.name.trim() ? obj.name.trim() : null;
    const url = typeof obj.url === "string" ? normalizeSafeHttpUrl(obj.url) : null;
    let publishedAt: string | null = null;
    if (typeof obj.published_at === "string" && obj.published_at.trim()) {
      const parsed = new Date(obj.published_at);
      if (!Number.isNaN(parsed.getTime())) publishedAt = parsed.toISOString();
    }
    out.push({
      tag,
      name,
      url,
      publishedAt,
      isPrerelease: Boolean(obj.is_prerelease),
    });
  }
  return out;
}

export function parseCommitActivity(raw: unknown): SelfHostCommitActivity | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.weeks) || obj.weeks.length === 0) return null;

  const weeks: SelfHostCommitWeek[] = [];
  for (const item of obj.weeks) {
    if (!item || typeof item !== "object") continue;
    const w = item as Record<string, unknown>;
    const weekStartSec = Number(w.week);
    if (!Number.isFinite(weekStartSec) || weekStartSec <= 0) continue;
    const rawDays = Array.isArray(w.days) ? w.days : [];
    const days: [number, number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0, 0];
    let daySum = 0;
    for (let i = 0; i < 7; i += 1) {
      const val = Number(rawDays[i] ?? 0);
      const clean = Number.isFinite(val) && val > 0 ? Math.round(val) : 0;
      days[i] = clean;
      daySum += clean;
    }
    const totalNum = Number(w.total);
    const total = Number.isFinite(totalNum) && totalNum >= 0 ? Math.round(totalNum) : daySum;
    weeks.push({ weekStartSec, total, days });
  }
  if (weeks.length === 0) return null;

  const trimmed = weeks.slice(-52);
  const computedTotal = trimmed.reduce((sum, w) => sum + w.total, 0);
  const computedActive = trimmed.filter((w) => w.total > 0).length;

  const rawTotal = Number(obj.total_52w);
  const rawActive = Number(obj.active_weeks_52w);

  return {
    weeks: trimmed,
    total52w: Number.isFinite(rawTotal) && rawTotal >= 0 ? Math.round(rawTotal) : computedTotal,
    activeWeeks52w:
      Number.isFinite(rawActive) && rawActive >= 0 ? Math.round(rawActive) : computedActive,
  };
}

export function parseCatalogVersions(raw: unknown): SelfHostCatalogVersion[] {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [];
  const entries = Object.entries(raw as Record<string, unknown>);
  const out: SelfHostCatalogVersion[] = [];

  for (const [source, val] of entries) {
    if (!val || typeof val !== "object" || Array.isArray(val)) continue;
    const obj = val as Record<string, unknown>;
    const versionRaw = typeof obj.version === "string" ? obj.version.trim() : "";
    if (!versionRaw) continue;
    const updatedAt =
      typeof obj.updated_at === "string" && obj.updated_at.trim() ? obj.updated_at.trim() : null;
    out.push({
      source,
      label: CATALOG_LABELS[source] ?? source.replace(/_apps$/i, ""),
      version: versionRaw.replace(/^v/i, ""),
      updatedAt,
      behindUpstream: Boolean(obj.behind_upstream),
    });
  }

  const rank = new Map<string, number>(CATALOG_PRIORITY.map((s, idx) => [s, idx]));
  return out.sort((a, b) => {
    const ra = rank.get(a.source) ?? 99;
    const rb = rank.get(b.source) ?? 99;
    return ra - rb || a.label.localeCompare(b.label);
  });
}

export function parseFundingLinks(raw: unknown): SelfHostFundingLink[] {
  if (!Array.isArray(raw)) return [];
  const out: SelfHostFundingLink[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const url = typeof obj.url === "string" ? normalizeSafeHttpUrl(obj.url) : null;
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const platform =
      typeof obj.platform === "string" && obj.platform.trim()
        ? obj.platform.trim().toLowerCase()
        : "custom";
    out.push({ platform, url });
  }
  return out;
}

export function formatCompactCount(value: number | null): string | null {
  if (value === null || !Number.isFinite(value) || value < 0) return null;
  if (value >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toFixed(1).replace(/\.0$/, "")}B`;
  }
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  }
  return String(Math.round(value));
}

export function formatRepoSizeKb(kb: number | null): string | null {
  if (kb === null || !Number.isFinite(kb) || kb <= 0) return null;
  if (kb >= 1024 * 1024) {
    return `${(kb / (1024 * 1024)).toFixed(1).replace(/\.0$/, "")} GB`;
  }
  if (kb >= 1024) return `${Math.round(kb / 1024)} MB`;
  return `${Math.round(kb)} KB`;
}

export function formatMonthYear(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return `${SHORT_MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export function formatUtcMediumDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return `${SHORT_MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
}

export function formatShortUtcDate(isoDate: string, includeYear = false): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) return isoDate;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const month = SHORT_MONTHS[monthIdx];
  if (!month || !Number.isFinite(day) || day < 1 || day > 31) return isoDate;
  return includeYear ? `${month} ${day}, ${year}` : `${month} ${day}`;
}

export function computeSeriesDelta30d(points: readonly SelfHostMetricPoint[]): number | null {
  const byDay = new Map<number, number>();
  for (const point of points) {
    if (!Number.isFinite(point.value)) continue;
    const ms = Date.parse(`${point.recordedOn.trim().slice(0, 10)}T00:00:00Z`);
    if (!Number.isFinite(ms)) continue;
    byDay.set(Math.floor(ms / 86_400_000), point.value);
  }
  if (byDay.size < 2) return null;

  const sorted = Array.from(byDay.entries()).sort((a, b) => a[0] - b[0]);
  const latest = sorted[sorted.length - 1];
  const minDay = latest[0] - 35;
  const maxDay = latest[0] - 7;
  const baseline = sorted.find(([day]) => day >= minDay && day <= maxDay);
  if (!baseline) return null;

  const spanDays = latest[0] - baseline[0];
  if (spanDays < 7) return null;
  return Math.round(((latest[1] - baseline[1]) * 30) / spanDays);
}

export function formatSignedCompactDelta(delta: number | null, suffix = "/ 30d"): string | null {
  if (delta === null || !Number.isFinite(delta) || delta === 0) return null;
  const sign = delta > 0 ? "+" : "-";
  const magnitude = formatCompactCount(Math.abs(delta)) ?? String(Math.abs(delta));
  return suffix ? `${sign}${magnitude} ${suffix}` : `${sign}${magnitude}`;
}

export function formatTrendTickValue(value: number, max: number, span: number): string {
  if (!Number.isFinite(value)) return "";
  if (value === 0) return "0";
  const trimDecimals = (raw: string) => raw.replace(/\.0+$/, "").replace(/(\.\d*?[1-9])0+$/, "$1");
  if (max >= 1_000_000_000) {
    const decimals = span < 200_000_000 ? 2 : 1;
    return `${trimDecimals((value / 1_000_000_000).toFixed(decimals))}B`;
  }
  if (max >= 1_000_000) {
    const decimals = span < 200_000 ? 2 : 1;
    return `${trimDecimals((value / 1_000_000).toFixed(decimals))}M`;
  }
  if (max >= 10_000) {
    if (span < 2_000) {
      return Number.isInteger(value) ? value.toLocaleString("en-US") : "";
    }
    return `${trimDecimals((value / 1_000).toFixed(1))}k`;
  }
  if (!Number.isInteger(value)) return "";
  return value.toLocaleString("en-US");
}

export function computeReleaseCadenceLabel(
  releases: readonly SelfHostReleaseItem[],
): string | null {
  const timestamps = releases
    .filter((rel) => !rel.isPrerelease && rel.publishedAt)
    .map((rel) => Date.parse(rel.publishedAt as string))
    .filter((ms) => Number.isFinite(ms))
    .sort((a, b) => b - a);

  if (timestamps.length < 2) return null;
  const gaps: number[] = [];
  for (let i = 0; i < timestamps.length - 1; i += 1) {
    const days = (timestamps[i] - timestamps[i + 1]) / 86_400_000;
    if (days >= 0) gaps.push(days);
  }
  if (gaps.length === 0) return null;
  const avgDays = Math.max(1, Math.round(gaps.reduce((sum, d) => sum + d, 0) / gaps.length));
  if (avgDays >= 60) {
    const months = Math.max(2, Math.round(avgDays / 30));
    return `Avg every ${months}mo`;
  }
  return `Avg every ${avgDays}d`;
}

export function computeIssueCloseRate(closed: number | null, open: number | null): number | null {
  if (closed === null || !Number.isFinite(closed) || closed < 0) return null;
  const openClean = open !== null && Number.isFinite(open) && open > 0 ? open : 0;
  const total = closed + openClean;
  if (total <= 0) return null;
  return Math.round((closed / total) * 100);
}

export function buildHeatmapCells(activity: SelfHostCommitActivity): {
  monthLabels: string[];
  cells: HeatmapCell[];
} {
  const weeks = activity.weeks.slice(-52);
  const positives: number[] = [];
  for (const w of weeks) {
    for (const c of w.days) {
      if (c > 0) positives.push(c);
    }
  }
  positives.sort((a, b) => a - b);
  const quantile = (p: number) =>
    positives.length > 0
      ? positives[Math.min(positives.length - 1, Math.floor(positives.length * p))]
      : 1;
  const t1 = quantile(0.25);
  const t2 = quantile(0.55);
  const t3 = quantile(0.82);

  const monthLabels: string[] = [];
  let lastMonth = -1;
  for (let idx = 0; idx < weeks.length; idx += 1) {
    const d = new Date(weeks[idx].weekStartSec * 1000);
    const mo = d.getUTCMonth();
    const lookaheadMo =
      idx + 2 < weeks.length ? new Date(weeks[idx + 2].weekStartSec * 1000).getUTCMonth() : mo;
    const isTinyStart = idx === 0 && lookaheadMo !== mo;
    monthLabels.push(!isTinyStart && mo !== lastMonth ? SHORT_MONTHS[mo] : "");
    lastMonth = mo;
  }

  const cells: HeatmapCell[] = [];
  for (const w of weeks) {
    const baseMs = w.weekStartSec * 1000;
    for (let di = 0; di < 7; di += 1) {
      const count = w.days[di] ?? 0;
      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (count > 0) {
        level = count <= t1 ? 1 : count <= t2 ? 2 : count <= t3 ? 3 : 4;
      }
      const date = new Date(baseMs + di * 86_400_000);
      const dateLabel = `${SHORT_MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
      const tip = `${dateLabel} · ${count} ${count === 1 ? "commit" : "commits"}`;
      cells.push({
        key: `${w.weekStartSec}-${di}`,
        level,
        count,
        dateLabel,
        tip,
      });
    }
  }

  return { monthLabels, cells };
}

export function buildLanguageBreakdown(
  languages: readonly { name: string; percent: number }[],
): LanguageSlice[] {
  const meaningful = languages.filter((item) => item.percent >= 0.1);
  if (meaningful.length === 0) return [];
  const top: LanguageSlice[] = meaningful.slice(0, 4).map((item) => ({
    name: item.name,
    percent: Math.round(item.percent * 10) / 10,
  }));
  if (meaningful.length > 4) {
    const shown = top.reduce((sum, item) => sum + item.percent, 0);
    const rest = Math.round((100 - shown) * 10) / 10;
    if (rest >= 0.5) {
      top.push({ name: "Other", percent: rest, muted: true });
    }
  }
  return top;
}

export function resolveAllReleasesUrl(
  sourceCodeUrl: string | null,
  sourceCodeHost: string | null,
  releaseUrl: string | null,
): string | null {
  const safeRepo = normalizeSafeHttpUrl(sourceCodeUrl);
  if (safeRepo) {
    const clean = safeRepo.replace(/\/+$/, "");
    const host = sourceCodeHost?.trim().toLowerCase() ?? "";
    if (host === "gitlab") return `${clean}/-/releases`;
    if (host === "github" || host === "codeberg" || host === "gitea" || host === "forgejo") {
      return `${clean}/releases`;
    }
    if (/^https?:\/\/github\.com\/[^/]+\/[^/]+$/i.test(clean)) {
      return `${clean}/releases`;
    }
  }
  return normalizeSafeHttpUrl(releaseUrl);
}

export function resolveExactReleaseUrl({
  releaseVersion,
  recentReleases,
  sourceCodeUrl,
  sourceCodeHost,
  releaseUrl,
}: {
  releaseVersion: string | null;
  recentReleases: readonly SelfHostReleaseItem[];
  sourceCodeUrl: string | null;
  sourceCodeHost: string | null;
  releaseUrl: string | null;
}): string | null {
  const trimmed = releaseVersion?.trim() ?? "";
  if (trimmed) {
    const exactMatch = recentReleases.find((rel) => rel.tag === trimmed && rel.url);
    if (exactMatch?.url) return exactMatch.url;

    const stripV = (tag: string) => tag.trim().toLowerCase().replace(/^v/, "");
    const normalized = stripV(trimmed);
    const fuzzyMatch = recentReleases.find((rel) => stripV(rel.tag) === normalized && rel.url);
    if (fuzzyMatch?.url) return fuzzyMatch.url;

    const safeRepo = normalizeSafeHttpUrl(sourceCodeUrl);
    if (safeRepo) {
      const clean = safeRepo.replace(/\/+$/, "");
      const host = sourceCodeHost?.trim().toLowerCase() ?? "";
      const encodedTag = encodeURIComponent(trimmed);
      if (host === "gitlab") return `${clean}/-/releases/${encodedTag}`;
      if (host === "github" || host === "codeberg" || host === "gitea" || host === "forgejo") {
        return `${clean}/releases/tag/${encodedTag}`;
      }
      if (/^https?:\/\/github\.com\/[^/]+\/[^/]+$/i.test(clean)) {
        return `${clean}/releases/tag/${encodedTag}`;
      }
    }
  }

  return normalizeSafeHttpUrl(releaseUrl);
}

export function selectSimilarApps(
  current: { slug: string; categorySlugs: readonly string[] },
  catalogApps: readonly SelfHostAppRecord[],
  referenceDate: string,
  limit = 6,
): SelfHostSimilarApp[] {
  if (current.categorySlugs.length === 0 || limit <= 0) return [];
  const currentSet = new Set(current.categorySlugs);
  const primarySlug = current.categorySlugs[0];

  return catalogApps
    .filter((candidate) => {
      if (candidate.slug === current.slug) return false;
      if (candidate.maintenanceStatus === "archived") return false;
      return candidate.categories.some((cat) => currentSet.has(cat.slug));
    })
    .map((candidate) => {
      let sharedCount = 0;
      let sharesPrimary = false;
      for (const cat of candidate.categories) {
        if (currentSet.has(cat.slug)) {
          sharedCount += 1;
          if (cat.slug === primarySlug) sharesPrimary = true;
        }
      }
      const baseScore = computeRecommendedScore(
        candidate,
        referenceDate,
        sharesPrimary ? primarySlug : undefined,
      );
      const overlapBonus = (sharesPrimary ? 12 : 0) + Math.min(sharedCount - 1, 2) * 8;
      return {
        candidate,
        score: baseScore + overlapBonus,
        stars: candidate.stars ?? -1,
      };
    })
    .sort(
      (a, b) =>
        b.score - a.score || b.stars - a.stars || a.candidate.slug.localeCompare(b.candidate.slug),
    )
    .slice(0, limit)
    .map(({ candidate }) => ({
      slug: candidate.slug,
      name: candidate.name,
      iconUrl: candidate.iconUrl,
    }));
}
