import { query } from "@/lib/db";
import { findDirectoryLicenseId } from "@/lib/software-licenses/data";
import {
  computeSeriesDelta30d,
  parseCatalogVersions,
  parseCommitActivity,
  parseFundingLinks,
  parseRecentReleases,
  type SelfHostCatalogVersion,
  type SelfHostCommitActivity,
  type SelfHostFundingLink,
  type SelfHostHistorySeries,
  type SelfHostMetricPoint,
  type SelfHostReleaseItem,
  type SelfHostSimilarApp,
  selectSimilarApps,
} from "./activity-helpers";
import { getPublishedSelfHostCategories, getSelfHostAppCatalog } from "./data";
import {
  computeRamCategoryBenchmark,
  hasCatalogGpuPermission,
  normalizeDockerArches,
  type RamCategoryBenchmark,
} from "./hosting-helpers";
import {
  cleanDockerImageRef,
  type InstallSupportLevel,
  normalizeInstallOptions,
  type SelfHostInstallOption,
} from "./install-options";
import { getCategoryRecommendedPickIndex, getRecommendedPickInfo } from "./picks";
import { computeRecommendedScore, formatCategoryName, normalizeSafeHttpUrl } from "./search";
import type {
  SelfHostCategoryRef,
  SelfHostDockerSupport,
  SelfHostMaintenanceStatus,
  SelfHostSourceModel,
} from "./types";

export type {
  InstallSupportLevel,
  RamCategoryBenchmark,
  SelfHostCatalogVersion,
  SelfHostCommitActivity,
  SelfHostFundingLink,
  SelfHostHistorySeries,
  SelfHostInstallOption,
  SelfHostMetricPoint,
  SelfHostReleaseItem,
  SelfHostSimilarApp,
};

export type SelfHostStarPoint = {
  recordedOn: string;
  stars: number;
};

export type SelfHostLanguageShare = {
  name: string;
  bytes: number;
  percent: number;
};

export type SelfHostAppDetail = {
  slug: string;
  name: string;
  summary: string;
  iconUrl: string | null;
  categories: SelfHostCategoryRef[];
  publishedCategorySlugs: string[];
  primaryCategoryRank: {
    categorySlug: string;
    categoryName: string;
    rank: number;
    total: number;
  } | null;
  isRecommended: boolean;
  websiteUrl: string | null;
  sourceCodeUrl: string | null;
  sourceCodeHost: string | null;
  docsUrl: string | null;
  installDocsUrl: string | null;
  releaseUrl: string | null;
  publisherName: string | null;
  publisherType: string | null;
  publisherUrl: string | null;
  stars: number | null;
  starsGain30d: number | null;
  forks: number | null;
  forksGain30d: number | null;
  openIssues: number | null;
  openIssuesDelta30d: number | null;
  closedIssues: number | null;
  closedIssuesGain30d: number | null;
  mergedPrs: number | null;
  mergedPrsGain30d: number | null;
  contributorsCount: number | null;
  repoSizeKb: number | null;
  repoCreatedAt: string | null;
  maintenanceStatus: SelfHostMaintenanceStatus;
  lastCommitAt: string | null;
  releaseVersion: string | null;
  releasePublishedAt: string | null;
  recentReleases: SelfHostReleaseItem[];
  commitActivity: SelfHostCommitActivity | null;
  fundingLinks: SelfHostFundingLink[];
  dockerPullCount: number | null;
  dockerPullGain30d: number | null;
  dockerStarCount: number | null;
  unraidDownloads: number | null;
  catalogVersions: SelfHostCatalogVersion[];
  ramMinMb: number | null;
  ramMaxMb: number | null;
  ramConfidence: string | null;
  ramBasis: string | null;
  ramSourceUrls: string[];
  ramCategoryBenchmark: RamCategoryBenchmark | null;
  storageProfile: string | null;
  storageMinGb: number | null;
  storageMaxGb: number | null;
  storageConfidence: string | null;
  storageBasis: string | null;
  storageSourceUrls: string[];
  requiresDatabase: boolean | null;
  databaseTypes: string[];
  persistentStorage: boolean | null;
  defaultPort: string | null;
  gpuSupport: string | null;
  authMethods: string[];
  dockerSupport: SelfHostDockerSupport;
  composeSupport: boolean | null;
  dockerImage: string | null;
  dockerRegistry: string | null;
  dockerArches: string[];
  dockerImageSizeMb: number | null;
  composeUrl: string | null;
  installOptions: SelfHostInstallOption[];
  licenseId: string | null;
  licenseLabel: string | null;
  sourceModel: SelfHostSourceModel;
  pricingModel: string | null;
  surfaces: string[];
  languages: SelfHostLanguageShare[];
  topics: string[];
  starHistory: SelfHostStarPoint[];
  historySeries: SelfHostHistorySeries;
  similarApps: SelfHostSimilarApp[];
  updatedAt: string | null;
  referenceDate: string;
};

