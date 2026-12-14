import { query } from "@/lib/db";
import { memo } from "@/lib/memo";
import { getPublishedSlugs } from "@/lib/pages/registry";
import { findDirectoryLicenseId } from "@/lib/software-licenses/data";
import { formatCategoryName, normalizeSafeHttpUrl } from "./search";
import type {
  SelfHostAppRecord,
  SelfHostCategory,
  SelfHostCategoryRef,
  SelfHostDockerSupport,
  SelfHostMaintenanceStatus,
  SelfHostSourceModel,
} from "./types";

type CatalogRow = {
  slug: string;
  name: string;
  summary: string | null;
  icon_url: string | null;
  source_code_url: string | null;
  source_code_host: string | null;
  stars: number | string | null;
  stars_gain_30d: number | string | null;
  repo_created_at: Date | string | null;
  maintenance_status: string | null;
  last_commit_at: Date | string | null;
  release_version: string | null;
  release_published_at: Date | string | null;
  ram_min_mb: number | string | null;
  ram_max_mb: number | string | null;
  storage_profile: string | null;
  storage_min_gb: number | string | null;
  storage_max_gb: number | string | null;
  requires_database: boolean | null;
  database_types: unknown;
  docker_support: string | null;
  compose_support: boolean | null;
  install_methods: unknown;
  license: string | null;
  license_spdx_id: string | null;
  source_model: string | null;
  surfaces: unknown;
  popularity_score: number | string | null;
  publisher_name: string | null;
  categories: unknown;
  latest_updated_at: Date | string | null;
};

export type SelfHostCatalogSnapshot = {
  apps: SelfHostAppRecord[];
  categories: SelfHostCategory[];
  updatedAt: string | null;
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

/**
 * Full published self-hostable catalog, cached per process and cleared automatically
 * whenever `/api/cache/revalidate` runs (`clearAllMemos`).
 */
export async function loadSelfHostAppCatalog(): Promise<SelfHostCatalogSnapshot> {
  const historyCheck = await query<{ available: boolean }>(
    `select to_regclass('public.github_project_star_history') is not null as available`,
  );
  const hasStarHistory = Boolean(historyCheck.rows[0]?.available);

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

  const result = await query<CatalogRow>(`
    ${starHistoryCte}
    select
      app.slug,
      app.name,
      app.summary,
      app.icon_url,
      app.source_code_url,
      app.source_code_host,
      coalesce(gp.stars, app.source_stars, app.github_stars) as stars,
      ${starGainSelect}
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
      coalesce(re.ram_estimate_min_mb, app.ram_min_mb, app.ram_mb)::float8 as ram_min_mb,
      coalesce(re.ram_estimate_max_mb, app.ram_recommended_mb)::float8 as ram_max_mb,
      app.storage_profile,
      coalesce(re.storage_estimate_min_gb, app.storage_min_gb)::float8 as storage_min_gb,
      re.storage_estimate_max_gb::float8 as storage_max_gb,
      app.requires_database,
      app.database_types,
      app.docker_support,
      app.compose_support,
      coalesce(
        array(
          select distinct install_method.value ->> 'method'
          from jsonb_array_elements(coalesce(io.options, '[]'::jsonb)) install_method(value)
          where install_method.value ->> 'method' is not null
          order by install_method.value ->> 'method'
        ),
        '{}'::text[]
      ) as install_methods,
      app.license,
      coalesce(
        nullif(nullif(nullif(trim(app.license_spdx_id), ''), 'NOASSERTION'), 'NONE'),
        nullif(nullif(nullif(trim(gp.license_spdx_id), ''), 'NOASSERTION'), 'NONE')
      ) as license_spdx_id,
      app.source_model::text as source_model,
      app.surfaces,
      app.popularity_score::float8 as popularity_score,
      app.publisher_name,
      coalesce(cat_set.categories, '[]'::jsonb) as categories,
      greatest(
        coalesce(app.updated_at, '1970-01-01'::timestamptz),
        coalesce(gp.row_updated_at, '1970-01-01'::timestamptz),
        coalesce(re.updated_at, '1970-01-01'::timestamptz),
        coalesce(io.updated_at, '1970-01-01'::timestamptz)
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
    where app.published = true
      and app.self_hosting_status = 'self_hostable'
    order by app.popularity_score desc nulls last, app.name asc, app.slug asc
  `);

  const categoryCounts = new Map<string, { name: string; count: number }>();
  let maxUpdatedMs = 0;

  const apps: SelfHostAppRecord[] = result.rows.map((row) => {
    const categories = toCategories(row.categories);
    for (const cat of categories) {
      const existing = categoryCounts.get(cat.slug);
      if (existing) existing.count += 1;
      else categoryCounts.set(cat.slug, { name: cat.name, count: 1 });
    }

    const updatedIso = toIso(row.latest_updated_at);
    if (updatedIso) {
      const ts = Date.parse(updatedIso);
      if (Number.isFinite(ts) && ts > maxUpdatedMs) maxUpdatedMs = ts;
    }

    const licenseId = findDirectoryLicenseId(row.license_spdx_id, row.license);

    return {
      slug: row.slug,
      name: row.name,
      summary: row.summary?.trim() ?? "",
      iconUrl: normalizeSafeHttpUrl(row.icon_url),
      categories,
      sourceCodeUrl: normalizeSafeHttpUrl(row.source_code_url),
      sourceCodeHost: row.source_code_host,
      stars: toNumber(row.stars),
      starsGain30d: toNumber(row.stars_gain_30d),
      repoCreatedAt: toIso(row.repo_created_at),
      maintenanceStatus: normalizeMaintenance(row.maintenance_status),
      lastCommitAt: toIso(row.last_commit_at),
      releaseVersion: row.release_version?.trim() || null,
      releasePublishedAt: toIso(row.release_published_at),
      ramMinMb: toNumber(row.ram_min_mb),
      ramMaxMb: toNumber(row.ram_max_mb),
      storageProfile: row.storage_profile,
      storageMinGb: toNumber(row.storage_min_gb),
      storageMaxGb: toNumber(row.storage_max_gb),
      requiresDatabase: row.requires_database,
      databaseTypes: toStringArray(row.database_types),
      dockerSupport: normalizeDocker(row.docker_support),
      composeSupport: row.compose_support,
      installMethods: toStringArray(row.install_methods),
      licenseId,
      licenseLabel: row.license_spdx_id?.trim() || row.license?.trim() || null,
      sourceModel: normalizeSourceModel(row.source_model),
      surfaces: toStringArray(row.surfaces),
      popularityScore: toNumber(row.popularity_score) ?? 0,
      publisherName: row.publisher_name?.trim() || null,
    };
  });

  const categories: SelfHostCategory[] = [...categoryCounts.entries()]
    .map(([slug, info]) => ({ slug, name: info.name, count: info.count }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const updatedAt = maxUpdatedMs > 0 ? new Date(maxUpdatedMs).toISOString() : null;
  return { apps, categories, updatedAt };
}

export const getSelfHostAppCatalog = memo(loadSelfHostAppCatalog);

/** Only categories that also have a published page in `stack127_pages`. */
export const getPublishedSelfHostCategories = memo(async (): Promise<SelfHostCategory[]> => {
  const catalog = await getSelfHostAppCatalog();
  const registrySlugs = catalog.categories.map((cat) => `self-host-apps/categories/${cat.slug}`);
  const published = await getPublishedSlugs(registrySlugs);
  return catalog.categories.filter((cat) => published.has(`self-host-apps/categories/${cat.slug}`));
});
