import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { recentReleasesFrom, fundingLinksFrom, refreshGithub } from "../../scripts/self-host-apps/refresh-github.mjs";
import { refreshSourceHost } from "../../scripts/self-host-apps/refresh-source-host.mjs";
import { parseDockerTarget, sortArches, fetchDockerRegistryFacts } from "../../scripts/self-host-apps/lib/docker-registry.mjs";
import { refreshDockerRegistry, dockerRefreshFailed, writeDockerFacts } from "../../scripts/self-host-apps/refresh-docker-registry.mjs";
import { normalizeCommitActivity, parseContributorsCount, fetchRepoActivity, refreshGithubActivity } from "../../scripts/self-host-apps/refresh-github-activity.mjs";
import { cleanVersion, isBehindUpstream, parseCasaOsComposeVersion, parseUmbrelManifestVersion, parseYunoHostCatalog, refreshCatalogSignals } from "../../scripts/self-host-apps/refresh-catalog-signals.mjs";
import { upsertApp } from "../../scripts/self-host-apps/apply-candidate-review.mjs";
import { upsertApps } from "../../scripts/self-host-apps/sync-local-to-prod.mjs";
import { readBoundedJson, readBoundedText } from "../../scripts/self-host-apps/lib/bounded-http.mjs";
import {
  backfillHomelabSpecs,
  parsePortFromUnraidWebUi,
  pickBestUnraidPort,
  parseComposeHomelabSpecs,
  extractAuthFromTextAndTopics,
  extractGpuFromTextAndTopics,
} from "../../scripts/self-host-apps/backfill-homelab-specs.mjs";
import { normalizeDefaultPort, normalizeGpuSupport, normalizeAuthMethods, validateRecord } from "../../scripts/self-host-apps/lib/schema.mjs";

test("refresh-github normalizes recent_releases and funding_links and writes extended telemetry when migrated", async (t) => {
  const prev = process.env.GITHUB_TOKEN;
  process.env.GITHUB_TOKEN = "test-token";
  t.after(() => {
    if (prev === undefined) delete process.env.GITHUB_TOKEN;
    else process.env.GITHUB_TOKEN = prev;
  });

  const releases = recentReleasesFrom({
    releases: {
      nodes: [
        { tagName: "v2.0.0-draft", isDraft: true, isPrerelease: false },
        { tagName: "v2.0.0", name: "Release 2.0", publishedAt: "2026-12-10T00:00:00Z", url: "https://github.com/a/b/releases/tag/v2.0.0", isPrerelease: false, isDraft: false },
      ],
    },
  });
  assert.deepEqual(releases, [
    { tag: "v2.0.0", name: "Release 2.0", published_at: "2026-12-10T00:00:00Z", url: "https://github.com/a/b/releases/tag/v2.0.0", is_prerelease: false },
  ]);

  const funding = fundingLinksFrom({
    fundingLinks: [
      { platform: "GITHUB", url: "https://github.com/sponsors/immich" },
      { platform: "CUSTOM", url: "https://github.com/sponsors/immich" },
      { platform: "BAD", url: "javascript:alert(1)" },
    ],
  });
  assert.deepEqual(funding, [{ platform: "github", url: "https://github.com/sponsors/immich" }]);

  t.mock.method(globalThis, "fetch", async () => Response.json({
    data: {
      repo0: {
        nameWithOwner: "acme/app",
        stargazerCount: 500,
        forkCount: 40,
        watchers: { totalCount: 15 },
        issues: { totalCount: 12 },
        issuesClosed: { totalCount: 120 },
        prsMerged: { totalCount: 85 },
        fundingLinks: [{ platform: "OPEN_COLLECTIVE", url: "https://opencollective.com/acme" }],
        releases: { nodes: [{ tagName: "v1.2.0", name: "v1.2.0", publishedAt: "2026-12-01T00:00:00Z", url: "https://github.com/acme/app/releases/tag/v1.2.0", isPrerelease: false, isDraft: false }] },
      },
    },
  }));

  const writes = [];
  const client = {
    async query(sql, values) {
      if (sql.includes("from pg_attribute")) {
        return {
          rows: [{
            available: true,
            extended_telemetry: true,
            star_history_extra: true,
            star_history_issues_prs: true,
          }],
        };
      }
      if (sql.includes("to_regclass('public.github_project_star_history')")) {
        return { rows: [{ available: true }] };
      }
      if (sql.includes("with memberships as")) {
        return { rows: [{ slug: "acme", source_code_url: "https://github.com/acme/app" }] };
      }
      writes.push({ sql, values });
      return { rows: [{ id: "proj-1" }], rowCount: 1 };
    },
  };

  const report = await refreshGithub(client, {});
  assert.equal(report.refreshed, 1);
  assert.equal(report.extendedTelemetryAvailable, true);
  assert.equal(report.starHistoryExtraAvailable, true);
  assert.equal(report.starHistoryIssuesPrsAvailable, true);

  const projectWrite = writes.find((w) => w.sql.includes("insert into public.github_projects"));
  assert.ok(projectWrite.sql.includes("recent_releases"));
  assert.ok(projectWrite.sql.includes("closed_issues_count"));
  assert.ok(projectWrite.values.includes(120));
  assert.ok(projectWrite.values.includes(85));

  const historyWrite = writes.find((w) => w.sql.includes("insert into public.github_project_star_history"));
  assert.ok(historyWrite.sql.includes("closed_issues, merged_prs"));
  assert.ok(historyWrite.sql.includes("hist.closed_issues is distinct from excluded.closed_issues"));
  assert.ok(historyWrite.sql.includes("hist.merged_prs is distinct from excluded.merged_prs"));
  assert.deepEqual(historyWrite.values.slice(2, 8), [500, 40, 12, 15, 120, 85]);
});

