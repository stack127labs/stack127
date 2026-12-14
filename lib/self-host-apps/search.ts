import { softwareLicenses } from "../software-licenses/data.ts";
import {
  getCategoryRecommendedPickIndex,
  getRecommendedPickInfo,
  hasCategoryRecommendedPicks,
} from "./picks.ts";
import {
  SELF_HOST_APPS_SORTS,
  SELF_HOST_MAINTENANCE_VALUES,
  SELF_HOST_RAM_TIERS,
  SELF_HOST_SIGNALS,
  SELF_HOST_SOURCE_MODELS,
  SELF_HOST_STORAGE_TIERS,
  type SelfHostAppRecord,
  type SelfHostAppsFacetOption,
  type SelfHostAppsSearchFacets,
  type SelfHostAppsSearchParams,
  type SelfHostAppsSearchResponse,
  type SelfHostAppsSort,
  type SelfHostDockerSupport,
  type SelfHostMaintenanceStatus,
  type SelfHostRamTier,
  type SelfHostSignal,
  type SelfHostSourceModel,
  type SelfHostStorageTier,
} from "./types.ts";

export const SELF_HOST_APPS_PAGE_SIZE = 24;

export const INSTALL_METHOD_CATALOG: readonly [value: string, label: string, shortLabel: string][] =
  [
    ["docker", "Docker", "Docker"],
    ["compose", "Docker Compose", "Compose"],
    ["unraid", "Unraid", "Unraid"],
    ["truenas_scale", "TrueNAS SCALE", "TrueNAS"],
    ["umbrel", "Umbrel", "Umbrel"],
    ["yunohost", "YunoHost", "YunoHost"],
    ["casaos", "CasaOS", "CasaOS"],
    ["runtipi", "Runtipi", "Runtipi"],
    ["cosmos", "Cosmos", "Cosmos"],
    ["openmediavault", "openmediavault", "OMV"],
    ["synology", "Synology", "Synology"],
    ["qnap", "QNAP", "QNAP"],
    ["proxmox", "Proxmox", "Proxmox"],
    ["home_assistant_os", "Home Assistant OS", "HAOS"],
    ["kubernetes", "Kubernetes", "K8s"],
    ["helm", "Helm", "Helm"],
    ["native", "Native", "Native"],
    ["binary", "Binary", "Binary"],
    ["package", "System package", "Package"],
  ];

const INSTALL_VALUE_SET = new Set(INSTALL_METHOD_CATALOG.map(([value]) => value));
const INSTALL_SHORT_LABEL = new Map(
  INSTALL_METHOD_CATALOG.map(([value, , shortLabel]) => [value, shortLabel]),
);
const CONCRETE_LICENSES = softwareLicenses.filter((item) => item.section !== "patterns");
const LICENSE_ID_SET = new Set(CONCRETE_LICENSES.map((item) => item.id));
const LICENSE_SHORT_BY_ID = new Map(CONCRETE_LICENSES.map((item) => [item.id, item.shortName]));

const ALLOWED_QUERY_KEYS = new Set([
  "q",
  "sort",
  "page",
  "category",
  "license",
  "source",
  "docker",
  "install",
  "ram",
  "storage",
  "maintenance",
  "hideArchived",
  "signal",
]);

export class SelfHostAppsSearchInputError extends Error {}

export function defaultSelfHostAppsSearchParams(lockedCategory?: string): SelfHostAppsSearchParams {
  return {
    q: "",
    sort: "recommended",
    page: 1,
    category: lockedCategory ? [lockedCategory] : [],
    license: [],
    source: [],
    docker: [],
    install: [],
    ram: "",
    storage: "",
    maintenance: [],
    hideArchived: false,
    signal: [],
  };
}

function hasControlChars(text: string): boolean {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code < 32 || code === 127) return true;
  }
  return false;
}

function stripControlChars(text: string): string {
  let out = "";
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    out += code < 32 || code === 127 ? " " : text[i];
  }
  return out;
}

function normalizeRamValue(raw: string): SelfHostRamTier | "" {
  if (!raw) return "";
  if (raw === "under 1gb") return "under-1gb";
  return (SELF_HOST_RAM_TIERS as readonly string[]).includes(raw) ? (raw as SelfHostRamTier) : "";
}

