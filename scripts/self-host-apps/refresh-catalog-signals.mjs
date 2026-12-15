#!/usr/bin/env node

import { mkdir, rename, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { parse as parseYaml } from "yaml";
import { parseArgs } from "./lib/args.mjs";
import { withClient } from "./lib/db.mjs";
import { databaseOptions } from "./lib/environment.mjs";
import { jobSummary } from "./lib/job-summary.mjs";
import { readBoundedJson, readBoundedText } from "./lib/bounded-http.mjs";

const LOCK_KEY_A = 1272026;
const LOCK_KEY_B = 4003;
const MAX_FEED_BYTES = 64 * 1024 * 1024;
const MAX_CATALOG_JSON_BYTES = 16 * 1024 * 1024;
const MAX_MANIFEST_BYTES = 256 * 1024;
const MANIFEST_CONCURRENCY = 10;

const UNRAID_FEED_URLS = [
  "https://ca.unraid.net/assets/feed/applicationFeed-small.json",
  "https://ca.unraid.net/cdn/feed/applicationFeed-small.json",
  "https://s3.amazonaws.com/dnld.lime-technology.com/appfeed/master/applicationFeed.json",
];
const TRUENAS_CATALOG_URL = "https://raw.githubusercontent.com/truenas/apps/master/catalog.json";
const YUNOHOST_CATALOG_URL = "https://apps.yunohost.org/default/v3/apps.json";

async function atomicWriteJson(filePath, value) {
  await mkdir(dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.tmp`;
  await writeFile(tmp, `${JSON.stringify(value, null, 2)}\n`, { mode: 0o600 });
  await rename(tmp, filePath);
}

export async function assertCatalogSignalsSchema(client) {
  const result = await client.query(`
    select
      count(*) filter (
        where attrelid = 'public.self_host_apps'::regclass
          and attname in ('unraid_downloads', 'catalog_versions')
      ) = 2 as app_columns,
      to_regclass('public.self_host_app_daily_metrics') is not null as daily_metrics
    from pg_attribute
    where attrelid = 'public.self_host_apps'::regclass and not attisdropped
  `);
  const row = result.rows[0] ?? {};
  if (!row.app_columns || !row.daily_metrics) {
    throw new Error("Catalog signals columns are missing (apply migration 20261214180000_self_host_telemetry_data_layer.sql first).");
  }
}

export function cleanVersion(raw) {
  if (!raw || typeof raw !== "string") return null;
  let value = raw.trim();
  if (!value) return null;
  value = value.replace(/~ynh\d+$/i, "").replace(/^[vV](?=\d)/, "");
  return value || null;
}

function parseSemverParts(raw) {
  const cleaned = cleanVersion(raw);
  if (!cleaned) return null;
  const match = cleaned.match(/^(\d+)(?:\.(\d+))?(?:\.(\d+))?/);
  if (!match) return null;
  return [Number(match[1]), Number(match[2] ?? 0), Number(match[3] ?? 0)];
}

// Returns true if packaged version is strictly older than upstream, false if current/newer, null if incomparable.
export function isBehindUpstream(packagedVersion, upstreamVersion) {
  const pkg = parseSemverParts(packagedVersion);
  const up = parseSemverParts(upstreamVersion);
  if (!pkg || !up) return null;
  for (let i = 0; i < 3; i += 1) {
    if (pkg[i] < up[i]) return true;
    if (pkg[i] > up[i]) return false;
  }
  return false;
}

function cleanRepoKey(image) {
  if (!image || typeof image !== "string") return null;
  const cleaned = image
    .trim()
    .toLowerCase()
    .replace(/@sha256:.+$/, "")
    .replace(/:[^/:]+$/, "")
    .replace(/^(?:docker\.io|index\.docker\.io|registry-1\.docker\.io)\//, "")
    .replace(/^library\//, "");
  return cleaned || null;
}

export function parseYunoHostCatalog(catalogJson) {
  const map = new Map();
  const apps = catalogJson?.apps;
  if (!apps || typeof apps !== "object") return map;
  for (const [id, entry] of Object.entries(apps)) {
    const version = cleanVersion(entry?.manifest?.version ?? entry?.version);
    if (!version) continue;
    const updatedEpoch = Number(entry?.lastUpdate);
    const updatedAt = Number.isFinite(updatedEpoch) && updatedEpoch > 0
      ? new Date(updatedEpoch * 1000).toISOString().slice(0, 10)
      : null;
    map.set(id.toLowerCase(), { version, updated_at: updatedAt });
  }
  return map;
}

async function fetchUnraidFeed(fetchImpl) {
  let lastError = null;
  for (const url of UNRAID_FEED_URLS) {
    try {
      const response = await fetchImpl(url, {
        headers: { "User-Agent": "stack127-catalog-signals/1.0", Accept: "application/json" },
        signal: AbortSignal.timeout(45_000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status} from ${url}`);
      const json = await readBoundedJson(response, MAX_FEED_BYTES);
      if (Array.isArray(json?.applist)) return json.applist;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError ?? new Error("Unable to fetch Unraid application feed");
}

async function fetchTrueNasCatalog(fetchImpl) {
  const response = await fetchImpl(TRUENAS_CATALOG_URL, {
    headers: { "User-Agent": "stack127-catalog-signals/1.0", Accept: "application/json" },
    signal: AbortSignal.timeout(45_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} from TrueNAS catalog`);
  return readBoundedJson(response, MAX_CATALOG_JSON_BYTES);
}

async function fetchYunoHostVersions(fetchImpl) {
  const response = await fetchImpl(YUNOHOST_CATALOG_URL, {
    headers: { "User-Agent": "stack127-catalog-signals/1.0", Accept: "application/json" },
    signal: AbortSignal.timeout(45_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} from YunoHost apps.json`);
  return parseYunoHostCatalog(await readBoundedJson(response, MAX_CATALOG_JSON_BYTES));
}

const SIDECAR_REPOS = new Set([
  "postgres",
  "postgresql",
  "postgis/postgis",
  "mysql",
  "mariadb",
  "redis",
  "valkey/valkey",
  "mongo",
  "memcached",
  "nginx",
  "caddy",
  "traefik",
  "minio/minio",
  "rabbitmq",
  "nats",
  "elasticsearch",
  "opensearchproject/opensearch",
  "clickhouse/clickhouse-server",
  "meilisearch/meilisearch",
]);

function versionFromImageRef(image) {
  if (!image || typeof image !== "string") return null;
  const match = image.trim().match(/:([vV]?\d+\.\d+(?:\.\d+)*)(?:[-+][^\s"'#@]+)?(?:@sha256:[a-f0-9]+)?$/);
  return match ? cleanVersion(match[1]) : null;
}

export function parseUmbrelManifestVersion(yamlText) {
  if (!yamlText || typeof yamlText !== "string") return null;
  const match = yamlText.match(/^\s*version:\s*["']?([^"'\r\n#]+)["']?/m);
  return match ? cleanVersion(match[1]) : null;
}

export function parseCasaOsComposeVersion(composeText, { expectedRepos = [] } = {}) {
  if (!composeText || typeof composeText !== "string") return null;
  let doc;
  try {
    doc = parseYaml(composeText);
  } catch {
    return null;
  }
  const services = doc?.services && typeof doc.services === "object" && !Array.isArray(doc.services)
    ? doc.services
    : null;
  if (!services) return null;

  const expectedSet = new Set(expectedRepos.map(cleanRepoKey).filter(Boolean));

  // 1. Prefer the explicit CasaOS main service (`x-casaos.main`).
  const mainName = typeof doc?.["x-casaos"]?.main === "string" ? doc["x-casaos"].main.trim() : "";
  if (mainName && services[mainName] && typeof services[mainName] === "object") {
    const mainVer = versionFromImageRef(services[mainName].image);
    if (mainVer) return mainVer;
    // Main service uses a non-numeric tag like :latest; only accept another service if it matches expectedRepos.
    for (const svc of Object.values(services)) {
      if (!svc || typeof svc !== "object") continue;
      const repo = cleanRepoKey(svc.image);
      if (repo && expectedSet.has(repo)) {
        const ver = versionFromImageRef(svc.image);
        if (ver) return ver;
      }
    }
    return null;
  }

  // 2. Match a service whose repository equals the verified app Docker image.
  if (expectedSet.size > 0) {
    for (const svc of Object.values(services)) {
      if (!svc || typeof svc !== "object") continue;
      const repo = cleanRepoKey(svc.image);
      if (repo && expectedSet.has(repo)) {
        const ver = versionFromImageRef(svc.image);
        if (ver) return ver;
      }
    }
  }

  // 3. Fall back only for single-service Compose files that are not common infra sidecars.
  const entries = Object.values(services).filter((svc) => svc && typeof svc === "object" && typeof svc.image === "string");
  if (entries.length === 1) {
    const repo = cleanRepoKey(entries[0].image);
    if (repo && !SIDECAR_REPOS.has(repo)) {
      return versionFromImageRef(entries[0].image);
    }
  }
  return null;
}

function umbrelManifestUrl(app) {
  const sources = Array.isArray(app.catalog_sources) ? app.catalog_sources : [];
  for (const s of sources) {
    if (s?.source === "umbrel_apps" && s.payload?.app_id) {
      const id = String(s.payload.app_id).trim();
      if (/^[a-z0-9][a-z0-9._-]*$/i.test(id)) {
        return `https://raw.githubusercontent.com/getumbrel/umbrel-apps/master/${encodeURIComponent(id)}/umbrel-app.yml`;
      }
    }
  }
  if (Array.isArray(app.umbrel_urls)) {
    for (const url of app.umbrel_urls) {
      const m = String(url).match(/github\.com\/getumbrel\/umbrel-apps\/tree\/([^/]+)\/([^/?#]+)/i);
      if (m) {
        return `https://raw.githubusercontent.com/getumbrel/umbrel-apps/${encodeURIComponent(m[1])}/${encodeURIComponent(m[2])}/umbrel-app.yml`;
      }
    }
  }
  return null;
}

function casaOsComposeUrl(app) {
  const sources = Array.isArray(app.catalog_sources) ? app.catalog_sources : [];
  for (const s of sources) {
    if (s?.source === "casaos_apps" && typeof s.payload?.compose_url === "string" && /^https:\/\/raw\.githubusercontent\.com\/IceWhaleTech\/CasaOS-AppStore\//i.test(s.payload.compose_url)) {
      return s.payload.compose_url.trim();
    }
  }
  if (Array.isArray(app.casaos_urls)) {
    for (const url of app.casaos_urls) {
      const m = String(url).match(/github\.com\/IceWhaleTech\/CasaOS-AppStore\/tree\/([^/]+)\/Apps\/([^/?#]+)/i);
      if (m) {
        return `https://raw.githubusercontent.com/IceWhaleTech/CasaOS-AppStore/${encodeURIComponent(m[1])}/Apps/${encodeURIComponent(m[2])}/docker-compose.yml`;
      }
    }
  }
  return null;
}

async function fetchManifestText(url, fetchImpl) {
  try {
    const response = await fetchImpl(url, {
      headers: { "User-Agent": "stack127-catalog-signals/1.0" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return null;
    return await readBoundedText(response, MAX_MANIFEST_BYTES);
  } catch {
    return null;
  }
}

async function fetchCatalogManifestVersions(apps, fetchImpl) {
  const umbrelTargets = new Map();
  const casaosTargets = new Map();
  for (const app of apps) {
    const uUrl = umbrelManifestUrl(app);
    if (uUrl) umbrelTargets.set(app.id, uUrl);
    const cUrl = casaOsComposeUrl(app);
    if (cUrl) {
      const sources = Array.isArray(app.catalog_sources) ? app.catalog_sources : [];
      const casaImgs = sources.filter((s) => s?.source === "casaos_apps").map((s) => s?.payload?.image);
      const expectedRepos = [app.docker_image, ...(Array.isArray(app.docker_images) ? app.docker_images : []), ...casaImgs].filter(Boolean);
      casaosTargets.set(app.id, { url: cUrl, expectedRepos });
    }
  }

  const umbrelByAppId = new Map();
  const casaosByAppId = new Map();

  const uEntries = [...umbrelTargets.entries()];
  for (let i = 0; i < uEntries.length; i += MANIFEST_CONCURRENCY) {
    const chunk = uEntries.slice(i, i + MANIFEST_CONCURRENCY);
    await Promise.all(
      chunk.map(async ([appId, url]) => {
        const text = await fetchManifestText(url, fetchImpl);
        const version = parseUmbrelManifestVersion(text);
        if (version) umbrelByAppId.set(appId, version);
      }),
    );
  }

  const cEntries = [...casaosTargets.entries()];
  for (let i = 0; i < cEntries.length; i += MANIFEST_CONCURRENCY) {
    const chunk = cEntries.slice(i, i + MANIFEST_CONCURRENCY);
    await Promise.all(
      chunk.map(async ([appId, target]) => {
        const text = await fetchManifestText(target.url, fetchImpl);
        const version = parseCasaOsComposeVersion(text, { expectedRepos: target.expectedRepos });
        if (version) casaosByAppId.set(appId, version);
      }),
    );
  }

  return { umbrelByAppId, casaosByAppId };
}

function stableVersionsJson(versions) {
  if (!versions || typeof versions !== "object" || Array.isArray(versions)) return null;
  const keys = Object.keys(versions).sort();
  if (keys.length === 0) return null;
  const sorted = {};
  for (const key of keys) sorted[key] = versions[key];
  return JSON.stringify(sorted);
}

export async function refreshCatalogSignals(client, args, { fetchImpl = fetch } = {}) {
  await assertCatalogSignalsSchema(client);
  const dryRun = Boolean(args["dry-run"]) || !args.apply;
  const checkedAt = new Date().toISOString();

  const [unraidList, trueNasCatalog, yunoHostVersions] = await Promise.all([
    fetchUnraidFeed(fetchImpl),
    fetchTrueNasCatalog(fetchImpl),
    fetchYunoHostVersions(fetchImpl),
  ]);

  // Index Unraid feed by template URL and normalized Docker image repo.
  const unraidByTemplate = new Map();
  const unraidByRepo = new Map();
  for (const entry of unraidList) {
    if (!entry || typeof entry !== "object") continue;
    const downloads = Number(entry.downloads);
    if (!Number.isInteger(downloads) || downloads < 0) continue;
    const tpl = typeof entry.TemplateURL === "string" ? entry.TemplateURL.trim() : null;
    if (tpl) unraidByTemplate.set(tpl, Math.max(downloads, unraidByTemplate.get(tpl) ?? -1));
    const repoKey = cleanRepoKey(entry.Repository);
    if (repoKey) unraidByRepo.set(repoKey, Math.max(downloads, unraidByRepo.get(repoKey) ?? -1));
  }

  // Index TrueNAS catalog by train/key and key.
  const trueNasByTrainKey = new Map();
  const trueNasByKey = new Map();
  for (const [train, entries] of Object.entries(trueNasCatalog ?? {})) {
    if (!entries || typeof entries !== "object") continue;
    for (const [key, entry] of Object.entries(entries)) {
      if (!entry || typeof entry !== "object") continue;
      const version = cleanVersion(entry.app_version ?? entry.latest_app_version);
      if (!version) continue;
      const info = { version, updated_at: entry.last_update ?? null };
      trueNasByTrainKey.set(`${train}/${key}`.toLowerCase(), info);
      if (!trueNasByKey.has(key.toLowerCase())) trueNasByKey.set(key.toLowerCase(), info);
    }
  }

  const appsResult = await client.query(`
    select
      app.id,
      app.slug,
      app.docker_image,
      coalesce(gp.latest_release, app.release_version, app.github_latest_release, app.source_latest_release) as upstream_release,
      app.unraid_downloads,
      app.catalog_versions,
      inst.catalog_sources,
      inst.docker_images,
      inst.truenas_scale_urls,
      inst.yunohost_urls,
      inst.umbrel_urls,
      inst.casaos_urls
    from public.self_host_apps app
    left join public.github_projects gp on gp.id = app.github_project_id
    left join public.self_host_app_install_options inst on inst.app_id = app.id
    where app.published = true and app.self_hosting_status = 'self_hostable'
  `);

  const { umbrelByAppId, casaosByAppId } = await fetchCatalogManifestVersions(appsResult.rows, fetchImpl);
  const checkedDate = checkedAt.slice(0, 10);

  let unraidUpdated = 0;
  let catalogVersionsUpdated = 0;
  let behindUpstreamApps = 0;
  const appUpdates = [];
  const dailyMetricRows = [];

  for (const app of appsResult.rows) {
    // Only trust verified install options (self_host_app_install_options); never read unverified candidates.
    const sources = Array.isArray(app.catalog_sources) ? app.catalog_sources : [];
    const prevVersions = app.catalog_versions && typeof app.catalog_versions === "object" && !Array.isArray(app.catalog_versions)
      ? app.catalog_versions
      : null;
    let bestUnraidDownloads = null;
    const versions = {};
    let hasVerifiedTrueNas = Array.isArray(app.truenas_scale_urls) && app.truenas_scale_urls.length > 0;
    let hasVerifiedYunoHost = Array.isArray(app.yunohost_urls) && app.yunohost_urls.length > 0;
    let hasVerifiedUmbrel = Array.isArray(app.umbrel_urls) && app.umbrel_urls.length > 0;
    let hasVerifiedCasaOs = Array.isArray(app.casaos_urls) && app.casaos_urls.length > 0;

    // 1. Match Unraid downloads and catalog versions strictly from verified catalog_sources.
    for (const source of sources) {
      if (source?.source === "unraid_apps") {
        const tpl = source.payload?.template_url ?? source.source_url;
        const byTpl = tpl ? unraidByTemplate.get(String(tpl).trim()) : undefined;
        if (byTpl !== undefined) bestUnraidDownloads = Math.max(bestUnraidDownloads ?? -1, byTpl);
        const byImg = cleanRepoKey(source.payload?.image);
        if (byImg && unraidByRepo.has(byImg)) {
          bestUnraidDownloads = Math.max(bestUnraidDownloads ?? -1, unraidByRepo.get(byImg));
        }
      }
      if (source?.source === "truenas_apps") {
        hasVerifiedTrueNas = true;
        const train = source.payload?.train;
        const key = source.payload?.key;
        const info = (train && key ? trueNasByTrainKey.get(`${train}/${key}`.toLowerCase()) : null)
          ?? (key ? trueNasByKey.get(String(key).toLowerCase()) : null);
        if (info) {
          versions.truenas_apps = {
            version: info.version,
            updated_at: info.updated_at,
            behind_upstream: isBehindUpstream(info.version, app.upstream_release),
          };
        }
      }
      if (source?.source === "yunohost_apps") {
        hasVerifiedYunoHost = true;
        const appId = String(source.payload?.app_id ?? "").toLowerCase();
        const info = appId ? yunoHostVersions.get(appId) : null;
        if (info) {
          versions.yunohost_apps = {
            version: info.version,
            updated_at: info.updated_at,
            behind_upstream: isBehindUpstream(info.version, app.upstream_release),
          };
        }
      }
      if (source?.source === "umbrel_apps") {
        hasVerifiedUmbrel = true;
      }
      if (source?.source === "casaos_apps") {
        hasVerifiedCasaOs = true;
      }
    }

    // Live Umbrel / CasaOS manifest versions for verified install options.
    // Priority: live manifest -> previously saved verified entry -> publish-time snapshot fallback.
    if (hasVerifiedUmbrel) {
      const liveUmbrel = umbrelByAppId.get(app.id);
      if (liveUmbrel) {
        versions.umbrel_apps = {
          version: liveUmbrel,
          updated_at: checkedDate,
          behind_upstream: isBehindUpstream(liveUmbrel, app.upstream_release),
        };
      } else if (prevVersions?.umbrel_apps) {
        versions.umbrel_apps = prevVersions.umbrel_apps;
      } else {
        const fallbackUmbrel = cleanVersion(sources.find((s) => s?.source === "umbrel_apps")?.payload?.version);
        if (fallbackUmbrel) {
          versions.umbrel_apps = {
            version: fallbackUmbrel,
            updated_at: null,
            behind_upstream: isBehindUpstream(fallbackUmbrel, app.upstream_release),
          };
        }
      }
    }
    if (hasVerifiedCasaOs) {
      const liveCasaOs = casaosByAppId.get(app.id);
      if (liveCasaOs) {
        versions.casaos_apps = {
          version: liveCasaOs,
          updated_at: checkedDate,
          behind_upstream: isBehindUpstream(liveCasaOs, app.upstream_release),
        };
      } else if (prevVersions?.casaos_apps) {
        versions.casaos_apps = prevVersions.casaos_apps;
      } else {
        const casaSrc = sources.find((s) => s?.source === "casaos_apps");
        const fallbackCasaOs = cleanVersion(casaSrc?.payload?.metadata?.version ?? casaSrc?.payload?.version);
        if (fallbackCasaOs) {
          versions.casaos_apps = {
            version: fallbackCasaOs,
            updated_at: null,
            behind_upstream: isBehindUpstream(fallbackCasaOs, app.upstream_release),
          };
        }
      }
    }

    // Fallback Unraid Docker Hub pull match via verified primary docker_image if not already matched.
    if (bestUnraidDownloads === null) {
      const repoKeys = [app.docker_image, ...(Array.isArray(app.docker_images) ? app.docker_images : [])]
        .map(cleanRepoKey)
        .filter(Boolean);
      for (const key of repoKeys) {
        if (unraidByRepo.has(key)) {
          bestUnraidDownloads = Math.max(bestUnraidDownloads ?? -1, unraidByRepo.get(key));
        }
      }
    }

    // Fallback TrueNAS/YunoHost URL parsing when verified catalog_sources didn't carry keys.
    if (!versions.truenas_apps && Array.isArray(app.truenas_scale_urls)) {
      for (const url of app.truenas_scale_urls) {
        const match = String(url).match(/apps\.truenas\.com\/catalog\/([a-z0-9-]+)_(stable|community|enterprise)/i);
        if (match) {
          const info = trueNasByTrainKey.get(`${match[2]}/${match[1]}`.toLowerCase()) ?? trueNasByKey.get(match[1].toLowerCase());
          if (info) {
            versions.truenas_apps = {
              version: info.version,
              updated_at: info.updated_at,
              behind_upstream: isBehindUpstream(info.version, app.upstream_release),
            };
            break;
          }
        }
      }
    }
    if (!versions.yunohost_apps && Array.isArray(app.yunohost_urls)) {
      for (const url of app.yunohost_urls) {
        const match = String(url).match(/apps\.yunohost\.org\/app\/([a-z0-9_.-]+)/i);
        if (match && yunoHostVersions.has(match[1].toLowerCase())) {
          const info = yunoHostVersions.get(match[1].toLowerCase());
          versions.yunohost_apps = {
            version: info.version,
            updated_at: info.updated_at,
            behind_upstream: isBehindUpstream(info.version, app.upstream_release),
          };
          break;
        }
      }
    }

    // Preserve prior verified catalog entries whenever membership remains verified and no fresh replacement matched (e.g. partial feed or transient fetch failure).
    if (!versions.truenas_apps && hasVerifiedTrueNas && prevVersions?.truenas_apps) {
      versions.truenas_apps = prevVersions.truenas_apps;
    }
    if (!versions.yunohost_apps && hasVerifiedYunoHost && prevVersions?.yunohost_apps) {
      versions.yunohost_apps = prevVersions.yunohost_apps;
    }
    if (!versions.umbrel_apps && hasVerifiedUmbrel && prevVersions?.umbrel_apps) {
      versions.umbrel_apps = prevVersions.umbrel_apps;
    }
    if (!versions.casaos_apps && hasVerifiedCasaOs && prevVersions?.casaos_apps) {
      versions.casaos_apps = prevVersions.casaos_apps;
    }

    const hasVersions = Object.keys(versions).length > 0;
    if (hasVersions && Object.values(versions).some((entry) => entry.behind_upstream === true)) {
      behindUpstreamApps += 1;
    }

    const unraidChanged = bestUnraidDownloads !== null && Number(app.unraid_downloads ?? -1) !== bestUnraidDownloads;
    const prevVersionsJson = stableVersionsJson(prevVersions);
    const versionsJson = stableVersionsJson(versions);
    const versionsChanged = prevVersionsJson !== versionsJson;

    if (bestUnraidDownloads !== null) unraidUpdated += 1;
    if (hasVersions) catalogVersionsUpdated += 1;

    if (unraidChanged || versionsChanged) {
      appUpdates.push({
        id: app.id,
        unraid_downloads: bestUnraidDownloads,
        catalog_versions: hasVersions ? versions : null,
        clear_catalog_versions: !hasVersions && prevVersionsJson !== null,
      });
    }
    if (bestUnraidDownloads !== null) {
      dailyMetricRows.push({ app_id: app.id, unraid_downloads: bestUnraidDownloads });
    }
  }

  // Commit in short 250-row bulk transactions so row locks stay brief and never contend.
  const WRITE_CHUNK = 250;
  if (!dryRun) {
    for (let i = 0; i < appUpdates.length; i += WRITE_CHUNK) {
      const slice = appUpdates.slice(i, i + WRITE_CHUNK);
      await client.query("begin");
      try {
        await client.query(
          `
            update public.self_host_apps app
            set
              unraid_downloads = coalesce(v.unraid_downloads, app.unraid_downloads),
              catalog_versions = case
                when v.clear_catalog_versions then null
                else coalesce(v.catalog_versions, app.catalog_versions)
              end
            from jsonb_to_recordset($1::jsonb) as v(
              id uuid,
              unraid_downloads bigint,
              catalog_versions jsonb,
              clear_catalog_versions boolean
            )
            where app.id = v.id
          `,
          [JSON.stringify(slice)],
        );
        await client.query("commit");
      } catch (error) {
        await client.query("rollback").catch(() => {});
        throw error;
      }
    }
    for (let i = 0; i < dailyMetricRows.length; i += WRITE_CHUNK) {
      const slice = dailyMetricRows.slice(i, i + WRITE_CHUNK);
      await client.query("begin");
      try {
        await client.query(
          `
            insert into public.self_host_app_daily_metrics as metrics (
              app_id, recorded_on, unraid_downloads, recorded_at
            )
            select v.app_id, ($2::timestamptz at time zone 'UTC')::date, v.unraid_downloads, $2::timestamptz
            from jsonb_to_recordset($1::jsonb) as v(app_id uuid, unraid_downloads bigint)
            on conflict (app_id, recorded_on) do update set
              unraid_downloads = coalesce(excluded.unraid_downloads, metrics.unraid_downloads),
              recorded_at = excluded.recorded_at
            where excluded.unraid_downloads is not null
              and metrics.unraid_downloads is distinct from excluded.unraid_downloads
          `,
          [JSON.stringify(slice), checkedAt],
        );
        await client.query("commit");
      } catch (error) {
        await client.query("rollback").catch(() => {});
        throw error;
      }
    }
  }

  const report = {
    checked_at: checkedAt,
    dry_run: dryRun,
    total_apps: appsResult.rows.length,
    unraid_feed_entries: unraidList.length,
    truenas_entries: trueNasByTrainKey.size,
    yunohost_entries: yunoHostVersions.size,
    apps_with_unraid_downloads: unraidUpdated,
    apps_with_catalog_versions: catalogVersionsUpdated,
    apps_behind_upstream: behindUpstreamApps,
  };

  if (args["state-file"]) {
    await atomicWriteJson(args["state-file"], report).catch(() => {});
  }
  jobSummary("Catalog signals (Unraid downloads & catalog versions)", {
    "Apps scanned": appsResult.rows.length,
    "Unraid downloads matched": unraidUpdated,
    "Catalog versions matched": catalogVersionsUpdated,
    "Behind upstream": behindUpstreamApps,
    "Dry run": dryRun,
  }, []);
  console.log(JSON.stringify(report, null, 2));
  return report;
}

async function main() {
  const args = parseArgs();
  const stateFile = args["state-file"] ?? join(homedir(), ".local", "state", "stack127", "self-host-activity", "catalog-signals-status.json");
  const dbUrl = args.environment ? databaseOptions(args) : args["database-url"];

  await withClient(async (client) => {
    const lock = await client.query("select pg_try_advisory_lock($1, $2) as acquired", [LOCK_KEY_A, LOCK_KEY_B]);
    if (!lock.rows[0]?.acquired) {
      console.log("Another self-host catalog signals refresh holds the advisory lock; exiting 75.");
      process.exitCode = 75;
      return null;
    }
    try {
      return await refreshCatalogSignals(client, { ...args, "state-file": stateFile });
    } finally {
      await client.query("select pg_advisory_unlock($1, $2)", [LOCK_KEY_A, LOCK_KEY_B]).catch(() => {});
    }
  }, dbUrl);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