test("refresh-github falls back cleanly when star_history closed_issues/merged_prs migration is pending", async (t) => {
  const prev = process.env.GITHUB_TOKEN;
  process.env.GITHUB_TOKEN = "test-token";
  t.after(() => {
    if (prev === undefined) delete process.env.GITHUB_TOKEN;
    else process.env.GITHUB_TOKEN = prev;
  });

  t.mock.method(globalThis, "fetch", async () => Response.json({
    data: {
      repo0: {
        nameWithOwner: "acme/app",
        stargazerCount: 500,
        forkCount: 40,
        watchers: { totalCount: 15 },
        issues: { totalCount: 12 },
        issuesClosed: { totalCount: 120 },
        prsMerged: { totalCount: 85 },
      },
    },
  }));

  const writes = [];
  const client = {
    async query(sql, values) {
      if (sql.includes("from pg_attribute")) {
        return {
          rows: [{
            available: true,
            extended_telemetry: true,
            star_history_extra: true,
            star_history_issues_prs: false,
          }],
        };
      }
      if (sql.includes("to_regclass('public.github_project_star_history')")) {
        return { rows: [{ available: true }] };
      }
      if (sql.includes("with memberships as")) {
        return { rows: [{ slug: "acme", source_code_url: "https://github.com/acme/app" }] };
      }
      writes.push({ sql, values });
      return { rows: [{ id: "proj-1" }], rowCount: 1 };
    },
  };

  const report = await refreshGithub(client, {});
  assert.equal(report.refreshed, 1);
  assert.equal(report.starHistoryExtraAvailable, true);
  assert.equal(report.starHistoryIssuesPrsAvailable, false);

  const historyWrite = writes.find((w) => w.sql.includes("insert into public.github_project_star_history"));
  assert.ok(!historyWrite.sql.includes("closed_issues"));
  assert.ok(!historyWrite.sql.includes("merged_prs"));
  assert.deepEqual(historyWrite.values.slice(2, 6), [500, 40, 12, 15]);
});

test("refresh-source-host writes source_recent_releases and daily metrics when migrated", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => {
    if (String(url).endsWith("/languages")) return Response.json({ Go: 100 });
    if (String(url).includes("/releases")) {
      return Response.json([
        { tag_name: "v1.5.0", name: "1.5.0", published_at: "2026-12-01T00:00:00Z", html_url: "https://codeberg.org/a/b/releases/tag/v1.5.0", draft: false, prerelease: false },
      ]);
    }
    if (String(url).includes("/commits")) return Response.json([{ created: "2026-12-10T00:00:00Z" }]);
    return Response.json({ id: 9, full_name: "a/b", stars_count: 88, forks_count: 11, open_issues_count: 4, watchers_count: 7 });
  });

  const metricWrites = [];
  const appWrites = [];
  const client = {
    async query(sql, values) {
      if (sql.includes("source_recent_releases_available")) {
        return { rows: [{ source_recent_releases_available: true, daily_metrics_available: true }] };
      }
      if (sql.includes("select id, slug, source_code_url")) {
        return { rows: [{ id: "app-cb", slug: "forge", source_code_url: "https://codeberg.org/a/b" }] };
      }
      if (sql.includes("select app.*")) {
        return { rows: [{ id: "app-cb", slug: "forge", star_recipient: true, popularity_score: 0, popularity_basis: [] }] };
      }
      if (sql.includes("jsonb_populate_recordset")) appWrites.push(...JSON.parse(values[0]));
      if (sql.includes("insert into public.self_host_app_daily_metrics")) metricWrites.push(values);
      return { rows: [], rowCount: 1 };
    },
  };

  const report = await refreshSourceHost(client, { host: "codeberg" });
  assert.equal(report.refreshed, 1);
  assert.equal(appWrites[0].source_recent_releases[0].tag, "v1.5.0");
  assert.deepEqual(metricWrites[0].slice(2, 5), [88, 11, 4]);
});