/** Strict parser for the public API route (throws 400 error on unknown/malformed inputs). */
export function parseSelfHostAppsSearchParams(params: URLSearchParams): SelfHostAppsSearchParams {
  if (params.size > 100 || params.toString().length > 8_192) {
    throw new SelfHostAppsSearchInputError("Too many search parameters.");
  }
  for (const key of params.keys()) {
    if (!ALLOWED_QUERY_KEYS.has(key)) {
      throw new SelfHostAppsSearchInputError("Unknown parameter.");
    }
  }

  const single = (key: string, allowed?: readonly string[]) => {
    const values = params.getAll(key);
    if (values.length > 1) throw new SelfHostAppsSearchInputError(`Use one ${key} value.`);
    const value = (values[0] ?? "").trim();
    if (value && allowed && !allowed.includes(value)) {
      throw new SelfHostAppsSearchInputError(`Invalid ${key} value.`);
    }
    return value;
  };

  const multiple = (key: string, allowed?: ReadonlySet<string> | readonly string[]) => {
    const allowedSet = allowed instanceof Set ? allowed : allowed ? new Set(allowed) : null;
    const values = [
      ...new Set(
        params
          .getAll(key)
          .map((v) => v.trim())
          .filter(Boolean),
      ),
    ];
    for (const value of values) {
      if (allowedSet) {
        if (!allowedSet.has(value)) {
          throw new SelfHostAppsSearchInputError(`Invalid ${key} value.`);
        }
      } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) || value.length > 120) {
        throw new SelfHostAppsSearchInputError(`Invalid ${key} value.`);
      }
    }
    return values;
  };

  const q = single("q");
  if (q.length > 200 || hasControlChars(q)) {
    throw new SelfHostAppsSearchInputError(
      "Search must be at most 200 characters with no control characters.",
    );
  }

  const rawPage = single("page");
  if (rawPage && (!/^[1-9]\d*$/.test(rawPage) || !Number.isSafeInteger(Number(rawPage)))) {
    throw new SelfHostAppsSearchInputError("Page must be a positive integer.");
  }

  const rawSort = single("sort");
  const mappedSort =
    rawSort === "healthy" ? "updated" : rawSort === "popular" ? "recommended" : rawSort;
  if (mappedSort && !(SELF_HOST_APPS_SORTS as readonly string[]).includes(mappedSort)) {
    throw new SelfHostAppsSearchInputError("Invalid sort value.");
  }

  const rawRam = single("ram");
  const normalizedRam = normalizeRamValue(rawRam);
  if (rawRam && !normalizedRam) {
    throw new SelfHostAppsSearchInputError("Invalid ram value.");
  }

  const rawStorage = single("storage", SELF_HOST_STORAGE_TIERS) as SelfHostStorageTier | "";
  const rawHideArchived = single("hideArchived", ["1", "0", "true", "false"]);

  return {
    q,
    sort: (mappedSort || "recommended") as SelfHostAppsSort,
    page: Math.min(Number(rawPage || 1), 1_000_000),
    category: multiple("category"),
    license: multiple("license", LICENSE_ID_SET),
    source: multiple("source", SELF_HOST_SOURCE_MODELS) as SelfHostSourceModel[],
    docker: multiple("docker", ["supported"]),
    install: multiple("install", INSTALL_VALUE_SET),
    ram: normalizedRam,
    storage: rawStorage,
    maintenance: multiple(
      "maintenance",
      SELF_HOST_MAINTENANCE_VALUES,
    ) as SelfHostMaintenanceStatus[],
    hideArchived: rawHideArchived === "1" || rawHideArchived === "true",
    signal: multiple("signal", SELF_HOST_SIGNALS) as SelfHostSignal[],
  };
}

/** Lenient parser for browser URLs: drops unknown/tracking keys (like utm_*) and stale categories cleanly. */
export function parseBrowserSearchParams(
  params: URLSearchParams,
  lockedCategory?: string,
  allowedCategories?: ReadonlySet<string>,
): SelfHostAppsSearchParams {
  const clean = new URLSearchParams();
  for (const [key, rawValue] of params.entries()) {
    if (!ALLOWED_QUERY_KEYS.has(key)) continue;
    const value = stripControlChars(rawValue).trim();
    if (!value) continue;
    if (key === "category" && lockedCategory) continue;
    if (key === "q") {
      if (!clean.has("q")) clean.set("q", value.slice(0, 200));
      continue;
    }
    if (key === "sort") {
      const mapped = value === "healthy" ? "updated" : value === "popular" ? "recommended" : value;
      if ((SELF_HOST_APPS_SORTS as readonly string[]).includes(mapped) && !clean.has("sort")) {
        clean.set("sort", mapped);
      }
      continue;
    }
    if (key === "page") {
      if (/^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value)) && !clean.has("page")) {
        clean.set("page", value);
      }
      continue;
    }
    if (key === "ram") {
      const normalized = normalizeRamValue(value);
      if (normalized && !clean.has("ram")) clean.set("ram", normalized);
      continue;
    }
    if (key === "storage") {
      if ((SELF_HOST_STORAGE_TIERS as readonly string[]).includes(value) && !clean.has("storage")) {
        clean.set("storage", value);
      }
      continue;
    }
    if (key === "hideArchived") {
      if ((value === "1" || value === "true") && !clean.has("hideArchived")) {
        clean.set("hideArchived", "1");
      }
      continue;
    }
    if (
      key === "category" &&
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) &&
      value.length <= 120 &&
      (!allowedCategories || allowedCategories.has(value))
    ) {
      clean.append("category", value);
    } else if (key === "license" && LICENSE_ID_SET.has(value)) {
      clean.append("license", value);
    } else if (key === "source" && (SELF_HOST_SOURCE_MODELS as readonly string[]).includes(value)) {
      clean.append("source", value);
    } else if (key === "docker" && value === "supported") {
      clean.append("docker", value);
    } else if (key === "install" && INSTALL_VALUE_SET.has(value)) {
      clean.append("install", value);
    } else if (
      key === "maintenance" &&
      (SELF_HOST_MAINTENANCE_VALUES as readonly string[]).includes(value)
    ) {
      clean.append("maintenance", value);
    } else if (key === "signal" && (SELF_HOST_SIGNALS as readonly string[]).includes(value)) {
      clean.append("signal", value);
    }
  }

  const parsed = parseSelfHostAppsSearchParams(clean);
  if (lockedCategory) {
    parsed.category = [lockedCategory];
  }
  return parsed;
}