type DetailRow = {
  app_id: string;
  slug: string;
  name: string;
  summary: string | null;
  icon_url: string | null;
  website_url: string | null;
  source_code_url: string | null;
  source_code_host: string | null;
  docs_url: string | null;
  install_docs_url: string | null;
  docker_url: string | null;
  compose_url: string | null;
  docker_image: string | null;
  release_url: string | null;
  publisher_name: string | null;
  publisher_type: string | null;
  publisher_url: string | null;
  stars: number | string | null;
  stars_gain_30d: number | string | null;
  forks: number | string | null;
  open_issues: number | string | null;
  closed_issues_count: number | string | null;
  merged_prs_count: number | string | null;
  contributors_count: number | string | null;
  repo_size_kb: number | string | null;
  repo_created_at: Date | string | null;
  maintenance_status: string | null;
  last_commit_at: Date | string | null;
  release_version: string | null;
  release_published_at: Date | string | null;
  recent_releases: unknown;
  source_recent_releases: unknown;
  commit_activity: unknown;
  source_commit_activity: unknown;
  funding_links: unknown;
  docker_pull_count: number | string | null;
  docker_pull_gain_30d: number | string | null;
  docker_star_count: number | string | null;
  unraid_downloads: number | string | null;
  catalog_versions: unknown;
  ram_min_mb: number | string | null;
  ram_max_mb: number | string | null;
  ram_confidence: string | null;
  ram_basis: string | null;
  ram_source_urls: unknown;
  storage_profile: string | null;
  storage_min_gb: number | string | null;
  storage_max_gb: number | string | null;
  storage_confidence: string | null;
  storage_basis: string | null;
  storage_source_urls: unknown;
  requires_database: boolean | null;
  database_types: unknown;
  persistent_storage: boolean | null;
  default_port: string | null;
  gpu_support: string | null;
  auth_methods: unknown;
  docker_support: string | null;
  compose_support: boolean | null;
  docker_registry: string | null;
  docker_arches: unknown;
  docker_image_size_mb: number | string | null;
  install_options: unknown;
  io_docker_images: unknown;
  io_catalog_sources: unknown;
  license: string | null;
  license_spdx_id: string | null;
  source_model: string | null;
  pricing_model: string | null;
  surfaces: unknown;
  languages: unknown;
  topics: unknown;
  categories: unknown;
  github_project_id: string | null;
  latest_updated_at: Date | string | null;
};

function toIso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function toNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

function toUrlArray(value: unknown): string[] {
  return toStringArray(value)
    .map((item) => normalizeSafeHttpUrl(item))
    .filter((item): item is string => Boolean(item));
}

function toCategories(value: unknown): SelfHostCategoryRef[] {
  if (!Array.isArray(value)) return [];
  const out: SelfHostCategoryRef[] = [];
  for (const item of value) {
    if (
      item &&
      typeof item === "object" &&
      "slug" in item &&
      "name" in item &&
      typeof item.slug === "string" &&
      typeof item.name === "string"
    ) {
      out.push({ slug: item.slug, name: formatCategoryName(item.name) });
    }
  }
  return out;
}

function normalizeSourceModel(value: string | null): SelfHostSourceModel {
  if (value === "open_source" || value === "source_available" || value === "closed_source") {
    return value;
  }
  return "unknown";
}

function normalizeMaintenance(value: string | null): SelfHostMaintenanceStatus {
  if (value === "active" || value === "slow" || value === "stale" || value === "archived") {
    return value;
  }
  return "unknown";
}

function normalizeDocker(value: string | null): SelfHostDockerSupport {
  if (value === "official" || value === "community" || value === "none") {
    return value;
  }
  return "unknown";
}