test("parseDockerTarget handles Docker Hub, library, GHCR, LSCR, Quay, digests, and URLs", () => {
  assert.deepEqual(parseDockerTarget({ docker_image: "vaultwarden/server:latest@sha256:abcdef1234" }), {
    registry: "docker_hub", namespace: "vaultwarden", repository: "server", tag: "latest",
  });
  assert.deepEqual(parseDockerTarget({ docker_image: "postgres:16" }), {
    registry: "docker_hub", namespace: "library", repository: "postgres", tag: "16",
  });
  assert.deepEqual(parseDockerTarget({ docker_image: "ghcr.io/immich-app/immich-server:release" }), {
    registry: "ghcr", host: "ghcr.io", namespace: "immich-app", repository: "immich-server", tag: "release",
  });
  assert.deepEqual(parseDockerTarget({ docker_image: "lscr.io/linuxserver/plex:latest" }), {
    registry: "lscr", host: "lscr.io", namespace: "linuxserver", repository: "plex", tag: "latest",
  });
  assert.deepEqual(parseDockerTarget({ docker_url: "https://hub.docker.com/_/redis" }), {
    registry: "docker_hub", namespace: "library", repository: "redis", tag: "latest",
  });
  assert.deepEqual(parseDockerTarget({ docker_url: "https://github.com/orgs/immich-app/packages/container/package/immich-server" }), {
    registry: "ghcr", host: "ghcr.io", namespace: "immich-app", repository: "immich-server", tag: "latest",
  });
  assert.deepEqual(sortArches(["aarch64", "x86_64", "unknown", "armv7"]), ["amd64", "arm64", "arm"]);
});

test("fetchDockerRegistryFacts parses Docker Hub and GHCR OCI manifests and writeDockerFacts computes 30d gain", async () => {
  const fakeFetch = async (url) => {
    const s = String(url);
    if (s.includes("hub.docker.com/v2/repositories/vaultwarden/server/tags/latest")) {
      return Response.json({
        name: "latest",
        last_updated: "2026-12-13T10:00:00Z",
        images: [
          { architecture: "amd64", size: 85 * 1024 * 1024 },
          { architecture: "arm64", size: 80 * 1024 * 1024 },
        ],
      });
    }
    if (s.includes("hub.docker.com/v2/repositories/vaultwarden/server/")) {
      return Response.json({ pull_count: 1000500, star_count: 1500, last_updated: "2026-12-13T10:00:00Z" });
    }
    if (s.includes("ghcr.io/token")) return Response.json({ token: "anon-tok" });
    if (s.includes("/manifests/release")) {
      return Response.json({
        manifests: [
          { digest: "sha256:aaa", platform: { architecture: "amd64" } },
          { digest: "sha256:bbb", platform: { architecture: "arm64" } },
          { digest: "sha256:ccc", platform: { architecture: "unknown" }, annotations: { "vnd.docker.reference.type": "attestation-manifest" } },
        ],
      });
    }
    if (s.includes("/manifests/sha256:aaa")) {
      return Response.json({ layers: [{ size: 100 * 1024 * 1024 }, { size: 50 * 1024 * 1024 }] });
    }
    return new Response("", { status: 404 });
  };

  const hubFacts = await fetchDockerRegistryFacts(parseDockerTarget({ docker_image: "vaultwarden/server:latest" }), { fetchImpl: fakeFetch });
  assert.equal(hubFacts.docker_pull_count, 1000500);
  assert.deepEqual(hubFacts.docker_arches, ["amd64", "arm64"]);
  assert.equal(hubFacts.docker_image_size_mb, 85);

  const ghcrFacts = await fetchDockerRegistryFacts(parseDockerTarget({ docker_image: "ghcr.io/immich-app/immich-server:release" }), { fetchImpl: fakeFetch });
  assert.deepEqual(ghcrFacts.docker_arches, ["amd64", "arm64"]);
  assert.equal(ghcrFacts.docker_image_size_mb, 150);

  let updateParams = null;
  const fakeClient = {
    async query(sql, params) {
      if (sql.includes("select docker_pulls")) return { rows: [{ docker_pulls: 900000 }] };
      if (sql.includes("update public.self_host_apps")) updateParams = params;
      return { rows: [], rowCount: 1 };
    },
  };
  await writeDockerFacts(fakeClient, { id: "app-1" }, hubFacts, "2026-12-14T04:00:00Z", false);
  assert.equal(updateParams[3], 100500);
  assert.equal(dockerRefreshFailed({ refreshed: 10, failed: 2 }), false);
  assert.equal(dockerRefreshFailed({ refreshed: 0, failed: 3 }), true);
});