/** Serialize state into canonical URL query string (omitting defaults and locked category). */
export function buildSelfHostSearchQuery(
  params: SelfHostAppsSearchParams,
  options: { lockedCategory?: string; includeLockedCategory?: boolean } = {},
): string {
  const out = new URLSearchParams();
  const q = params.q.trim();
  if (q) out.set("q", q);
  if (params.sort !== "recommended") out.set("sort", params.sort);

  const categories = options.lockedCategory
    ? options.includeLockedCategory
      ? [options.lockedCategory]
      : []
    : [...new Set(params.category)].sort();
  for (const value of categories) out.append("category", value);

  for (const value of [...new Set(params.license)].sort()) out.append("license", value);
  for (const value of [...new Set(params.source)].sort()) out.append("source", value);
  for (const value of [...new Set(params.docker)].sort()) out.append("docker", value);
  for (const value of [...new Set(params.install)].sort()) out.append("install", value);
  if (params.ram) out.set("ram", params.ram);
  if (params.storage) out.set("storage", params.storage);
  for (const value of [...new Set(params.maintenance)].sort()) out.append("maintenance", value);
  if (params.hideArchived) out.set("hideArchived", "1");
  for (const value of [...new Set(params.signal)].sort()) out.append("signal", value);
  if (params.page > 1) out.set("page", String(params.page));

  return out.toString();
}

const VALID_CATEGORY_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type SelfHostFilterTarget = {
  pathname: string;
  url: string;
  targetLockedCategory: string | undefined;
};

/**
 * Resolve the canonical route and query string for a self-host filter state:
 * - Exactly 1 valid published category routes to `/self-host-apps/categories/<slug>`
 * - 0 categories, 2+ categories, or an unpublished category stays on `/self-host-apps`
 */
export function resolveSelfHostFilterTarget(
  nextParams: SelfHostAppsSearchParams,
  publishedCategories?: ReadonlySet<string> | readonly string[] | null,
  options: { preservePage?: boolean } = {},
): SelfHostFilterTarget {
  const page = options.preservePage ? nextParams.page : 1;
  const cleanCategories = [
    ...new Set(
      nextParams.category
        .map((value) => value.trim())
        .filter((slug) => Boolean(slug) && VALID_CATEGORY_SLUG_RE.test(slug) && slug.length <= 120),
    ),
  ];

  const publishedSet =
    publishedCategories instanceof Set
      ? publishedCategories
      : publishedCategories
        ? new Set(publishedCategories)
        : null;

  if (cleanCategories.length === 1 && (!publishedSet || publishedSet.has(cleanCategories[0]))) {
    const slug = cleanCategories[0];
    const pathname = `/self-host-apps/categories/${encodeURIComponent(slug)}`;
    const query = buildSelfHostSearchQuery(
      { ...nextParams, category: [slug], page },
      { lockedCategory: slug, includeLockedCategory: false },
    );
    return {
      pathname,
      url: query ? `${pathname}?${query}` : pathname,
      targetLockedCategory: slug,
    };
  }

  const pathname = "/self-host-apps";
  const query = buildSelfHostSearchQuery({ ...nextParams, category: cleanCategories, page });
  return {
    pathname,
    url: query ? `${pathname}?${query}` : pathname,
    targetLockedCategory: undefined,
  };
}

/**
 * Build the canonical route and query string for switching the category filter.
 * Published categories route to `/self-host-apps/categories/<slug>` while keeping
 * other active filters, search query, and sort order.
 */
export function buildSelfHostCategoryDestination(
  nextCategory: string | null | undefined,
  currentParams: SelfHostAppsSearchParams,
  publishedCategories?: ReadonlySet<string> | readonly string[] | null,
  options: { preservePage?: boolean } = {},
): string {
  const slug = (nextCategory ?? "").trim();
  return resolveSelfHostFilterTarget(
    { ...currentParams, category: slug ? [slug] : [] },
    publishedCategories,
    options,
  ).url;
}

export function countActiveFilters(
  params: SelfHostAppsSearchParams,
  lockedCategory?: string,
): number {
  const categoryCount = lockedCategory ? 0 : params.category.length;
  return (
    categoryCount +
    params.license.length +
    params.source.length +
    params.docker.length +
    params.install.length +
    (params.ram ? 1 : 0) +
    (params.storage ? 1 : 0) +
    params.maintenance.length +
    (params.hideArchived ? 1 : 0) +
    params.signal.length
  );
}

function ramCeilingMb(tier: SelfHostRamTier): number | null {
  if (tier === "under-512mb") return 512;
  if (tier === "under-1gb") return 1024;
  if (tier === "1-2gb") return 2048;
  if (tier === "2-4gb") return 4096;
  return null;
}

function matchesRamCeiling(app: SelfHostAppRecord, tier: SelfHostRamTier | ""): boolean {
  if (!tier) return true;
  const ram = app.ramMinMb;
  if (ram === null) return false;
  if (tier === "4gb+") return ram >= 4096;
  const maxAllowed = ramCeilingMb(tier);
  if (maxAllowed === null) return true;
  return tier === "under-512mb" || tier === "under-1gb" ? ram < maxAllowed : ram <= maxAllowed;
}