function parseLanguages(raw: unknown): SelfHostLanguageShare[] {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [];
  const entries = Object.entries(raw as Record<string, unknown>)
    .map(([name, val]) => ({ name, bytes: Number(val) }))
    .filter(
      (entry) => entry.name.trim().length > 0 && Number.isFinite(entry.bytes) && entry.bytes > 0,
    )
    .sort((a, b) => b.bytes - a.bytes);
  const total = entries.reduce((sum, entry) => sum + entry.bytes, 0);
  if (total <= 0) return [];
  return entries.map((entry) => ({
    name: entry.name,
    bytes: entry.bytes,
    percent: Math.round((entry.bytes / total) * 1000) / 10,
  }));
}

export async function getSelfHostAppDetail(slug: string): Promise<SelfHostAppDetail | null> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanSlug || !/^[a-z0-9][a-z0-9._-]*$/.test(cleanSlug)) return null;

  const historySchemaRes = await query<{
    has_star_history: boolean;
    has_star_history_extra: boolean;
    has_star_history_issues_prs: boolean;
    has_daily_metrics: boolean;
  }>(
    `
    select
      to_regclass('public.github_project_star_history') is not null as has_star_history,
      (
        select count(*) = 2
        from pg_attribute
        where attrelid = to_regclass('public.github_project_star_history')
          and attname in ('forks', 'open_issues')
          and not attisdropped
      ) as has_star_history_extra,
      (
        select count(*) = 2
        from pg_attribute
        where attrelid = to_regclass('public.github_project_star_history')
          and attname in ('closed_issues', 'merged_prs')
          and not attisdropped
      ) as has_star_history_issues_prs,
      to_regclass('public.self_host_app_daily_metrics') is not null as has_daily_metrics
    `,
  );
  const schemaRow = historySchemaRes.rows[0];
  const hasStarHistory = Boolean(schemaRow?.has_star_history);
  const hasStarHistoryExtra = Boolean(schemaRow?.has_star_history_extra);
  const hasStarHistoryIssuesPrs = Boolean(schemaRow?.has_star_history_issues_prs);
  const hasDailyMetrics = Boolean(schemaRow?.has_daily_metrics);

  const starHistoryCte = hasStarHistory
    ? `
      with star_baseline as (
        select distinct on (h.github_project_id)
          h.github_project_id,
          h.stars as baseline_stars,
          h.recorded_on as baseline_on,
          (gp.checked_at at time zone 'UTC')::date as checked_on
        from public.github_project_star_history h
        join public.github_projects gp on gp.id = h.github_project_id
        where h.recorded_on >= (now() at time zone 'UTC')::date - 80
          and gp.checked_at >= now() - interval '45 days'
          and gp.stars is not null
          and h.recorded_on between ((gp.checked_at at time zone 'UTC')::date - 35)
                                and ((gp.checked_at at time zone 'UTC')::date - 7)
        order by h.github_project_id, h.recorded_on asc
      )
    `
    : "";

  const starGainSelect = hasStarHistory
    ? `
      case
        when gp.stars is not null and sb.baseline_stars is not null and (sb.checked_on - sb.baseline_on) >= 7
        then round(((gp.stars - sb.baseline_stars)::numeric * 30.0) / (sb.checked_on - sb.baseline_on))::int
        else null
      end as stars_gain_30d,
    `
    : `null::int as stars_gain_30d,`;

  const starHistoryJoin = hasStarHistory
    ? `left join star_baseline sb on sb.github_project_id = app.github_project_id`
    : "";

  const [detailRes, catalog, publishedCats] = await Promise.all([
    query<DetailRow>(
      `
      ${starHistoryCte}
      select
        app.id::text as app_id,
        app.slug,
        app.name,
        app.summary,
        app.icon_url,
        app.website_url,
        app.source_code_url,
        app.source_code_host,
        app.docs_url,
        app.install_docs_url,
        app.docker_url,
        app.compose_url,
        app.docker_image,
        app.release_url,
        app.publisher_name,
        app.publisher_type,
        app.publisher_url,
        coalesce(gp.stars, app.source_stars, app.github_stars) as stars,
        ${starGainSelect}
        coalesce(gp.forks, app.source_forks, app.github_forks) as forks,
        coalesce(gp.open_issues, app.source_open_issues, app.github_open_issues) as open_issues,
        gp.closed_issues_count,
        gp.merged_prs_count,
        gp.contributors_count,
        coalesce(gp.repo_size_kb, app.source_repo_size_kb, app.github_repo_size_kb) as repo_size_kb,
        coalesce(gp.created_at, app.source_created_at, app.github_created_at) as repo_created_at,
        case
          when coalesce(gp.archived, app.source_archived, app.github_archived, false) then 'archived'
          else app.maintenance_status
        end as maintenance_status,
        coalesce(gp.last_commit_at, app.source_last_commit_at, app.github_last_commit_at) as last_commit_at,
        case
          when nullif(trim(gp.latest_release), '') is not null
            and (app.release_published_at is null or gp.latest_release_at >= app.release_published_at)
          then trim(gp.latest_release)
          when nullif(trim(app.release_version), '') is not null then trim(app.release_version)
          when nullif(trim(app.source_latest_release), '') is not null then trim(app.source_latest_release)
          else nullif(trim(app.github_latest_release), '')
        end as release_version,
        case
          when nullif(trim(gp.latest_release), '') is not null
            and (app.release_published_at is null or gp.latest_release_at >= app.release_published_at)
          then gp.latest_release_at
          when nullif(trim(app.release_version), '') is not null then app.release_published_at
          when nullif(trim(app.source_latest_release), '') is not null then app.source_latest_release_at
          else app.github_latest_release_at
        end as release_published_at,
        gp.recent_releases,
        app.source_recent_releases,
        gp.commit_activity,
        app.source_commit_activity,
        gp.funding_links,
        app.docker_pull_count,
        app.docker_pull_gain_30d,
        app.docker_star_count,
        app.unraid_downloads,
        app.catalog_versions,
        coalesce(re.ram_estimate_min_mb, app.ram_min_mb, app.ram_mb)::float8 as ram_min_mb,
        coalesce(re.ram_estimate_max_mb, app.ram_recommended_mb)::float8 as ram_max_mb,
        re.ram_estimate_confidence as ram_confidence,
        re.ram_estimate_basis as ram_basis,
        re.ram_source_urls,
        app.storage_profile,
        coalesce(re.storage_estimate_min_gb, app.storage_min_gb)::float8 as storage_min_gb,
        re.storage_estimate_max_gb::float8 as storage_max_gb,
        re.storage_estimate_confidence as storage_confidence,
        re.storage_estimate_basis as storage_basis,
        re.storage_source_urls,
        app.requires_database,
        app.database_types,
        app.persistent_storage,
        app.default_port,
        app.gpu_support,
        app.auth_methods,
        app.docker_support,
        app.compose_support,
        app.docker_registry,
        app.docker_arches,
        app.docker_image_size_mb,
        io.options as install_options,
        io.docker_images as io_docker_images,
        io.catalog_sources as io_catalog_sources,
        app.license,
        coalesce(
          nullif(nullif(nullif(trim(app.license_spdx_id), ''), 'NOASSERTION'), 'NONE'),
          nullif(nullif(nullif(trim(gp.license_spdx_id), ''), 'NOASSERTION'), 'NONE')
        ) as license_spdx_id,
        app.source_model::text as source_model,
        app.pricing_model,
        app.surfaces,
        coalesce(gp.languages, app.source_languages, app.github_languages) as languages,
        coalesce(gp.topics, app.source_topics, app.github_topics) as topics,
        coalesce(cat_set.categories, '[]'::jsonb) as categories,
        app.github_project_id::text as github_project_id,
        nullif(
          greatest(
            coalesce(app.updated_at, '1970-01-01'::timestamptz),
            coalesce(app.data_checked_at, '1970-01-01'::timestamptz),
            coalesce(app.docker_checked_at, '1970-01-01'::timestamptz),
            coalesce(app.source_checked_at, '1970-01-01'::timestamptz),
            coalesce(gp.checked_at, '1970-01-01'::timestamptz),
            coalesce(gp.row_updated_at, '1970-01-01'::timestamptz),
            coalesce(re.updated_at, '1970-01-01'::timestamptz),
            coalesce(io.updated_at, '1970-01-01'::timestamptz)
          ),
          '1970-01-01'::timestamptz
        ) as latest_updated_at
      from public.self_host_apps app
      left join public.github_projects gp on gp.id = app.github_project_id
      ${starHistoryJoin}
      left join public.self_host_app_resource_estimates re on re.app_id = app.id
      left join public.self_host_app_install_options io on io.app_id = app.id
      left join lateral (
        select coalesce(
          jsonb_agg(
            jsonb_build_object('slug', c.slug, 'name', c.name)
            order by c.sort_order, c.name
          ),
          '[]'::jsonb
        ) as categories
        from public.self_host_app_category_links link
        join public.self_host_app_categories c on c.id = link.category_id
        where link.app_id = app.id
      ) cat_set on true
      where app.slug = $1
        and app.published = true
        and app.self_hosting_status = 'self_hostable'
      limit 1
      `,
      [cleanSlug],
    ),
    getSelfHostAppCatalog(),
    getPublishedSelfHostCategories(),
  ]);

  const row = detailRes.rows[0];
  if (!row) return null;

  const toPoints = <T extends { recorded_on: string }>(
    rows: readonly T[],
    pick: (item: T) => number | string | null | undefined,
  ): SelfHostMetricPoint[] => {
    const out: SelfHostMetricPoint[] = [];
    for (const item of rows) {
      const val = toNumber(pick(item));
      if (val !== null && val >= 0) {
        out.push({ recordedOn: item.recorded_on, value: val });
      }
    }
    return out;
  };

  type GithubHistoryRow = {
    recorded_on: string;
    stars: number | string | null;
    forks: number | string | null;
    open_issues: number | string | null;
    closed_issues: number | string | null;
    merged_prs: number | string | null;
  };
  type DailyMetricRow = {
    recorded_on: string;
    docker_pulls: number | string | null;
    source_stars: number | string | null;
    source_forks: number | string | null;
    source_open_issues: number | string | null;
  };

  const [githubHistoryRows, dailyMetricRows] = await Promise.all([
    hasStarHistory && row.github_project_id
      ? query<GithubHistoryRow>(
          `
          select
            recorded_on::text as recorded_on,
            stars,
            ${hasStarHistoryExtra ? "forks, open_issues" : "null::int as forks, null::int as open_issues"},
            ${hasStarHistoryIssuesPrs ? "closed_issues, merged_prs" : "null::int as closed_issues, null::int as merged_prs"}
          from public.github_project_star_history
          where github_project_id = $1::uuid
          order by recorded_on desc
          limit 180
          `,
          [row.github_project_id],
        ).then((res) => res.rows.reverse())
      : Promise.resolve<GithubHistoryRow[]>([]),
    hasDailyMetrics && row.app_id
      ? query<DailyMetricRow>(
          `
          select
            recorded_on::text as recorded_on,
            docker_pulls,
            source_stars,
            source_forks,
            source_open_issues
          from public.self_host_app_daily_metrics
          where app_id = $1::uuid
          order by recorded_on desc
          limit 180
          `,
          [row.app_id],
        ).then((res) => res.rows.reverse())
      : Promise.resolve<DailyMetricRow[]>([]),
  ]);

  const ghStars = toPoints(githubHistoryRows, (r) => r.stars);
  const ghForks = toPoints(githubHistoryRows, (r) => r.forks);
  const ghOpenIssues = toPoints(githubHistoryRows, (r) => r.open_issues);
  const ghClosedIssues = toPoints(githubHistoryRows, (r) => r.closed_issues);
  const ghMergedPrs = toPoints(githubHistoryRows, (r) => r.merged_prs);

  const dmSourceStars = toPoints(dailyMetricRows, (r) => r.source_stars);
  const dmSourceForks = toPoints(dailyMetricRows, (r) => r.source_forks);
  const dmSourceOpenIssues = toPoints(dailyMetricRows, (r) => r.source_open_issues);
  const dmDockerPulls = toPoints(dailyMetricRows, (r) => r.docker_pulls);

  const pickPreferredSeries = (
    primary: SelfHostMetricPoint[],
    fallback: SelfHostMetricPoint[],
  ): SelfHostMetricPoint[] =>
    primary.length >= 7 || primary.length >= fallback.length ? primary : fallback;

  const historySeries: SelfHostHistorySeries = {
    stars: pickPreferredSeries(ghStars, dmSourceStars),
    forks: pickPreferredSeries(ghForks, dmSourceForks),
    openIssues: pickPreferredSeries(ghOpenIssues, dmSourceOpenIssues),
    closedIssues: ghClosedIssues,
    mergedPrs: ghMergedPrs,
    dockerPulls: dmDockerPulls,
  };

  const starHistory: SelfHostStarPoint[] = historySeries.stars.map((point) => ({
    recordedOn: point.recordedOn,
    stars: point.value,
  }));

  const starsGain30d = toNumber(row.stars_gain_30d) ?? computeSeriesDelta30d(historySeries.stars);
  const forksGain30d = computeSeriesDelta30d(historySeries.forks);
  const openIssuesDelta30d = computeSeriesDelta30d(historySeries.openIssues);
  const closedIssuesGain30d = computeSeriesDelta30d(historySeries.closedIssues);
  const mergedPrsGain30d = computeSeriesDelta30d(historySeries.mergedPrs);
  const dockerPullGain30d =
    toNumber(row.docker_pull_gain_30d) ?? computeSeriesDelta30d(historySeries.dockerPulls);

  const categories = toCategories(row.categories);
  const publishedCategorySlugs = publishedCats.map((cat) => cat.slug);
  const maintenanceStatus = normalizeMaintenance(row.maintenance_status);
  const dockerSupport = normalizeDocker(row.docker_support);
  const referenceDate = catalog.updatedAt ?? new Date().toISOString();

  // Compute rank and RAM benchmark inside the primary category from the memoized catalog.
  const primaryCategory = categories[0] ?? null;
  let primaryCategoryRank: SelfHostAppDetail["primaryCategoryRank"] = null;
  let ramCategoryBenchmark: RamCategoryBenchmark | null = null;
  const ramMinMb = toNumber(row.ram_min_mb);
  const ramMaxMb = toNumber(row.ram_max_mb);

  if (primaryCategory) {
    const peers = catalog.apps.filter((app) =>
      app.categories.some((cat) => cat.slug === primaryCategory.slug),
    );
    const scored = peers
      .map((app) => ({
        slug: app.slug,
        score: computeRecommendedScore(app, referenceDate, primaryCategory.slug),
        stars: app.stars ?? -1,
      }))
      .sort((a, b) => b.score - a.score || b.stars - a.stars || a.slug.localeCompare(b.slug));
    const idx = scored.findIndex((item) => item.slug === row.slug);
    if (idx >= 0) {
      primaryCategoryRank = {
        categorySlug: primaryCategory.slug,
        categoryName: primaryCategory.name,
        rank: idx + 1,
        total: scored.length,
      };
    }
    ramCategoryBenchmark = computeRamCategoryBenchmark(
      { ramMinMb, ramMaxMb },
      peers,
      primaryCategory.name,
    );
  }

  const similarApps = selectSimilarApps(
    { slug: row.slug, categorySlugs: categories.map((cat) => cat.slug) },
    catalog.apps,
    referenceDate,
    6,
  );

  const rawGpuSupport = row.gpu_support?.trim().toLowerCase() || null;
  const gpuSupport =
    rawGpuSupport && rawGpuSupport !== "unknown"
      ? rawGpuSupport
      : hasCatalogGpuPermission(row.io_catalog_sources)
        ? "optional"
        : null;
  const defaultPort = row.default_port?.trim() || null;
  const authMethods = toStringArray(row.auth_methods);
  const dockerRegistry = row.docker_registry?.trim().toLowerCase() || null;
  const dockerArches = normalizeDockerArches(toStringArray(row.docker_arches));
  const dockerImageSizeMb = toNumber(row.docker_image_size_mb);
  const gpReleases = parseRecentReleases(row.recent_releases);
  const recentReleases =
    gpReleases.length > 0 ? gpReleases : parseRecentReleases(row.source_recent_releases);
  const commitActivity =
    parseCommitActivity(row.commit_activity) ?? parseCommitActivity(row.source_commit_activity);
  const fundingLinks = parseFundingLinks(row.funding_links);
  const catalogVersions = parseCatalogVersions(row.catalog_versions);

  const isRecommended =
    maintenanceStatus !== "archived" &&
    (Boolean(getRecommendedPickInfo(row.slug)) ||
      categories.some((cat) => getCategoryRecommendedPickIndex(cat.slug, row.slug) !== null));

  const fallbackDockerImage = cleanDockerImageRef(
    row.docker_image ?? toStringArray(row.io_docker_images)[0] ?? null,
  );
  const composeUrl = normalizeSafeHttpUrl(row.compose_url);
  const dockerUrl = normalizeSafeHttpUrl(row.docker_url);
  const installDocsUrl = normalizeSafeHttpUrl(row.install_docs_url);

  const installOptions = normalizeInstallOptions(row.install_options, {
    composeUrl,
    dockerUrl,
    installDocsUrl,
    dockerImage: fallbackDockerImage,
    dockerSupport,
  });

  const dockerImage =
    fallbackDockerImage ??
    installOptions.find((option) => option.method === "docker" && option.image)?.image ??
    installOptions.find((option) => option.image)?.image ??
    null;

  return {
    slug: row.slug,
    name: row.name,
    summary: row.summary?.trim() ?? "",
    iconUrl: normalizeSafeHttpUrl(row.icon_url),
    categories,
    publishedCategorySlugs,
    primaryCategoryRank,
    isRecommended,
    websiteUrl: normalizeSafeHttpUrl(row.website_url),
    sourceCodeUrl: normalizeSafeHttpUrl(row.source_code_url),
    sourceCodeHost: row.source_code_host,
    docsUrl: normalizeSafeHttpUrl(row.docs_url),
    installDocsUrl,
    releaseUrl: normalizeSafeHttpUrl(row.release_url),
    publisherName: row.publisher_name?.trim() || null,
    publisherType: row.publisher_type?.trim() || null,
    publisherUrl: normalizeSafeHttpUrl(row.publisher_url),
    stars: toNumber(row.stars),
    starsGain30d,
    forks: toNumber(row.forks),
    forksGain30d,
    openIssues: toNumber(row.open_issues),
    openIssuesDelta30d,
    closedIssues: toNumber(row.closed_issues_count),
    closedIssuesGain30d,
    mergedPrs: toNumber(row.merged_prs_count),
    mergedPrsGain30d,
    contributorsCount: toNumber(row.contributors_count),
    repoSizeKb: toNumber(row.repo_size_kb),
    repoCreatedAt: toIso(row.repo_created_at),
    maintenanceStatus,
    lastCommitAt: toIso(row.last_commit_at),
    releaseVersion: row.release_version?.trim() || null,
    releasePublishedAt: toIso(row.release_published_at),
    recentReleases,
    commitActivity,
    fundingLinks,
    dockerPullCount: toNumber(row.docker_pull_count),
    dockerPullGain30d,
    dockerStarCount: toNumber(row.docker_star_count),
    unraidDownloads: toNumber(row.unraid_downloads),
    catalogVersions,
    ramMinMb,
    ramMaxMb,
    ramConfidence: row.ram_confidence?.trim() || null,
    ramBasis: row.ram_basis?.trim() || null,
    ramSourceUrls: toUrlArray(row.ram_source_urls),
    ramCategoryBenchmark,
    storageProfile: row.storage_profile,
    storageMinGb: toNumber(row.storage_min_gb),
    storageMaxGb: toNumber(row.storage_max_gb),
    storageConfidence: row.storage_confidence?.trim() || null,
    storageBasis: row.storage_basis?.trim() || null,
    storageSourceUrls: toUrlArray(row.storage_source_urls),
    requiresDatabase: row.requires_database,
    databaseTypes: toStringArray(row.database_types),
    persistentStorage: row.persistent_storage,
    defaultPort,
    gpuSupport,
    authMethods,
    dockerSupport,
    composeSupport: row.compose_support,
    dockerImage,
    dockerRegistry,
    dockerArches,
    dockerImageSizeMb,
    composeUrl,
    installOptions,
    licenseId: findDirectoryLicenseId(row.license_spdx_id, row.license),
    licenseLabel: row.license_spdx_id?.trim() || row.license?.trim() || null,
    sourceModel: normalizeSourceModel(row.source_model),
    pricingModel: row.pricing_model?.trim() || null,
    surfaces: toStringArray(row.surfaces),
    languages: parseLanguages(row.languages),
    topics: toStringArray(row.topics),
    starHistory,
    historySeries,
    similarApps,
    updatedAt: toIso(row.latest_updated_at),
    referenceDate,
  };
}