test("GitHub activity parser handles 52-week stats, HTTP 202 warming, and Link contributors header", async () => {
  const norm = normalizeCommitActivity([
    { week: 1700000000, total: 10, days: [1, 2, 0, 3, 4, 0, 0] },
    { week: 1700604800, total: 0, days: [0, 0, 0, 0, 0, 0, 0] },
  ]);
  assert.equal(norm.total_52w, 10);
  assert.equal(norm.active_weeks_52w, 1);
  assert.equal(parseContributorsCount(200, '<https://api.github.com/repos/a/b/contributors?per_page=1&page=412>; rel="last"', [{}]), 412);
  assert.equal(parseContributorsCount(204, null, []), 0);

  const warming = await fetchRepoActivity("a", "b", "tok", {
    retry202DelayMs: 0,
    fetchImpl: async (url) => {
      if (String(url).includes("commit_activity")) return new Response("", { status: 202, headers: { "x-ratelimit-remaining": "4500" } });
      return Response.json([{}], { status: 200, headers: { link: '<https://api.github.com/repos/a/b/contributors?per_page=1&page=25>; rel="last"', "x-ratelimit-remaining": "4499" } });
    },
  });
  assert.equal(warming.commitActivityReady, false);
  assert.equal(warming.contributorsCount, 25);
});

test("catalog signals version cleaning, lag comparison, and YunoHost catalog parsing", () => {
  assert.equal(cleanVersion("v2.4.1~ynh3"), "2.4.1");
  assert.equal(isBehindUpstream("1.9.0", "v1.10.2"), true);
  assert.equal(isBehindUpstream("v2.0.0", "2.0.0"), false);
  assert.equal(isBehindUpstream("latest", "2.0.0"), null);

  const ynh = parseYunoHostCatalog({ apps: { "2fauth": { manifest: { version: "5.2.0~ynh1" }, lastUpdate: 1700000000 } } });
  assert.equal(ynh.get("2fauth").version, "5.2.0");
  assert.match(ynh.get("2fauth").updated_at, /^\d{4}-\d{2}-\d{2}$/);
});

test("homelab specs parsers and schema normalizers extract port, GPU, and auth safely", () => {
  assert.equal(parsePortFromUnraidWebUi("http://[IP]:[PORT:32400]/web/index.html"), "32400");
  assert.equal(pickBestUnraidPort(["http://[IP]:[PORT:80]/", "http://[IP]:[PORT:8096]", "http://[IP]:[PORT:8096]"]), "8096");
  assert.equal(
    parseComposeHomelabSpecs('ports:\n  - target: 8080\n    published: "3050"\n', { containerPortOnly: true }).default_port,
    "8080",
  );

  const compose = parseComposeHomelabSpecs(`
services:
  db:
    image: postgres:16
    ports:
      - "5432:5432"
  app:
    image: ghcr.io/example/app:latest
    ports:
      - "2283:2283"
    devices:
      - /dev/dri:/dev/dri
    environment:
      OIDC_CLIENT_ID: test
      LDAP_HOST: ldap://dir
  `);
  assert.equal(compose.default_port, "2283");
  assert.equal(compose.gpu_support, "optional");
  assert.deepEqual(compose.auth_methods, ["oidc", "ldap"]);

  assert.deepEqual(extractAuthFromTextAndTopics({ topics: ["webauthn"], texts: ["Supports OpenID Connect and 2FA"] }), ["passkeys", "oidc", "2fa"]);
  assert.equal(extractGpuFromTextAndTopics({ topics: [], texts: ["Supports Intel QuickSync hardware transcoding"] }), "optional");
  assert.equal(extractGpuFromTextAndTopics({ topics: [], texts: ["Requires an NVIDIA GPU to run inference"] }), "required");

  assert.equal(normalizeDefaultPort("8080, 8443"), "8080, 8443");
  assert.equal(normalizeDefaultPort("not-a-port"), null);
  assert.equal(normalizeGpuSupport("OPTIONAL"), "optional");
  assert.deepEqual(normalizeAuthMethods(["OpenID Connect", "TOTP", "invalid"]), ["oidc", "2fa"]);

  const checked = validateRecord({
    slug: "test-app",
    name: "Test App",
    summary: "Tracks personal invoices and recurring bills from one lightweight web interface.",
    categories: ["finance-budgeting"],
    source_model: "open_source",
    self_hosting_status: "self_hostable",
    default_port: "8080",
    gpu_support: "none",
    auth_methods: ["oidc", "2fa"],
  });
  assert.equal(checked.errors.length, 0);
  assert.equal(checked.record.default_port, "8080");
  assert.equal(checked.record.gpu_support, "none");
  assert.deepEqual(checked.record.auth_methods, ["oidc", "2fa"]);
});

test("monitoring.json registers both new self-host telemetry homelab runners", async () => {
  const monitoring = JSON.parse(await readFile(new URL("../../stack127_docs/monitoring.json", import.meta.url), "utf8"));
  const keys = new Set(monitoring.automations.map((item) => item.key));
  assert.ok(keys.has("homelab/stack127-self-host-docker"));
  assert.ok(keys.has("homelab/stack127-self-host-activity"));
});