export function deriveStorageTier(
  app: Pick<SelfHostAppRecord, "storageProfile" | "storageMinGb">,
): SelfHostStorageTier | null {
  if (
    app.storageProfile &&
    (SELF_HOST_STORAGE_TIERS as readonly string[]).includes(app.storageProfile)
  ) {
    return app.storageProfile as SelfHostStorageTier;
  }
  if (app.storageMinGb === null) return null;
  if (app.storageMinGb < 1) return "tiny";
  if (app.storageMinGb < 10) return "low";
  if (app.storageMinGb < 100) return "medium";
  return "high";
}

function effectiveInstallSet(app: SelfHostAppRecord): Set<string> {
  const set = new Set(app.installMethods);
  if (app.dockerSupport === "official" || app.dockerSupport === "community") set.add("docker");
  if (app.composeSupport === true) set.add("compose");
  return set;
}

function latestActivityTimestamp(app: SelfHostAppRecord): number {
  const commitTs = app.lastCommitAt ? Date.parse(app.lastCommitAt) : Number.NaN;
  const releaseTs = app.releasePublishedAt ? Date.parse(app.releasePublishedAt) : Number.NaN;
  const validCommit = Number.isFinite(commitTs) ? commitTs : -1;
  const validRelease = Number.isFinite(releaseTs) ? releaseTs : -1;
  return Math.max(validCommit, validRelease);
}

function queryMatchScore(app: SelfHostAppRecord, words: string[], phrase: string): number {
  const name = app.name.toLowerCase();
  const slug = app.slug.toLowerCase();
  if (name === phrase || slug === phrase) return 4;
  if (name.startsWith(phrase) || slug.startsWith(phrase)) return 3;
  if (words.every((word) => name.includes(word) || slug.includes(word))) return 2;
  const haystack = [
    name,
    slug,
    app.summary,
    app.publisherName ?? "",
    app.licenseLabel ?? "",
    ...app.categories.map((cat) => `${cat.name} ${cat.slug}`),
    ...app.installMethods,
    ...app.databaseTypes,
  ]
    .join(" ")
    .toLowerCase();
  return words.every((word) => haystack.includes(word)) ? 1 : 0;
}