test("Fix 1: upsertApp omits staged homelab spec columns before migration and includes them after", async () => {
  const baseRecord = validateRecord({
    slug: "pre-mig-app",
    name: "Pre Mig App",
    summary: "Tracks personal invoices and recurring bills from one lightweight web interface.",
    categories: ["finance-budgeting"],
    source_model: "open_source",
    self_hosting_status: "self_hostable",
    default_port: "8080",
    gpu_support: "none",
    auth_methods: ["oidc"],
  }).record;

  let preSql = "";
  const preClient = {
    async query(sql) {
      if (sql.includes("from pg_attribute")) return { rows: [] };
      if (sql.includes("select id from public.self_host_apps")) return { rows: [] };
      if (sql.includes("insert into public.self_host_apps")) { preSql = sql; return { rows: [{ id: "id-pre" }] }; }
      return { rows: [] };
    },
  };
  await upsertApp(preClient, baseRecord, null, false);
  assert.ok(!preSql.includes("default_port"), "pre-migration INSERT must omit default_port");
  assert.ok(!preSql.includes("gpu_support"), "pre-migration INSERT must omit gpu_support");
  assert.ok(!preSql.includes("auth_methods"), "pre-migration INSERT must omit auth_methods");

  let postSql = "";
  const postClient = {
    async query(sql) {
      if (sql.includes("from pg_attribute")) return { rows: [{ attname: "default_port" }, { attname: "gpu_support" }, { attname: "auth_methods" }] };
      if (sql.includes("select id from public.self_host_apps")) return { rows: [] };
      if (sql.includes("insert into public.self_host_apps")) { postSql = sql; return { rows: [{ id: "id-post" }] }; }
      return { rows: [] };
    },
  };
  await upsertApp(postClient, baseRecord, null, false);
  assert.ok(postSql.includes("default_port"));
  assert.ok(postSql.includes("gpu_support"));
  assert.ok(postSql.includes("auth_methods"));
});

test("Fix 1b: sync-local-to-prod intersects source and target columns so unmigrated source never writes NULL into NOT NULL auth_methods", async () => {
  let syncSql = "";
  const prodClient = {
    async query(sql) {
      if (sql.includes("from pg_attribute")) {
        return { rows: [{ attname: "default_port" }, { attname: "gpu_support" }, { attname: "auth_methods" }] };
      }
      if (sql.includes('insert into public."self_host_apps"')) syncSql = sql;
      return { rows: [], rowCount: 1 };
    },
  };
  await upsertApps(prodClient, [{ slug: "legacy-app", name: "Legacy App" }], ["slug", "name"]);
  assert.ok(syncSql.includes("slug"));
  assert.ok(syncSql.includes("name"));
  assert.ok(!syncSql.includes("auth_methods"), "absent source column must not be sent to migrated target");
  assert.ok(!syncSql.includes("default_port"));
});

test("Fix 2: refreshGithubActivity stops before the next chunk after a 429 rate-limit response", async () => {
  const repos = Array.from({ length: 8 }, (_, i) => ({ id: `gp-${i}`, owner: "acme", repo: `app-${i}`, stars: 100 - i }));
  let requests = 0;
  const fakeClient = {
    async query(sql) {
      if (sql.includes("from pg_attribute")) return { rows: [{ available: true }] };
      if (sql.includes("from public.github_projects gp")) return { rows: repos };
      return { rows: [], rowCount: 1 };
    },
  };
  const report = await refreshGithubActivity(fakeClient, { concurrency: 2, apply: true }, {
    token: "test-token",
    fetchImpl: async () => {
      requests += 1;
      return new Response("{}", { status: 429, headers: { "x-ratelimit-remaining": "0" } });
    },
  });
  assert.equal(requests, 2, "must stop after the first concurrency-2 chunk on HTTP 429");
  assert.equal(report.stopped_for_rate_limit, true);
  assert.equal(report.rate_limit_remaining, 0);
});

test("Fix 3: refreshCatalogSignals reads only verified install_options, fetches live Umbrel/CasaOS manifests, and clears unverified catalog_versions", async () => {
  let queriedCandidates = false;
  let writtenRows = [];
  const fakeClient = {
    async query(sql, params) {
      if (sql.includes("from pg_attribute")) return { rows: [{ app_columns: true, daily_metrics: true }] };
      if (sql.includes("self_host_app_candidates")) {
        queriedCandidates = true;
        throw new Error("Must never query unverified self_host_app_candidates");
      }
      if (sql.includes("from public.self_host_apps app")) {
        return {
          rows: [
            {
              id: "app-unverified-only",
              slug: "unverified-only",
              docker_image: null,
              upstream_release: "v2.1.0",
              unraid_downloads: null,
              catalog_versions: { casaos_apps: { version: "1.14.2", updated_at: "2026-12-13", behind_upstream: true } },
              catalog_sources: [],
              docker_images: [],
              truenas_scale_urls: [],
              yunohost_urls: [],
              umbrel_urls: [],
              casaos_urls: [],
            },
            {
              id: "app-casa-verified",
              slug: "casa-verified",
              docker_image: null,
              upstream_release: "v2.1.0",
              unraid_downloads: null,
              catalog_versions: null,
              catalog_sources: [{ source: "casaos_apps", payload: { compose_url: "https://raw.githubusercontent.com/IceWhaleTech/CasaOS-AppStore/main/Apps/Sample/docker-compose.yml" } }],
              docker_images: [],
              truenas_scale_urls: [],
              yunohost_urls: [],
              umbrel_urls: [],
              casaos_urls: ["https://github.com/IceWhaleTech/CasaOS-AppStore/tree/main/Apps/Sample"],
            },
            {
              id: "app-strip-unverified",
              slug: "strip-unverified",
              docker_image: null,
              upstream_release: "v1.21.0",
              unraid_downloads: null,
              catalog_versions: {
                casaos_apps: { version: "1.14.2", updated_at: "2026-12-13", behind_upstream: true },
                umbrel_apps: { version: "1.16.1", updated_at: null, behind_upstream: true },
              },
              catalog_sources: [{ source: "umbrel_apps", payload: { app_id: "anything-llm", version: "1.16.1" } }],
              docker_images: [],
              truenas_scale_urls: [],
              yunohost_urls: [],
              umbrel_urls: ["https://github.com/getumbrel/umbrel-apps/tree/master/anything-llm"],
              casaos_urls: [],
            },
          ],
        };
      }
      if (sql.includes("update public.self_host_apps app")) {
        writtenRows = JSON.parse(params[0]);
      }
      return { rows: [], rowCount: 1 };
    },
  };
  await refreshCatalogSignals(fakeClient, { apply: true }, {
    fetchImpl: async (url) => {
      const s = String(url);
      if (s.includes("applicationFeed")) return Response.json({ applist: [] });
      if (s.includes("truenas")) return Response.json({});
      if (s.includes("umbrel-app.yml")) return new Response("id: anything-llm\nversion: \"1.21.0\"\n");
      if (s.includes("CasaOS-AppStore")) return new Response("services:\n  app:\n    image: acme/sample:v2.0.0\n");
      return Response.json({ apps: {} });
    },
  });
  assert.equal(queriedCandidates, false);
  assert.equal(parseUmbrelManifestVersion('version: "1.21.0"\n'), "1.21.0");
  assert.equal(parseCasaOsComposeVersion("services:\n  app:\n    image: acme/app:v2.0.0\n"), "2.0.0");
  assert.equal(parseCasaOsComposeVersion("services:\n  app:\n    image: acme/app:latest\n"), null);
  assert.equal(
    parseCasaOsComposeVersion(
      "x-casaos:\n  main: app\nservices:\n  db:\n    image: postgres:15.4\n  app:\n    image: acme/app:2.0.0\n",
    ),
    "2.0.0",
    "must pick x-casaos.main service instead of postgres sidecar",
  );
  assert.equal(
    parseCasaOsComposeVersion(
      "x-casaos:\n  main: app\nservices:\n  db:\n    image: postgres:15.4\n  app:\n    image: acme/app:latest\n",
    ),
    null,
    "must not fall back to postgres sidecar when main service uses :latest",
  );
  assert.equal(
    parseCasaOsComposeVersion(
      "services:\n  db:\n    image: postgres:15.4\n  web:\n    image: acme/sample:3.1.0\n",
      { expectedRepos: ["acme/sample:latest"] },
    ),
    "3.1.0",
    "must match expected app repo when x-casaos.main is absent",
  );

  const byId = Object.fromEntries(writtenRows.map((row) => [row.id, row]));
  assert.equal(byId["app-unverified-only"].catalog_versions, null);
  assert.equal(byId["app-unverified-only"].clear_catalog_versions, true);
  assert.equal(byId["app-casa-verified"].catalog_versions.casaos_apps.version, "2.0.0");
  assert.equal(byId["app-casa-verified"].catalog_versions.casaos_apps.behind_upstream, true);
  assert.deepEqual(Object.keys(byId["app-strip-unverified"].catalog_versions), ["umbrel_apps"]);
  assert.equal(byId["app-strip-unverified"].catalog_versions.umbrel_apps.version, "1.21.0");
  assert.equal(byId["app-strip-unverified"].catalog_versions.umbrel_apps.behind_upstream, false);
});