/** Build facet counts for the directory (or locked category scope). */
export function buildSelfHostFacets(
  catalog: readonly SelfHostAppRecord[],
  categoryScope: readonly string[] = [],
): SelfHostAppsSearchFacets {
  const categoryCounts = new Map<string, { name: string; count: number }>();
  for (const app of catalog) {
    for (const cat of app.categories) {
      const existing = categoryCounts.get(cat.slug);
      if (existing) existing.count += 1;
      else categoryCounts.set(cat.slug, { name: cat.name, count: 1 });
    }
  }

  const scoped =
    categoryScope.length > 0
      ? catalog.filter((app) => app.categories.some((cat) => categoryScope.includes(cat.slug)))
      : catalog;

  const licenseCounts = new Map<string, number>();
  const installCounts = new Map<string, number>();

  for (const app of scoped) {
    if (app.licenseId) {
      licenseCounts.set(app.licenseId, (licenseCounts.get(app.licenseId) ?? 0) + 1);
    }
    for (const method of effectiveInstallSet(app)) {
      installCounts.set(method, (installCounts.get(method) ?? 0) + 1);
    }
  }

  const categories: SelfHostAppsFacetOption[] = [...categoryCounts.entries()]
    .map(([slug, info]) => ({ value: slug, label: info.name, count: info.count }))
    .sort((a, b) => a.label.localeCompare(b.label));

  const licenses: SelfHostAppsFacetOption[] = CONCRETE_LICENSES.filter((item) =>
    licenseCounts.has(item.id),
  )
    .map((item) => ({
      value: item.id,
      label: item.shortName,
      count: licenseCounts.get(item.id) ?? 0,
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  const installMethods: SelfHostAppsFacetOption[] = INSTALL_METHOD_CATALOG.filter(([value]) =>
    installCounts.has(value),
  ).map(([value, label]) => ({
    value,
    label,
    count: installCounts.get(value) ?? 0,
  }));

  return { categories, licenses, installMethods };
}

const HOMELAB_CATALOG_METHODS = new Set([
  "unraid",
  "truenas_scale",
  "umbrel",
  "casaos",
  "yunohost",
  "runtipi",
  "cosmos",
  "proxmox",
  "home_assistant_os",
  "openmediavault",
  "synology",
  "qnap",
]);

/**
 * Score for the default "Recommended" sort:
 * - Archived projects always sink to the bottom (even if previously curated).
 * - Stale projects remain `stale` (not archived), taking only the normal recency
 *   penalty so active peers naturally outrank them.
 * - Curated staples, standout gems, and extended category picks use organic-scale
 *   boosts so Page 1 blends well-known staples, lesser-known gems, and rising apps.
 * - Trending uses real 30-day star gain when available (Step 2a), falling back to
 *   rising star velocity on active repos created within the last 36 months.
 */
export function computeRecommendedScore(
  app: SelfHostAppRecord,
  referenceDate: string,
  activeCategory?: string,
): number {
  const stars = Math.max(0, app.stars ?? 0);
  if (app.maintenanceStatus === "archived") {
    return -1000 + Math.log10(1 + stars);
  }

  const refMs = Date.parse(referenceDate) || Date.now();
  const dayMs = 86_400_000;

  // 1. Trending / momentum (0..55 pts)
  let trendingPts = 0;
  if (typeof app.starsGain30d === "number" && Number.isFinite(app.starsGain30d)) {
    trendingPts = app.starsGain30d > 0 ? Math.min(55, Math.log10(1 + app.starsGain30d) * 16) : 0;
  } else if (app.maintenanceStatus === "active" && stars >= 250 && app.repoCreatedAt) {
    const createdMs = Date.parse(app.repoCreatedAt);
    if (Number.isFinite(createdMs) && refMs > createdMs) {
      const ageDays = Math.max(30, (refMs - createdMs) / dayMs);
      if (ageDays <= 1095) {
        const monthlyVelocity = (stars / ageDays) * 30;
        const ageWeight = ageDays <= 540 ? 1 : Math.max(0.25, 1 - ((ageDays - 540) / 555) * 0.75);
        trendingPts = Math.min(36, Math.log10(1 + monthlyVelocity) * 10 * ageWeight);
      }
    }
  }

  // 2. Log-scaled stars (0..60 pts): smooth curve so 250k does not crush 15k staples
  const starsPts = stars > 0 ? Math.min(60, Math.log10(1 + stars) * 11.5) : 0;

  // 3. Maintenance & recency (-20..+26 pts)
  let recencyPts = 0;
  if (app.maintenanceStatus === "active") {
    const latestTs = latestActivityTimestamp(app);
    const daysSince = latestTs > 0 ? Math.max(0, (refMs - latestTs) / dayMs) : 999;
    if (daysSince <= 30) recencyPts = 26;
    else if (daysSince <= 90) recencyPts = 21;
    else if (daysSince <= 180) recencyPts = 16;
    else recencyPts = 10;
  } else if (app.maintenanceStatus === "slow") {
    recencyPts = 2;
  } else if (app.maintenanceStatus === "stale") {
    recencyPts = -20;
  }

  // 4. Self-host install readiness (0..26 pts)
  const methods = effectiveInstallSet(app);
  let installPts = 0;
  if (app.dockerSupport === "official") installPts += 8;
  else if (app.dockerSupport === "community") installPts += 3;
  if (methods.has("compose")) installPts += 6;
  let homelabCount = 0;
  for (const m of methods) {
    if (HOMELAB_CATALOG_METHODS.has(m)) homelabCount += 1;
  }
  installPts += Math.min(12, homelabCount * 3);

  // 5. Source model & metadata completeness (-4..+12 pts)
  const sourcePts =
    app.sourceModel === "open_source"
      ? 6
      : app.sourceModel === "source_available"
        ? 2
        : app.sourceModel === "unknown"
          ? -4
          : 0;
  const completenessPts = (app.iconUrl ? 3 : 0) + (app.ramMinMb !== null ? 3 : 0);

  // 6. Curated tier boost (category-specific picks on category pages; global blended tiers on main directory)
  let pickPts = 0;
  if (activeCategory && hasCategoryRecommendedPicks(activeCategory)) {
    const catIdx = getCategoryRecommendedPickIndex(activeCategory, app.slug);
    if (catIdx !== null) {
      pickPts = Math.max(36, 72 - catIdx * 3);
    }
  } else {
    const pick = getRecommendedPickInfo(app.slug);
    if (pick) {
      if (pick.tier === "staple") {
        pickPts = Math.max(38, 48 - pick.tierIndex);
      } else if (pick.tier === "gem") {
        pickPts = Math.max(22, 36 - pick.tierIndex * 0.45);
      } else {
        pickPts = Math.max(8, 22 - pick.tierIndex * 0.28);
      }
    }
  }

  return pickPts + trendingPts + starsPts + recencyPts + installPts + sourcePts + completenessPts;
}

const RECOMMENDED_DIVERSITY_PAGES = 5;
const RECOMMENDED_MAX_PER_CATEGORY_PER_PAGE = 2;

/**
 * Keep default unfiltered Recommended browsing varied across categories by capping
 * any single primary category to 2 cards per page across the first 5 pages.
 * Never promotes archived apps ahead of non-archived apps, preserves descending
 * score order within each page, and emits every matched item exactly once.
 */
function diversifyRecommendedPages<T extends { app: SelfHostAppRecord }>(items: readonly T[]): T[] {
  const used = new Uint8Array(items.length);
  const result: T[] = [];

  for (let page = 0; page < RECOMMENDED_DIVERSITY_PAGES && result.length < items.length; page++) {
    const categoryCounts = new Map<string, number>();
    const pageIndices: number[] = [];

    for (let i = 0; i < items.length && pageIndices.length < SELF_HOST_APPS_PAGE_SIZE; i++) {
      if (used[i] || items[i].app.maintenanceStatus === "archived") continue;
      const primaryCategory = items[i].app.categories[0]?.slug ?? "__none__";
      const count = categoryCounts.get(primaryCategory) ?? 0;
      if (count < RECOMMENDED_MAX_PER_CATEGORY_PER_PAGE) {
        categoryCounts.set(primaryCategory, count + 1);
        pageIndices.push(i);
        used[i] = 1;
      }
    }

    if (
      pageIndices.length < SELF_HOST_APPS_PAGE_SIZE &&
      result.length + pageIndices.length < items.length
    ) {
      for (let i = 0; i < items.length && pageIndices.length < SELF_HOST_APPS_PAGE_SIZE; i++) {
        if (used[i]) continue;
        pageIndices.push(i);
        used[i] = 1;
      }
    }

    pageIndices.sort((a, b) => a - b);
    for (const idx of pageIndices) {
      result.push(items[idx]);
    }
  }

  for (let i = 0; i < items.length; i++) {
    if (!used[i]) result.push(items[i]);
  }
  return result;
}

/** Filter, sort, and paginate the self-host catalog cleanly. */
export function selectSelfHostApps(
  catalog: readonly SelfHostAppRecord[],
  params: SelfHostAppsSearchParams,
  referenceDate: string,
): SelfHostAppsSearchResponse {
  const knownCategories = new Set(catalog.flatMap((app) => app.categories.map((cat) => cat.slug)));
  if (params.category.some((slug) => !knownCategories.has(slug))) {
    throw new SelfHostAppsSearchInputError("Unknown category.");
  }

  const phrase = params.q.trim().toLowerCase().replace(/\s+/g, " ");
  const words = phrase ? phrase.split(" ").filter(Boolean) : [];
  const activeCategory = params.category.length === 1 ? params.category[0] : undefined;

  const matched: { app: SelfHostAppRecord; score: number; recScore: number }[] = [];

  for (const app of catalog) {
    let score = 0;
    if (words.length > 0) {
      score = queryMatchScore(app, words, phrase);
      if (score === 0) continue;
    }

    if (
      params.category.length > 0 &&
      !app.categories.some((cat) => params.category.includes(cat.slug))
    ) {
      continue;
    }

    if (params.license.length > 0 && (!app.licenseId || !params.license.includes(app.licenseId))) {
      continue;
    }

    if (params.source.length > 0 && !params.source.includes(app.sourceModel)) {
      continue;
    }

    if (
      params.docker.length > 0 &&
      app.dockerSupport !== "official" &&
      app.dockerSupport !== "community"
    ) {
      continue;
    }

    if (params.install.length > 0) {
      const methods = effectiveInstallSet(app);
      if (!params.install.some((wanted) => methods.has(wanted))) continue;
    }

    if (!matchesRamCeiling(app, params.ram)) {
      continue;
    }

    if (params.storage) {
      const tier = deriveStorageTier(app);
      if (tier !== params.storage) continue;
    }

    if (params.hideArchived && app.maintenanceStatus === "archived") {
      continue;
    }

    if (params.maintenance.length > 0 && !params.maintenance.includes(app.maintenanceStatus)) {
      continue;
    }

    if (params.signal.length > 0) {
      const methods = effectiveInstallSet(app);
      let signalOk = true;
      for (const sig of params.signal) {
        if (sig === "mobile" && !app.surfaces.includes("mobile")) signalOk = false;
        if (sig === "database" && app.requiresDatabase !== true) signalOk = false;
        if (sig === "no-db" && app.requiresDatabase !== false) signalOk = false;
        if (sig === "compose" && !methods.has("compose")) signalOk = false;
      }
      if (!signalOk) continue;
    }

    matched.push({
      app,
      score,
      recScore: computeRecommendedScore(app, referenceDate, activeCategory),
    });
  }

  matched.sort((a, b) => {
    if (words.length > 0 && params.sort === "recommended" && a.score !== b.score) {
      return b.score - a.score;
    }
    if (params.sort === "name") {
      return a.app.name.localeCompare(b.app.name);
    }
    if (params.sort === "stars") {
      const diff = (b.app.stars ?? -1) - (a.app.stars ?? -1);
      return diff !== 0 ? diff : b.recScore - a.recScore;
    }
    if (params.sort === "lowest-ram") {
      const left = a.app.ramMinMb ?? Number.POSITIVE_INFINITY;
      const right = b.app.ramMinMb ?? Number.POSITIVE_INFINITY;
      if (left !== right) return left - right;
      return b.recScore - a.recScore;
    }
    if (params.sort === "updated") {
      const diff = latestActivityTimestamp(b.app) - latestActivityTimestamp(a.app);
      if (diff !== 0) return diff;
      return b.recScore - a.recScore;
    }
    // Default: recommended
    if (b.recScore !== a.recScore) {
      return b.recScore - a.recScore;
    }
    const starsDiff = (b.app.stars ?? -1) - (a.app.stars ?? -1);
    return starsDiff !== 0 ? starsDiff : a.app.name.localeCompare(b.app.name);
  });

  const ordered =
    params.sort === "recommended" &&
    words.length === 0 &&
    params.category.length === 0 &&
    matched.length > RECOMMENDED_MAX_PER_CATEGORY_PER_PAGE
      ? diversifyRecommendedPages(matched)
      : matched;

  const total = ordered.length;
  const totalPages = Math.max(1, Math.ceil(total / SELF_HOST_APPS_PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, params.page), totalPages);
  const offset = (currentPage - 1) * SELF_HOST_APPS_PAGE_SIZE;
  const apps = ordered.slice(offset, offset + SELF_HOST_APPS_PAGE_SIZE).map((item) => item.app);

  return {
    apps,
    total,
    catalogTotal: catalog.length,
    currentPage,
    totalPages,
    pageSize: SELF_HOST_APPS_PAGE_SIZE,
    facets: buildSelfHostFacets(catalog, params.category),
    referenceDate,
  };
}

/* ---------------- Display formatters (deterministic, zero em/en-dashes) ---------------- */

export function formatStars(stars: number | null): string | null {
  if (stars === null || stars <= 0) return null;
  if (stars >= 999_500) return `${(stars / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (stars >= 100_000) return `${Math.round(stars / 1000)}k`;
  if (stars >= 1_000) return `${(stars / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(stars);
}

function formatMbValue(mb: number): string {
  if (mb >= 1024) {
    const gb = mb / 1024;
    return `${Number.isInteger(gb) ? gb : gb.toFixed(1).replace(/\.0$/, "")} GB`;
  }
  return `${Math.round(mb)} MB`;
}

export function formatRamRange(minMb: number | null, maxMb: number | null): string | null {
  if (minMb === null && maxMb === null) return null;
  const lo = minMb ?? maxMb ?? 0;
  const hi = maxMb ?? minMb ?? 0;
  if (lo <= 0 && hi <= 0) return null;
  if (hi <= 256) return "<256 MB RAM";
  if (lo === hi || hi <= lo) return `${formatMbValue(lo)} RAM`;
  if (lo >= 1024 && hi >= 1024) {
    const loGb = Number.isInteger(lo / 1024)
      ? String(lo / 1024)
      : (lo / 1024).toFixed(1).replace(/\.0$/, "");
    const hiGb = Number.isInteger(hi / 1024)
      ? String(hi / 1024)
      : (hi / 1024).toFixed(1).replace(/\.0$/, "");
    return loGb === hiGb ? `${loGb} GB RAM` : `${loGb}-${hiGb} GB RAM`;
  }
  return `${formatMbValue(lo)}-${formatMbValue(hi)} RAM`;
}

export function formatStorageLabel(profile: string | null, minGb: number | null): string | null {
  const tier = deriveStorageTier({ storageProfile: profile, storageMinGb: minGb });
  if (!tier) return null;
  if (tier === "tiny") return "Tiny";
  if (tier === "low") return "Low";
  if (tier === "medium") return "Medium";
  if (tier === "high") return "High";
  return "Varies";
}

export function formatResourcesCell(
  app: Pick<SelfHostAppRecord, "ramMinMb" | "ramMaxMb" | "storageProfile" | "storageMinGb">,
): string {
  const ram = formatRamRange(app.ramMinMb, app.ramMaxMb);
  const storage = formatStorageLabel(app.storageProfile, app.storageMinGb);
  if (ram && storage) return `${ram} · ${storage}`;
  if (ram) return ram;
  if (storage) return `${storage} storage`;
  return "Not listed";
}

const DB_NAME_LABELS: Record<string, string> = {
  postgresql: "PostgreSQL",
  postgres: "PostgreSQL",
  mysql: "MySQL",
  mariadb: "MariaDB",
  sqlite: "SQLite",
  sqlite3: "SQLite",
  mongodb: "MongoDB",
  mongo: "MongoDB",
  redis: "Redis",
  valkey: "Valkey",
  clickhouse: "ClickHouse",
  elasticsearch: "Elasticsearch",
  opensearch: "OpenSearch",
  influxdb: "InfluxDB",
};

function formatDbName(raw: string): string {
  const key = raw.trim().toLowerCase();
  return DB_NAME_LABELS[key] ?? raw.trim();
}

export function formatDatabaseSummary(
  requiresDatabase: boolean | null,
  databaseTypes: readonly string[],
): string {
  const cleaned = [...new Set(databaseTypes.map(formatDbName).filter(Boolean))];
  if (cleaned.length > 0) {
    if (cleaned.length === 1 && cleaned[0] === "SQLite" && requiresDatabase === false) {
      return "Built-in SQLite";
    }
    return cleaned.slice(0, 2).join(" or ");
  }
  if (requiresDatabase === false) return "None needed";
  if (requiresDatabase === true) return "External DB";
  return "Not listed";
}

const INSTALL_DISPLAY_PRIORITY = [
  "docker",
  "compose",
  "unraid",
  "truenas_scale",
  "umbrel",
  "yunohost",
  "casaos",
  "kubernetes",
  "helm",
  "native",
  "binary",
  "package",
];

export function formatInstallSummary(
  installMethods: readonly string[],
  dockerSupport: SelfHostDockerSupport,
  composeSupport: boolean | null,
): string {
  const set = new Set(installMethods);
  if (dockerSupport === "official" || dockerSupport === "community") set.add("docker");
  if (composeSupport === true) set.add("compose");

  const ordered: string[] = [];
  for (const key of INSTALL_DISPLAY_PRIORITY) {
    if (set.has(key)) {
      const label = INSTALL_SHORT_LABEL.get(key);
      if (label) ordered.push(label);
    }
    if (ordered.length >= 3) break;
  }
  return ordered.length > 0 ? ordered.join(" · ") : "Manual install";
}

const UTC_MONTH_DAY = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

export function formatShortDate(iso: string | null, referenceDateIso: string): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  const ref = new Date(referenceDateIso);
  if (Number.isNaN(date.getTime()) || Number.isNaN(ref.getTime())) return null;
  const diffDays = Math.floor((ref.getTime() - date.getTime()) / 86_400_000);
  if (diffDays >= 0 && diffDays < 330) return UTC_MONTH_DAY.format(date);
  return String(date.getUTCFullYear());
}

export function formatRelativeAge(iso: string | null, referenceDateIso: string): string | null {
  if (!iso) return null;
  const ts = Date.parse(iso);
  const ref = Date.parse(referenceDateIso);
  if (!Number.isFinite(ts) || !Number.isFinite(ref)) return null;
  const days = Math.max(0, Math.floor((ref - ts) / 86_400_000));
  if (days < 1) return "today";
  if (days < 30) return `${days}d ago`;
  if (days < 365) return `${Math.max(1, Math.floor(days / 30))}mo ago`;
  return `${Math.max(1, Math.floor(days / 365))}y ago`;
}

const CATEGORY_ACRONYMS: Record<string, string> = {
  ai: "AI",
  bi: "BI",
  ml: "ML",
  pdfs: "PDFs",
  pdf: "PDF",
  iot: "IoT",
  dns: "DNS",
  docker: "Docker",
  paas: "PaaS",
  git: "Git",
  rss: "RSS",
  vpn: "VPN",
};

/** Sentence-case a DB category name while preserving technical acronyms (AI, ML, PDFs, IoT, DNS). */
export function formatCategoryName(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const formatted = trimmed.replace(/\b[a-z]+\b/gi, (word) => {
    const lower = word.toLowerCase();
    return CATEGORY_ACRONYMS[lower] ?? lower;
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

/** Lowercase only the leading word when it is not an acronym, for mid-sentence use. */
export function formatCategoryInSentence(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "";
  const firstWord = trimmed.split(/[^A-Za-z]+/)[0] ?? "";
  if (CATEGORY_ACRONYMS[firstWord.toLowerCase()]) return trimmed;
  return trimmed.charAt(0).toLowerCase() + trimmed.slice(1);
}

export function formatDevelopmentSummary(
  app: Pick<SelfHostAppRecord, "maintenanceStatus" | "lastCommitAt" | "releasePublishedAt">,
  referenceDateIso: string,
): { tone: "success" | "warning" | "danger" | "neutral"; text: string } {
  const labels: Record<
    SelfHostMaintenanceStatus,
    { label: string; tone: "success" | "warning" | "danger" | "neutral" }
  > = {
    active: { label: "Active", tone: "success" },
    slow: { label: "Slow", tone: "warning" },
    stale: { label: "Stale", tone: "warning" },
    archived: { label: "Archived", tone: "danger" },
    unknown: { label: "Unknown", tone: "neutral" },
  };
  const info = labels[app.maintenanceStatus] ?? labels.unknown;
  const age = formatRelativeAge(app.lastCommitAt ?? app.releasePublishedAt, referenceDateIso);
  if (!age) return { tone: info.tone, text: info.label };
  return { tone: info.tone, text: `${info.label} · ${age}` };
}

export function formatLatestReleaseSummary(
  app: Pick<SelfHostAppRecord, "releaseVersion" | "releasePublishedAt">,
  referenceDateIso: string,
): string {
  const version = app.releaseVersion?.trim();
  const when = formatShortDate(app.releasePublishedAt, referenceDateIso);
  if (version && when) return `${version} · ${when}`;
  if (version) return version;
  if (when) return `Released ${when}`;
  return "No tagged release";
}

function compactRawLicenseLabel(raw: string, sourceModel: SelfHostSourceModel): string {
  const firstClause = raw.split(";")[0]?.trim() ?? raw.trim();
  const lower = firstClause.toLowerCase();
  if (lower.startsWith("mixed")) return "Mixed";
  if (lower.includes("polyform shield")) return "PolyForm Shield";
  if (lower.includes("polyform noncommercial")) return "PolyForm NC";
  if (lower.includes("sustainable use")) return "Sustainable Use";
  if (lower.includes("business source") || lower.includes("busl")) return "BUSL-1.1";
  if (lower.includes("functional source") || lower.startsWith("fsl")) return "FSL";
  if (lower.includes("elastic license")) return "Elastic-2.0";
  if (lower.includes("server side public") || lower.includes("sspl")) return "SSPL-1.0";
  if (
    lower.includes("no license") ||
    lower.includes("no open-source") ||
    lower.includes("not publicly")
  ) {
    return "No license";
  }
  const withoutFor = firstClause
    .replace(/\s+for\s+.+$/i, "")
    .replace(/\s+License$/i, "")
    .trim();
  if (withoutFor.length <= 20) return withoutFor;
  return sourceModel === "closed_source" ? "Proprietary" : "Custom";
}

export function formatLicenseFooter(
  licenseId: string | null,
  licenseLabel: string | null,
  sourceModel: SelfHostSourceModel,
): { label: string; note: string | null; isWarning: boolean } {
  const knownShort = licenseId ? LICENSE_SHORT_BY_ID.get(licenseId) : null;
  const label =
    knownShort ??
    (licenseLabel?.trim()
      ? compactRawLicenseLabel(licenseLabel.trim(), sourceModel)
      : sourceModel === "closed_source"
        ? "Proprietary"
        : "No license");

  if (sourceModel === "source_available") {
    return { label, note: "Source-available", isWarning: true };
  }
  if (sourceModel === "closed_source") {
    return { label, note: "Closed source", isWarning: false };
  }
  return { label, note: null, isWarning: false };
}

export function normalizeSafeHttpUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