test("Fix 3b: refreshCatalogSignals preserves verified TrueNAS and YunoHost entries during partial non-empty feeds", async () => {
  let writtenRows = [];
  const fakeClient = {
    async query(sql, params) {
      if (sql.includes("from pg_attribute")) return { rows: [{ app_columns: true, daily_metrics: true }] };
      if (sql.includes("from public.self_host_apps app")) {
        return {
          rows: [
            {
              id: "app-truenas-partial",
              slug: "truenas-app",
              docker_image: null,
              upstream_release: "v2.0.0",
              unraid_downloads: null,
              catalog_versions: { truenas_apps: { version: "2.0.0", updated_at: "2026-12-12", behind_upstream: false } },
              catalog_sources: [{ source: "truenas_apps", payload: { train: "community", key: "truenas-app" } }],
              docker_images: [],
              truenas_scale_urls: ["https://apps.truenas.com/catalog/truenas-app_community/"],
              yunohost_urls: [],
              umbrel_urls: [],
              casaos_urls: [],
            },
            {
              id: "app-ynh-partial",
              slug: "ynh-app",
              docker_image: null,
              upstream_release: "v1.5.0",
              unraid_downloads: null,
              catalog_versions: { yunohost_apps: { version: "1.5.0", updated_at: "2026-12-12", behind_upstream: false } },
              catalog_sources: [{ source: "yunohost_apps", payload: { app_id: "ynh-app" } }],
              docker_images: [],
              truenas_scale_urls: [],
              yunohost_urls: ["https://apps.yunohost.org/app/ynh-app"],
              umbrel_urls: [],
              casaos_urls: [],
            },
            {
              id: "app-umbrel-503",
              slug: "umbrel-503",
              docker_image: null,
              upstream_release: "v2.0.0",
              unraid_downloads: null,
              catalog_versions: {
                umbrel_apps: { version: "2.0.0", updated_at: "2026-12-14", behind_upstream: false },
                casaos_apps: { version: "2.0.0", updated_at: "2026-12-14", behind_upstream: false },
              },
              catalog_sources: [
                { source: "umbrel_apps", payload: { app_id: "umbrel-503", version: "1.0.0" } },
                { source: "casaos_apps", payload: { compose_url: "https://raw.githubusercontent.com/IceWhaleTech/CasaOS-AppStore/main/Apps/Sample503/docker-compose.yml", metadata: { version: "1.0.0" } } },
              ],
              docker_images: [],
              truenas_scale_urls: [],
              yunohost_urls: [],
              umbrel_urls: ["https://github.com/getumbrel/umbrel-apps/tree/master/umbrel-503"],
              casaos_urls: ["https://github.com/IceWhaleTech/CasaOS-AppStore/tree/main/Apps/Sample503"],
            },
          ],
        };
      }
      if (sql.includes("update public.self_host_apps app")) {
        writtenRows = JSON.parse(params[0]);
      }
      return { rows: [], rowCount: 1 };
    },
  };
  await refreshCatalogSignals(fakeClient, { apply: true }, {
    fetchImpl: async (url) => {
      const s = String(url);
      if (s.includes("applicationFeed")) return Response.json({ applist: [] });
      if (s.includes("umbrel-app.yml") || s.includes("CasaOS-AppStore")) return new Response("unavailable", { status: 503 });
      // Non-empty partial feeds containing only an unrelated app
      if (s.includes("truenas")) return Response.json({ community: { "other-app": { app_version: "1.0.0", last_update: "2026-12-14" } } });
      return Response.json({ apps: { "other-ynh": { manifest: { version: "1.0.0~ynh1" }, lastUpdate: 1765670400 } } });
    },
  });
  assert.equal(writtenRows.length, 0, "must preserve verified TrueNAS, YunoHost, Umbrel, and CasaOS versions without downgrading to old snapshots on 503");
});

test("Fix 3c: backfillHomelabSpecs reads only verified self_host_app_install_options and never queries self_host_app_candidates", async () => {
  let queriedCandidates = false;
  let written = [];
  const fakeClient = {
    async query(sql, params) {
      if (sql.includes("self_host_app_candidates")) {
        queriedCandidates = true;
        throw new Error("backfillHomelabSpecs must never query self_host_app_candidates");
      }
      if (sql.includes("from pg_attribute")) return { rows: [{ available: true }] };
      if (sql.includes("from public.self_host_apps a")) {
        return {
          rows: [{
            id: "app-1",
            slug: "sample",
            summary: "Self-hosted dashboard with OIDC login",
            compose_url: "https://raw.githubusercontent.com/acme/sample/main/docker-compose.yml",
            github_topics: ["oidc"],
            source_topics: [],
            default_port: null,
            gpu_support: null,
            auth_methods: [],
            compose_urls: [],
            catalog_sources: [{ source: "casaos_apps", payload: { compose_url: "https://raw.githubusercontent.com/IceWhaleTech/CasaOS-AppStore/main/Apps/Sample/docker-compose.yml" } }],
          }],
        };
      }
      if (sql.includes("update public.self_host_apps a")) {
        written = JSON.parse(params[0]);
      }
      return { rows: [], rowCount: 1 };
    },
  };
  await backfillHomelabSpecs(fakeClient, { apply: true, "fetch-compose": true }, {
    fetchImpl: async () => new Response("services:\n  app:\n    image: acme/sample:1.0\n    ports:\n      - '8080:3000'\n"),
  });
  assert.equal(queriedCandidates, false);
  assert.equal(written.length, 1);
  assert.equal(written[0].default_port, "8080");
  assert.ok(written[0].auth_methods.includes("oidc"));
});

test("Fix 4: writeDockerFacts uses a 25-35d baseline window and clears stale 30d gain when absent", async () => {
  let baselineSql = "";
  let updateSql = "";
  let updateParams = null;
  const fakeClient = {
    async query(sql, params) {
      if (sql.includes("select docker_pulls")) { baselineSql = sql; return { rows: [] }; }
      if (sql.includes("update public.self_host_apps")) { updateSql = sql; updateParams = params; }
      return { rows: [], rowCount: 1 };
    },
  };
  await writeDockerFacts(fakeClient, { id: "app-stale" }, {
    docker_registry: "docker_hub",
    docker_pull_count: 5000,
    docker_star_count: 10,
    docker_arches: ["amd64"],
    docker_image_size_mb: 50,
    docker_image_updated_at: null,
  }, "2026-12-14T04:00:00Z", false);
  assert.ok(baselineSql.includes("interval '35 days'"));
  assert.ok(baselineSql.includes("interval '25 days'"));
  assert.ok(updateSql.includes("case when $3 is not null then $4 else docker_pull_gain_30d end"));
  assert.equal(updateParams[3], null);
});

test("Fix 5: bounded HTTP readers reject responses exceeding byte limits", async () => {
  const bigHeaderResp = new Response("{}", { headers: { "content-length": "9999" } });
  await assert.rejects(() => readBoundedJson(bigHeaderResp, 100), /exceeded limit/);

  const streamResp = new Response("a".repeat(250));
  await assert.rejects(() => readBoundedText(streamResp, 100), /exceeded limit/);

  const okResp = new Response(JSON.stringify({ ok: true }));
  assert.deepEqual(await readBoundedJson(okResp, 100), { ok: true });
});

test("Fix 6: GitHub 403 too-large-contributors does not trip rate-limit stop when quota remains", async () => {
  const repos = [
    { id: "gp-linux", owner: "torvalds", repo: "linux", stars: 200000 },
    { id: "gp-immich", owner: "immich-app", repo: "immich", stars: 100000 },
  ];
  const fakeClient = {
    async query(sql) {
      if (sql.includes("from pg_attribute")) return { rows: [{ available: true }] };
      if (sql.includes("from public.github_projects gp")) return { rows: repos };
      return { rows: [], rowCount: 1 };
    },
  };
  const report = await refreshGithubActivity(fakeClient, { concurrency: 1, apply: true }, {
    token: "test-token",
    fetchImpl: async (url) => {
      const s = String(url);
      if (s.includes("commit_activity")) {
        return Response.json([{ week: 1700000000, total: 5, days: [1, 1, 1, 1, 1, 0, 0] }], {
          status: 200,
          headers: { "x-ratelimit-remaining": "3900" },
        });
      }
      if (s.includes("torvalds/linux/contributors")) {
        return Response.json(
          { message: "The history or contributor list is too large to list contributors for this repository via the API." },
          { status: 403, headers: { "x-ratelimit-remaining": "3899" } },
        );
      }
      return Response.json([{}], {
        status: 200,
        headers: { link: '<https://api.github.com/repos/immich-app/immich/contributors?per_page=1&page=460>; rel="last"', "x-ratelimit-remaining": "3898" },
      });
    },
  });
  assert.equal(report.stopped_for_rate_limit, false);
  assert.equal(report.refreshed, 2);
  assert.equal(report.failed, 0);
});

test("Fix 7: refreshGithub halves a GraphQL batch on HTTP 502 HTML timeout instead of failing every repo", async (t) => {
  const prev = process.env.GITHUB_TOKEN;
  process.env.GITHUB_TOKEN = "test-token";
  t.after(() => {
    if (prev === undefined) delete process.env.GITHUB_TOKEN;
    else process.env.GITHUB_TOKEN = prev;
  });

  let callCount = 0;
  t.mock.method(globalThis, "fetch", async (_url, opts) => {
    callCount += 1;
    const body = JSON.parse(opts.body);
    if (body.query.includes("repo1:")) {
      return new Response("<html><body>502 Bad Gateway</body></html>", { status: 502 });
    }
    const match = body.query.match(/name:\s*"([^"]+)"/);
    return Response.json({
      data: { repo0: { nameWithOwner: `acme/${match[1]}`, stargazerCount: 42 } },
    });
  });

  const client = {
    async query(sql) {
      if (sql.includes("from pg_attribute")) return { rows: [{ available: true, extended_telemetry: true, star_history_extra: true }] };
      if (sql.includes("to_regclass('public.github_project_star_history')")) return { rows: [{ available: true }] };
      if (sql.includes("with memberships as")) {
        return {
          rows: [
            { slug: "one", source_code_url: "https://github.com/acme/one" },
            { slug: "two", source_code_url: "https://github.com/acme/two" },
          ],
        };
      }
      return { rows: [{ id: "proj-1" }], rowCount: 1 };
    },
  };

  const report = await refreshGithub(client, { "batch-size": 40 });
  assert.equal(report.refreshed, 2);
  assert.equal(report.failed, 0);
  assert.ok(callCount >= 3, "should split the failed 2-repo batch into single-repo retries");
});
