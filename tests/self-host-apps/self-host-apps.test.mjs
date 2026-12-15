import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  buildHeatmapCells,
  buildLanguageBreakdown,
  computeIssueCloseRate,
  computeReleaseCadenceLabel,
  computeSeriesDelta30d,
  formatCompactCount,
  formatMonthYear,
  formatRepoSizeKb,
  formatShortUtcDate,
  formatSignedCompactDelta,
  formatTrendTickValue,
  formatUtcMediumDate,
  parseCatalogVersions,
  parseCommitActivity,
  parseFundingLinks,
  parseRecentReleases,
  resolveAllReleasesUrl,
  resolveExactReleaseUrl,
  selectSimilarApps,
} from "../../lib/self-host-apps/activity-helpers.ts";
import {
  computeRamCategoryBenchmark,
  formatArchCompatibilityNote,
  formatAuthMethods,
  formatDockerPullCommand,
  formatDockerRegistryInfo,
  formatDockerRegistryLabel,
  formatGpuSupport,
  formatImageSizeMb,
  formatStorageRange,
  formatSurfacesList,
  hasCatalogGpuPermission,
  normalizeDockerArches,
} from "../../lib/self-host-apps/hosting-helpers.ts";
import {
  cleanDockerImageRef,
  installMethodIconSrc,
  normalizeInstallOptions,
} from "../../lib/self-host-apps/install-options.ts";
import {
  CATEGORY_RECOMMENDED_PICKS,
  CORE_STAPLE_PICKS,
  EXTENDED_CATEGORY_PICKS,
  getCategoryRecommendedPickIndex,
  getRecommendedPickInfo,
  hasCategoryRecommendedPicks,
  RECOMMENDED_SELF_HOST_PICKS,
  STANDOUT_GEM_PICKS,
} from "../../lib/self-host-apps/picks.ts";
import { selfHostAppCategories } from "../../scripts/self-host-apps/lib/categories.mjs";
import {
  buildSelfHostCategoryDestination,
  buildSelfHostSearchQuery,
  computeRecommendedScore,
  countActiveFilters,
  defaultSelfHostAppsSearchParams,
  formatCategoryInSentence,
  formatCategoryName,
  formatDatabaseSummary,
  formatDevelopmentSummary,
  formatInstallSummary,
  formatLatestReleaseSummary,
  formatLicenseFooter,
  formatRamRange,
  formatStars,
  INSTALL_METHOD_CATALOG,
  parseBrowserSearchParams,
  parseSelfHostAppsSearchParams,
  resolveSelfHostFilterTarget,
  SelfHostAppsSearchInputError,
  selectSelfHostApps,
} from "../../lib/self-host-apps/search.ts";

const REF_DATE = "2026-12-12T00:00:00.000Z";

const FIXTURES = [
  {
    slug: "immich",
    name: "Immich",
    summary: "Self-hosted photo and video backup solution.",
    iconUrl: "https://example.com/immich.png",
    categories: [{ slug: "photos", name: "Photos & Media" }],
    sourceCodeUrl: "https://github.com/immich-app/immich",
    sourceCodeHost: "github",
    stars: 121204,
    maintenanceStatus: "active",
    lastCommitAt: "2026-12-10T00:00:00.000Z",
    releaseVersion: "v3.4.2",
    releasePublishedAt: "2026-11-18T00:00:00.000Z",
    ramMinMb: 6144,
    ramMaxMb: 8192,
    storageProfile: "high",
    storageMinGb: 100,
    storageMaxGb: 500,
    requiresDatabase: true,
    databaseTypes: ["postgresql"],
    dockerSupport: "official",
    composeSupport: true,
    installMethods: ["docker", "compose", "unraid"],
    licenseId: "agpl-3-0",
    licenseLabel: "AGPL-3.0",
    sourceModel: "open_source",
    surfaces: ["web", "mobile"],
    popularityScore: 99,
    publisherName: "Immich",
  },
  {
    slug: "vaultwarden",
    name: "Vaultwarden",
    summary: "Lightweight Rust Bitwarden server API.",
    iconUrl: "https://example.com/vw.png",
    categories: [{ slug: "passwords", name: "Passwords & Secrets" }],
    sourceCodeUrl: "https://github.com/dani-garcia/vaultwarden",
    sourceCodeHost: "github",
    stars: 51200,
    maintenanceStatus: "active",
    lastCommitAt: "2026-12-07T00:00:00.000Z",
    releaseVersion: "v1.34.1",
    releasePublishedAt: "2026-10-29T00:00:00.000Z",
    ramMinMb: 128,
    ramMaxMb: 256,
    storageProfile: "tiny",
    storageMinGb: 0.2,
    storageMaxGb: 1,
    requiresDatabase: false,
    databaseTypes: ["sqlite"],
    dockerSupport: "official",
    composeSupport: true,
    installMethods: ["docker", "truenas_scale", "umbrel"],
    licenseId: "gpl-3-0",
    licenseLabel: "GPL-3.0",
    sourceModel: "open_source",
    surfaces: ["web", "mobile"],
    popularityScore: 95,
    publisherName: "Daniel Garcia",
  },
  {
    slug: "n8n",
    name: "n8n",
    summary: "Workflow automation tool with 400+ integrations.",
    iconUrl: null,
    categories: [{ slug: "automation", name: "Automation" }],
    sourceCodeUrl: "https://github.com/n8n-io/n8n",
    sourceCodeHost: "github",
    stars: 148000,
    maintenanceStatus: "active",
    lastCommitAt: "2026-12-11T00:00:00.000Z",
    releaseVersion: "v1.91.2",
    releasePublishedAt: "2026-12-08T00:00:00.000Z",
    ramMinMb: 1024,
    ramMaxMb: 2048,
    storageProfile: "low",
    storageMinGb: 2,
    storageMaxGb: 10,
    requiresDatabase: false,
    databaseTypes: ["sqlite", "postgresql"],
    dockerSupport: "official",
    composeSupport: true,
    installMethods: ["docker", "compose", "unraid"],
    licenseId: "sustainable-use",
    licenseLabel: "Sustainable Use License",
    sourceModel: "source_available",
    surfaces: ["web"],
    popularityScore: 97,
    publisherName: "n8n GmbH",
  },
  {
    slug: "shaarli-legacy",
    name: "Shaarli Legacy",
    summary: "Minimal file-based bookmarking server.",
    iconUrl: null,
    categories: [{ slug: "bookmarks", name: "Bookmarks" }],
    sourceCodeUrl: "https://github.com/example/shaarli-legacy",
    sourceCodeHost: "github",
    stars: 2400,
    maintenanceStatus: "archived",
    lastCommitAt: "2024-06-01T00:00:00.000Z",
    releaseVersion: "v0.12.1",
    releasePublishedAt: "2024-01-10T00:00:00.000Z",
    ramMinMb: 128,
    ramMaxMb: 256,
    storageProfile: "tiny",
    storageMinGb: 0.1,
    storageMaxGb: 0.5,
    requiresDatabase: false,
    databaseTypes: [],
    dockerSupport: "community",
    composeSupport: false,
    installMethods: ["docker", "yunohost"],
    licenseId: "zlib",
    licenseLabel: "Zlib",
    sourceModel: "open_source",
    surfaces: ["web"],
    popularityScore: 40,
    publisherName: null,
  },
];

test("selectSelfHostApps filters by query, RAM ceiling, license, install, archived, and signals", () => {
  const all = selectSelfHostApps(FIXTURES, defaultSelfHostAppsSearchParams(), REF_DATE);
  assert.equal(all.total, 4);
  assert.deepEqual(
    all.apps.map((a) => a.slug),
    ["immich", "vaultwarden", "n8n", "shaarli-legacy"],
  );

  const under512 = selectSelfHostApps(
    FIXTURES,
    { ...defaultSelfHostAppsSearchParams(), ram: "under-512mb", hideArchived: true },
    REF_DATE,
  );
  assert.deepEqual(
    under512.apps.map((a) => a.slug),
    ["vaultwarden"],
  );

  const agpl = selectSelfHostApps(
    FIXTURES,
    { ...defaultSelfHostAppsSearchParams(), license: ["agpl-3-0"] },
    REF_DATE,
  );
  assert.deepEqual(
    agpl.apps.map((a) => a.slug),
    ["immich"],
  );

  const unraid = selectSelfHostApps(
    FIXTURES,
    { ...defaultSelfHostAppsSearchParams(), install: ["unraid"], sort: "stars" },
    REF_DATE,
  );
  assert.deepEqual(
    unraid.apps.map((a) => a.slug),
    ["n8n", "immich"],
  );

  const noDbMobile = selectSelfHostApps(
    FIXTURES,
    { ...defaultSelfHostAppsSearchParams(), signal: ["no-db", "mobile"] },
    REF_DATE,
  );
  assert.deepEqual(
    noDbMobile.apps.map((a) => a.slug),
    ["vaultwarden"],
  );

  const lowestRam = selectSelfHostApps(
    FIXTURES,
    { ...defaultSelfHostAppsSearchParams(), sort: "lowest-ram" },
    REF_DATE,
  );
  assert.equal(lowestRam.apps[0]?.slug, "vaultwarden");
  assert.equal(lowestRam.apps[3]?.slug, "immich");

  const updated = selectSelfHostApps(
    FIXTURES,
    { ...defaultSelfHostAppsSearchParams(), sort: "updated" },
    REF_DATE,
  );
  assert.equal(updated.apps[0]?.slug, "n8n");
});

test("parseSelfHostAppsSearchParams rejects invalid inputs and accepts legacy aliases", () => {
  assert.throws(
    () => parseSelfHostAppsSearchParams(new URLSearchParams("unknown=1")),
    SelfHostAppsSearchInputError,
  );
  assert.throws(
    () => parseSelfHostAppsSearchParams(new URLSearchParams("page=0")),
    SelfHostAppsSearchInputError,
  );
  assert.throws(
    () => parseSelfHostAppsSearchParams(new URLSearchParams("sort=bogus")),
    SelfHostAppsSearchInputError,
  );

  const legacy = parseSelfHostAppsSearchParams(
    new URLSearchParams("ram=under+1gb&sort=healthy&license=agpl-3-0&hideArchived=1"),
  );
  assert.equal(legacy.ram, "under-1gb");
  assert.equal(legacy.sort, "updated");
  assert.deepEqual(legacy.license, ["agpl-3-0"]);
  assert.equal(legacy.hideArchived, true);

  const legacyPopular = parseSelfHostAppsSearchParams(new URLSearchParams("sort=popular"));
  assert.equal(legacyPopular.sort, "recommended");
  assert.equal(buildSelfHostSearchQuery(legacyPopular), "");
});

test("computeRecommendedScore blends staples, standout gems, and trending apps while keeping stale separate from archived", () => {
  assert.equal(new Set(RECOMMENDED_SELF_HOST_PICKS).size, RECOMMENDED_SELF_HOST_PICKS.length);
  assert.equal(
    RECOMMENDED_SELF_HOST_PICKS.length,
    CORE_STAPLE_PICKS.length + STANDOUT_GEM_PICKS.length + EXTENDED_CATEGORY_PICKS.length,
  );
  assert.equal(getRecommendedPickInfo("immich")?.tier, "staple");
  assert.equal(getRecommendedPickInfo("beszel")?.tier, "gem");
  assert.equal(getRecommendedPickInfo("forgejo")?.tier, "extended");
  assert.equal(getRecommendedPickInfo("not-a-curated-pick"), null);

  const archivedPick = { ...FIXTURES[0], maintenanceStatus: "archived" };
  const stalePick = { ...FIXTURES[0], maintenanceStatus: "stale" };
  const normalActive = {
    ...FIXTURES[1],
    slug: "custom-fresh-app",
    name: "Custom Fresh App",
    stars: 3500,
    starsGain30d: 0,
    repoCreatedAt: "2020-01-01T00:00:00.000Z",
  };
  const gemActive = {
    ...normalActive,
    slug: "beszel",
    name: "Beszel",
    stars: 28000,
    starsGain30d: null,
    repoCreatedAt: "2025-07-01T00:00:00.000Z",
  };
  const trendingApp = {
    ...normalActive,
    slug: "trending-app",
    name: "Trending App",
    starsGain30d: 1800,
  };
  const viralOrganic = {
    ...normalActive,
    slug: "viral-organic-app",
    name: "Viral Organic App",
    stars: 250000,
    starsGain30d: 4000,
  };
  const velocityRising = {
    ...normalActive,
    slug: "rising-app",
    name: "Rising App",
    stars: 6000,
    starsGain30d: null,
    repoCreatedAt: "2026-06-01T00:00:00.000Z",
  };
  const measuredFlatNewRepo = {
    ...velocityRising,
    slug: "flat-new-app",
    name: "Flat New App",
    starsGain30d: 0,
  };
  const measuredFlatOldRepo = {
    ...measuredFlatNewRepo,
    slug: "flat-old-app",
    name: "Flat Old App",
    repoCreatedAt: "2020-01-01T00:00:00.000Z",
  };

  assert.ok(computeRecommendedScore(archivedPick, REF_DATE) < 0);
  // Stale stays stale (positive score, far above archived, still lower than active peer)
  assert.ok(computeRecommendedScore(stalePick, REF_DATE) > 0);
  assert.ok(
    computeRecommendedScore(FIXTURES[0], REF_DATE) > computeRecommendedScore(stalePick, REF_DATE),
  );
  assert.ok(
    computeRecommendedScore(stalePick, REF_DATE) > computeRecommendedScore(archivedPick, REF_DATE),
  );
  assert.deepEqual(formatDevelopmentSummary(stalePick, REF_DATE), {
    tone: "warning",
    text: "Stale · 2d ago",
  });
  // hideArchived hides archived only, never stale
  const hideArchivedRes = selectSelfHostApps(
    [stalePick, archivedPick],
    { ...defaultSelfHostAppsSearchParams(), hideArchived: true },
    REF_DATE,
  );
  assert.deepEqual(
    hideArchivedRes.apps.map((a) => a.slug),
    ["immich"],
  );

  // Standout gems and viral organic apps compete in the same range as staples
  assert.ok(computeRecommendedScore(gemActive, REF_DATE) > computeRecommendedScore(normalActive, REF_DATE));
  assert.ok(
    Math.abs(computeRecommendedScore(gemActive, REF_DATE) - computeRecommendedScore(FIXTURES[0], REF_DATE)) < 25,
  );
  assert.ok(computeRecommendedScore(viralOrganic, REF_DATE) > computeRecommendedScore(FIXTURES[2], REF_DATE));
  assert.ok(
    computeRecommendedScore(trendingApp, REF_DATE) > computeRecommendedScore(normalActive, REF_DATE),
  );
  assert.ok(
    computeRecommendedScore(velocityRising, REF_DATE) >
      computeRecommendedScore(normalActive, REF_DATE),
  );
  // Real measured 0 gain must NOT fall back to the newer-repo velocity proxy
  assert.equal(
    computeRecommendedScore(measuredFlatNewRepo, REF_DATE),
    computeRecommendedScore(measuredFlatOldRepo, REF_DATE),
  );

  // Exact search match still beats curated rank when searching
  const searchRes = selectSelfHostApps(
    [FIXTURES[0], normalActive],
    { ...defaultSelfHostAppsSearchParams(), q: "Custom Fresh App" },
    REF_DATE,
  );
  assert.equal(searchRes.apps[0]?.slug, "custom-fresh-app");
});

test("CATEGORY_RECOMMENDED_PICKS covers every category and ranks category anchors ahead of unrelated global staples", () => {
  for (const cat of selfHostAppCategories) {
    assert.ok(hasCategoryRecommendedPicks(cat.slug), `missing category picks for ${cat.slug}`);
    const list = CATEGORY_RECOMMENDED_PICKS[cat.slug];
    assert.ok(list.length >= 10 && list.length <= 12, `${cat.slug} expected 10-12 picks`);
    assert.equal(new Set(list).size, list.length, `${cat.slug} has duplicate picks`);
  }

  assert.equal(getCategoryRecommendedPickIndex("analytics", "umami"), 0);
  assert.equal(getCategoryRecommendedPickIndex("storage-backup", "kopia"), 0);
  assert.equal(getCategoryRecommendedPickIndex("storage-backup", "immich"), null);

  const kopia = {
    ...FIXTURES[1],
    slug: "kopia",
    name: "Kopia",
    stars: 8500,
    categories: [{ slug: "storage-backup", name: "Storage & backup" }],
  };
  const immichBackup = {
    ...FIXTURES[0],
    categories: [{ slug: "storage-backup", name: "Storage & backup" }],
  };
  const archivedKopia = { ...kopia, maintenanceStatus: "archived" };

  // Inside storage-backup, category #1 pick Kopia outranks global staple Immich
  assert.ok(
    computeRecommendedScore(kopia, REF_DATE, "storage-backup") >
      computeRecommendedScore(immichBackup, REF_DATE, "storage-backup"),
  );
  // Archived category pick still sinks below zero
  assert.ok(computeRecommendedScore(archivedKopia, REF_DATE, "storage-backup") < 0);
});

test("selectSelfHostApps caps dominant primary categories on unfiltered Recommended pages without dropping items", () => {
  const catalog = [];
  // 8 high-scoring AI apps that would otherwise fill the top of Page 1
  for (let i = 1; i <= 8; i++) {
    catalog.push({
      ...FIXTURES[1],
      slug: `ai-riser-${i}`,
      name: `AI Riser ${i}`,
      categories: [{ slug: "ai-ml", name: "AI & ML" }],
      stars: 200000 - i * 1000,
      starsGain30d: 3000 - i * 100,
    });
  }
  // 44 active apps across 22 other categories (2 each) so Pages 1 and 2 can each diversify cleanly
  for (let i = 1; i <= 44; i++) {
    const catIdx = Math.ceil(i / 2);
    catalog.push({
      ...FIXTURES[1],
      slug: `cat-${catIdx}-app-${i}`,
      name: `Cat ${catIdx} App ${i}`,
      categories: [{ slug: `cat-${catIdx}`, name: `Category ${catIdx}` }],
      stars: 50000 - i * 500,
      starsGain30d: 500,
    });
  }
  // 1 archived app in its own unique category: must NEVER be promoted ahead of active apps
  catalog.push({
    ...FIXTURES[3],
    slug: "archived-unique-cat",
    name: "Archived Unique",
    categories: [{ slug: "unique-archived-cat", name: "Unique Archived" }],
  });

  const page1 = selectSelfHostApps(catalog, { ...defaultSelfHostAppsSearchParams(), page: 1 }, REF_DATE);
  const page2 = selectSelfHostApps(catalog, { ...defaultSelfHostAppsSearchParams(), page: 2 }, REF_DATE);
  const page3 = selectSelfHostApps(catalog, { ...defaultSelfHostAppsSearchParams(), page: 3 }, REF_DATE);

  assert.equal(page1.total, 53);
  assert.equal(page1.apps.length, 24);
  assert.equal(page2.apps.length, 24);
  assert.equal(page3.apps.length, 5);

  const page1AiCount = page1.apps.filter((a) => a.categories[0]?.slug === "ai-ml").length;
  const page2AiCount = page2.apps.filter((a) => a.categories[0]?.slug === "ai-ml").length;
  assert.equal(page1AiCount, 2);
  assert.equal(page2AiCount, 2);

  // Archived app stays dead last on page 3, never promoted onto page 1 or 2
  assert.ok(!page1.apps.some((a) => a.slug === "archived-unique-cat"));
  assert.ok(!page2.apps.some((a) => a.slug === "archived-unique-cat"));
  assert.equal(page3.apps.at(-1)?.slug, "archived-unique-cat");

  // Every slug appears exactly once across pages
  const combined = [...page1.apps, ...page2.apps, ...page3.apps].map((a) => a.slug);
  assert.equal(combined.length, 53);
  assert.equal(new Set(combined).size, 53);

  // Non-recommended sorts (e.g. stars) and category-filtered views keep strict order
  const byStars = selectSelfHostApps(
    catalog,
    { ...defaultSelfHostAppsSearchParams(), sort: "stars", page: 1 },
    REF_DATE,
  );
  assert.equal(byStars.apps.slice(0, 8).filter((a) => a.categories[0]?.slug === "ai-ml").length, 8);

  const aiOnly = selectSelfHostApps(
    catalog,
    { ...defaultSelfHostAppsSearchParams(), category: ["ai-ml"], page: 1 },
    REF_DATE,
  );
  assert.equal(aiOnly.apps.length, 8);
});

test("parseBrowserSearchParams drops unknown tracking params and enforces locked category", () => {
  const parsed = parseBrowserSearchParams(
    new URLSearchParams("utm_source=x&category=automation&ram=1-2gb&page=2"),
    "photos",
  );
  assert.deepEqual(parsed.category, ["photos"]);
  assert.equal(parsed.ram, "1-2gb");
  assert.equal(parsed.page, 2);
  assert.equal(countActiveFilters(parsed, "photos"), 1);
  assert.equal(
    buildSelfHostSearchQuery(parsed, { lockedCategory: "photos", includeLockedCategory: false }),
    "ram=1-2gb&page=2",
  );
  assert.equal(
    buildSelfHostSearchQuery(parsed, { lockedCategory: "photos", includeLockedCategory: true }),
    "category=photos&ram=1-2gb&page=2",
  );
  const dropped = parseBrowserSearchParams(
    new URLSearchParams("category=stale-slug&category=photos&ram=1-2gb"),
    undefined,
    new Set(["photos", "automation"]),
  );
  assert.deepEqual(dropped.category, ["photos"]);
  assert.equal(dropped.ram, "1-2gb");
});

test("buildSelfHostCategoryDestination routes published categories to category pages and preserves active filters", () => {
  const published = new Set(["ai-ml", "automation", "photos"]);
  const filtered = {
    ...defaultSelfHostAppsSearchParams(),
    q: "docker",
    sort: "stars",
    ram: "under-1gb",
    install: ["docker"],
    page: 3,
  };

  // Picking a published category from /self-host-apps routes to its category page and resets page to 1
  assert.equal(
    buildSelfHostCategoryDestination("ai-ml", filtered, published),
    "/self-host-apps/categories/ai-ml?q=docker&sort=stars&install=docker&ram=under-1gb",
  );

  // Canonicalizing an incoming /self-host-apps?category=ai-ml&page=3 link can preserve page
  assert.equal(
    buildSelfHostCategoryDestination("ai-ml", { ...filtered, category: ["ai-ml"] }, published, {
      preservePage: true,
    }),
    "/self-host-apps/categories/ai-ml?q=docker&sort=stars&install=docker&ram=under-1gb&page=3",
  );

  // Switching from one category page to another replaces the path without duplicating ?category=
  assert.equal(
    buildSelfHostCategoryDestination(
      "automation",
      { ...filtered, category: ["ai-ml"] },
      published,
    ),
    "/self-host-apps/categories/automation?q=docker&sort=stars&install=docker&ram=under-1gb",
  );

  // Selecting All categories returns to /self-host-apps with other filters preserved
  assert.equal(
    buildSelfHostCategoryDestination("", { ...filtered, category: ["ai-ml"] }, published),
    "/self-host-apps?q=docker&sort=stars&install=docker&ram=under-1gb",
  );
  assert.equal(
    buildSelfHostCategoryDestination("", defaultSelfHostAppsSearchParams("ai-ml"), published),
    "/self-host-apps",
  );

  // Unpublished categories safely stay on /self-host-apps?category=... instead of 404ing
  assert.equal(
    buildSelfHostCategoryDestination("brand-new-unpublished", filtered, published),
    "/self-host-apps?q=docker&sort=stars&category=brand-new-unpublished&install=docker&ram=under-1gb",
  );

  // Malformed category slugs fall back cleanly to /self-host-apps without injecting invalid params
  assert.equal(
    buildSelfHostCategoryDestination("../evil", defaultSelfHostAppsSearchParams(), published),
    "/self-host-apps",
  );
});

test("resolveSelfHostFilterTarget routes single published category to category page and multiple categories to /self-host-apps", () => {
  const published = new Set(["ai-ml", "automation", "photos"]);
  const base = {
    ...defaultSelfHostAppsSearchParams(),
    ram: "under-1gb",
    install: ["docker"],
    page: 2,
  };

  // 1 published category + extra filters -> category page with extra filters and page reset to 1
  assert.deepEqual(
    resolveSelfHostFilterTarget({ ...base, category: ["ai-ml"] }, published),
    {
      pathname: "/self-host-apps/categories/ai-ml",
      url: "/self-host-apps/categories/ai-ml?install=docker&ram=under-1gb",
      targetLockedCategory: "ai-ml",
    },
  );

  // 2+ categories + extra filters -> main /self-host-apps route with multi-category query
  assert.deepEqual(
    resolveSelfHostFilterTarget({ ...base, category: ["automation", "ai-ml"] }, published),
    {
      pathname: "/self-host-apps",
      url: "/self-host-apps?category=ai-ml&category=automation&install=docker&ram=under-1gb",
      targetLockedCategory: undefined,
    },
  );

  // 0 categories + extra filters -> main /self-host-apps route
  assert.deepEqual(
    resolveSelfHostFilterTarget({ ...base, category: [] }, published),
    {
      pathname: "/self-host-apps",
      url: "/self-host-apps?install=docker&ram=under-1gb",
      targetLockedCategory: undefined,
    },
  );

  // Duplicate entries of the same published category deduplicate to 1 -> category page
  assert.deepEqual(
    resolveSelfHostFilterTarget({ ...base, category: ["ai-ml", "ai-ml"] }, published),
    {
      pathname: "/self-host-apps/categories/ai-ml",
      url: "/self-host-apps/categories/ai-ml?install=docker&ram=under-1gb",
      targetLockedCategory: "ai-ml",
    },
  );

  // Single unpublished category stays on /self-host-apps without 404ing
  assert.deepEqual(
    resolveSelfHostFilterTarget({ ...base, category: ["unpub"] }, published),
    {
      pathname: "/self-host-apps",
      url: "/self-host-apps?category=unpub&install=docker&ram=under-1gb",
      targetLockedCategory: undefined,
    },
  );
});

test("display formatters produce concise labels without em-dashes or en-dashes", () => {
  assert.equal(formatStars(1_000_000), "1M");
  assert.equal(formatStars(121204), "121k");
  assert.equal(formatStars(2400), "2.4k");
  assert.equal(formatStars(840), "840");
  assert.equal(formatStars(null), null);

  assert.equal(formatRamRange(128, 256), "<256 MB RAM");
  assert.equal(formatRamRange(6144, 8192), "6-8 GB RAM");
  assert.equal(formatRamRange(512, 1024), "512 MB-1 GB RAM");

  assert.equal(formatDatabaseSummary(false, ["sqlite"]), "Built-in SQLite");
  assert.equal(formatDatabaseSummary(false, []), "None needed");
  assert.equal(formatDatabaseSummary(true, ["postgresql"]), "PostgreSQL");

  assert.equal(formatCategoryName("ai & ml"), "AI & ML");
  assert.equal(formatCategoryName("analytics & bi"), "Analytics & BI");
  assert.equal(formatCategoryName("docker & paas"), "Docker & PaaS");
  assert.equal(formatCategoryName("git & code hosting"), "Git & code hosting");
  assert.equal(formatCategoryName("media automation"), "Media automation");
  assert.equal(formatCategoryName("rss & feeds"), "RSS & feeds");
  assert.equal(formatCategoryName("vpn & tunnels"), "VPN & tunnels");
  assert.equal(formatCategoryName("home automation & iot"), "Home automation & IoT");
  assert.equal(formatCategoryName("documents & pdfs"), "Documents & PDFs");
  assert.equal(formatCategoryName("networking & dns"), "Networking & DNS");
  assert.equal(formatCategoryInSentence("AI & ML"), "AI & ML");
  assert.equal(formatCategoryInSentence("Analytics & BI"), "analytics & BI");
  assert.equal(formatCategoryInSentence("Docker & PaaS"), "Docker & PaaS");
  assert.equal(formatCategoryInSentence("Git & code hosting"), "Git & code hosting");
  assert.equal(formatCategoryInSentence("RSS & feeds"), "RSS & feeds");
  assert.equal(formatCategoryInSentence("VPN & tunnels"), "VPN & tunnels");
  assert.equal(formatCategoryInSentence("Automation"), "automation");

  assert.equal(formatInstallSummary(["unraid", "compose", "docker"], "official", true), "Docker · Compose · Unraid");
  assert.deepEqual(formatDevelopmentSummary(FIXTURES[0], REF_DATE), {
    tone: "success",
    text: "Active · 2d ago",
  });
  assert.deepEqual(formatDevelopmentSummary(FIXTURES[3], REF_DATE), {
    tone: "danger",
    text: "Archived · 2y ago",
  });
  assert.equal(formatLatestReleaseSummary(FIXTURES[0], REF_DATE), "v3.4.2 · Nov 18");
  assert.equal(formatLatestReleaseSummary(FIXTURES[3], REF_DATE), "v0.12.1 · 2024");

  assert.deepEqual(formatLicenseFooter("agpl-3-0", "AGPL-3.0", "open_source"), {
    label: "AGPL-3.0",
    note: null,
    isWarning: false,
  });
  assert.deepEqual(
    formatLicenseFooter("sustainable-use", "Sustainable Use License", "source_available"),
    {
      label: "Sustainable Use",
      note: "Source-available",
      isWarning: true,
    },
  );
  assert.deepEqual(
    formatLicenseFooter(
      null,
      "PolyForm Shield License 1.0.0 for autogpt_platform; MIT for other repository components",
      "source_available",
    ),
    {
      label: "PolyForm Shield",
      note: "Source-available",
      isWarning: true,
    },
  );
  assert.deepEqual(
    formatLicenseFooter(
      null,
      "Mixed licensing: most files outside backend are MIT",
      "source_available",
    ),
    {
      label: "Mixed",
      note: "Source-available",
      isWarning: true,
    },
  );
});

test("install options deduplicate methods, clean digests, and map every catalog method to a bundled SVG", () => {
  assert.equal(
    cleanDockerImageRef(
      "vaultwarden/server:1.37.2@sha256:094b5689ed81549bd293418395c7cf495ae9d960fc2d4928cef2083ef913d912",
    ),
    "vaultwarden/server:1.37.2",
  );
  assert.equal(
    cleanDockerImageRef("ghcr.io/immich-app/immich-server:v3"),
    "ghcr.io/immich-app/immich-server:v3",
  );

  const normalized = normalizeInstallOptions(
    [
      {
        method: "compose",
        label: "Umbrel community Docker Compose",
        support_level: "community",
        url: "https://example.com/community-compose.yml",
        image: null,
      },
      {
        method: "compose",
        label: "Official Docker Compose setup",
        support_level: "official",
        url: "https://example.com/official-compose.yml",
        image: null,
      },
      {
        method: "umbrel",
        label: "Umbrel catalog",
        support_level: "community",
        url: "https://example.com/umbrel",
        image: null,
      },
    ],
    {
      composeUrl: null,
      dockerUrl: "https://hub.docker.com/r/acme/app",
      installDocsUrl: "https://example.com/install",
      dockerImage: "acme/app:1.0",
      dockerSupport: "official",
    },
  );

  assert.deepEqual(
    normalized.map((opt) => [opt.method, opt.label, opt.url]),
    [
      ["compose", "Docker Compose", "https://example.com/official-compose.yml"],
      ["docker", "Docker", "https://hub.docker.com/r/acme/app"],
      ["umbrel", "Umbrel", "https://example.com/umbrel"],
    ],
  );

  for (const [method] of INSTALL_METHOD_CATALOG) {
    const iconPath = path.join(process.cwd(), "public", installMethodIconSrc(method).slice(1));
    assert.ok(existsSync(iconPath), `Missing bundled SVG icon for ${method}: ${iconPath}`);
  }
});

test("hosting helpers compute category RAM benchmark, storage ranges, and catalog manifest signals", () => {
  assert.equal(formatStorageRange(0.5, 2), "512 MB - 2 GB");
  assert.equal(formatStorageRange(50, 500), "50 GB - 500 GB");
  assert.equal(formatStorageRange(2, 2), "2 GB");

  const peers = [
    { ramMinMb: 128, ramMaxMb: 256 },
    { ramMinMb: 256, ramMaxMb: 512 },
    { ramMinMb: 512, ramMaxMb: 512 },
    { ramMinMb: 1024, ramMaxMb: 2048 },
    { ramMinMb: 6144, ramMaxMb: 8192 },
  ];
  const heavy = computeRamCategoryBenchmark(peers[4], peers, "Photos & galleries");
  assert.ok(heavy);
  assert.equal(heavy.medianMb, 512);
  assert.match(heavy.summary, /^Heavier than \d+% in Photos & galleries$/);
  assert.ok(heavy.positionPercent >= 80);

  const light = computeRamCategoryBenchmark(peers[0], peers, "Photos & galleries");
  assert.ok(light);
  assert.match(light.summary, /^Lighter than \d+% in Photos & galleries$/);
  assert.equal(light.summaryBeforeCategory, "Lighter than 80% in ");
  assert.equal(light.summaryAfterCategory, "");
  assert.ok(light.positionPercent <= 20);

  assert.equal(
    hasCatalogGpuPermission([
      {
        source: "umbrel_apps",
        payload: {
          manifest: "id: immich\nport: 2283\npermissions:\n  - GPU\n",
        },
      },
    ]),
    true,
  );
  assert.equal(hasCatalogGpuPermission([{ source: "umbrel_apps", payload: { manifest: "port: 3000" } }]), false);

  assert.deepEqual(formatGpuSupport("optional"), { label: "Optional", tone: "accent" });
  assert.deepEqual(formatGpuSupport("required"), { label: "Required", tone: "warning" });
  assert.deepEqual(formatGpuSupport("none"), { label: "Not required", tone: "muted" });
  assert.equal(formatGpuSupport("unknown"), null);
  assert.equal(formatGpuSupport(null), null);

  assert.equal(formatAuthMethods(["2fa", "builtin", "passkeys"]), "Built-in · 2FA · Passkeys");
  assert.equal(formatAuthMethods(["oidc", "builtin"]), "Built-in · OIDC");
  assert.equal(formatAuthMethods(["none", "builtin"]), "Built-in");
  assert.equal(formatAuthMethods(["none"]), "None");
  assert.equal(formatAuthMethods([]), null);

  assert.deepEqual(normalizeDockerArches(["arm64", "amd64", "arm", "arm64"]), [
    "amd64",
    "arm64",
    "arm",
  ]);
  assert.equal(formatArchCompatibilityNote(["amd64", "arm64"]), "Raspberry Pi / ARM64 ready");
  assert.equal(formatArchCompatibilityNote(["amd64"]), "x86_64 only");
  assert.equal(formatArchCompatibilityNote([]), null);

  assert.equal(formatImageSizeMb(602), "602 MB");
  assert.equal(formatImageSizeMb(3225), "3.1 GB");
  assert.equal(formatImageSizeMb(null), null);

  assert.equal(formatDockerRegistryLabel("ghcr"), "GHCR");
  assert.equal(formatDockerRegistryLabel("docker_hub"), "Docker Hub");
  assert.equal(formatDockerRegistryLabel("other"), null);
  assert.match(formatDockerRegistryInfo("ghcr")?.description ?? "", /GitHub Container Registry/i);
  assert.equal(formatDockerPullCommand("mintplexlabs/anythingllm"), "docker pull mintplexlabs/anythingllm");
  assert.equal(formatDockerPullCommand("docker pull mintplexlabs/anythingllm"), "docker pull mintplexlabs/anythingllm");
  assert.equal(formatUtcMediumDate("2026-12-15T10:00:00Z"), "Dec 15, 2026");
  assert.equal(formatUtcMediumDate(null), null);

  assert.equal(formatSurfacesList(["web", "ios", "android", "desktop"]), "Web · iOS · Android · Desktop");
});

test("activity helpers parse releases, commit heatmaps, catalog freshness, funding, and metrics", () => {
  const releases = parseRecentReleases([
    {
      tag: "v1.1.0-b.1",
      name: "Beta 1",
      url: "https://github.com/acme/app/releases/tag/v1.1.0-b.1",
      published_at: "2026-12-10T00:00:00Z",
      is_prerelease: true,
    },
    {
      tag: "v1.0.2",
      name: "v1.0.2",
      url: "https://github.com/acme/app/releases/tag/v1.0.2",
      published_at: "2026-12-08T00:00:00Z",
      is_prerelease: false,
    },
    {
      tag: "v1.0.1",
      name: "v1.0.1",
      url: "https://github.com/acme/app/releases/tag/v1.0.1",
      published_at: "2026-11-24T00:00:00Z",
      is_prerelease: false,
    },
    {
      tag: "v1.0.1",
      name: "duplicate",
      url: "javascript:alert(1)",
      published_at: "2026-11-24T00:00:00Z",
      is_prerelease: false,
    },
  ]);
  assert.equal(releases.length, 3);
  assert.equal(releases[0]?.isPrerelease, true);
  assert.equal(computeReleaseCadenceLabel(releases), "Avg every 14d");

  const activity = parseCommitActivity({
    total_52w: 35,
    active_weeks_52w: 2,
    weeks: [
      { week: 1766275200, total: 10, days: [0, 2, 3, 5, 0, 0, 0] },
      { week: 1766880000, total: 25, days: [1, 4, 8, 12, 0, 0, 0] },
    ],
  });
  assert.ok(activity);
  assert.equal(activity.total52w, 35);
  const hm = buildHeatmapCells(activity);
  assert.equal(hm.cells.length, 14);
  assert.equal(hm.cells[0]?.level, 0);
  assert.equal(hm.cells[10]?.level, 4);

  const pkgs = parseCatalogVersions({
    casaos_apps: { version: "1.14.2", updated_at: "2026-12-13", behind_upstream: true },
    umbrel_apps: { version: "v1.21.0", updated_at: "2026-12-13", behind_upstream: false },
  });
  assert.deepEqual(
    pkgs.map((p) => [p.label, p.version, p.behindUpstream]),
    [
      ["Umbrel", "1.21.0", false],
      ["CasaOS", "1.14.2", true],
    ],
  );

  const funding = parseFundingLinks([
    { platform: "github", url: "https://github.com/acme" },
    { platform: "bad", url: "javascript:alert(1)" },
  ]);
  assert.deepEqual(funding, [{ platform: "github", url: "https://github.com/acme" }]);

  assert.equal(formatCompactCount(214_394_155), "214.4M");
  assert.equal(formatCompactCount(5_130), "5.1k");
  assert.equal(formatCompactCount(308), "308");
  assert.equal(computeIssueCloseRate(4119, 308), 93);
  assert.equal(formatRepoSizeKb(98047), "96 MB");
  assert.equal(formatMonthYear("2023-06-04T02:29:14Z"), "Jun 2023");

  assert.deepEqual(
    buildLanguageBreakdown([
      { name: "JavaScript", percent: 99.0 },
      { name: "CSS", percent: 0.7 },
      { name: "HTML", percent: 0.03 },
    ]),
    [
      { name: "JavaScript", percent: 99 },
      { name: "CSS", percent: 0.7 },
    ],
  );

  assert.equal(
    resolveAllReleasesUrl("https://github.com/acme/app", "github", null),
    "https://github.com/acme/app/releases",
  );
  assert.equal(
    resolveAllReleasesUrl("https://gitlab.com/acme/app", "gitlab", null),
    "https://gitlab.com/acme/app/-/releases",
  );
  assert.equal(
    resolveExactReleaseUrl({
      releaseVersion: "v1.0.2",
      recentReleases: releases,
      sourceCodeUrl: "https://github.com/acme/app",
      sourceCodeHost: "github",
      releaseUrl: "https://github.com/acme/app/releases",
    }),
    "https://github.com/acme/app/releases/tag/v1.0.2",
  );
  assert.equal(
    resolveExactReleaseUrl({
      releaseVersion: "1.0.2",
      recentReleases: releases,
      sourceCodeUrl: "https://github.com/acme/app",
      sourceCodeHost: "github",
      releaseUrl: null,
    }),
    "https://github.com/acme/app/releases/tag/v1.0.2",
  );
  assert.equal(
    resolveExactReleaseUrl({
      releaseVersion: "v2.5.0",
      recentReleases: [],
      sourceCodeUrl: "https://gitlab.com/acme/app",
      sourceCodeHost: "gitlab",
      releaseUrl: null,
    }),
    "https://gitlab.com/acme/app/-/releases/v2.5.0",
  );
  assert.equal(
    resolveExactReleaseUrl({
      releaseVersion: "v2.5.0",
      recentReleases: [],
      sourceCodeUrl: "https://github.com/acme/app",
      sourceCodeHost: "github",
      releaseUrl: null,
    }),
    "https://github.com/acme/app/releases/tag/v2.5.0",
  );

  // Trend history delta, date, and axis-tick helpers
  assert.equal(
    computeSeriesDelta30d([
      { recordedOn: "2026-12-10", value: 100 },
      { recordedOn: "2026-12-15", value: 130 },
    ]),
    null,
    "spans shorter than 7 days must not extrapolate 30d deltas",
  );
  assert.equal(
    computeSeriesDelta30d([
      { recordedOn: "2026-12-01", value: 1000 },
      { recordedOn: "2026-12-15", value: 1140 },
    ]),
    300,
  );
  assert.equal(
    computeSeriesDelta30d([
      { recordedOn: "2026-11-01", value: 500 },
      { recordedOn: "2026-11-15", value: 320 },
      { recordedOn: "2026-12-15", value: 308 },
    ]),
    -12,
    "negative open-issue deltas should use the earliest baseline inside the 7-35d window",
  );
  assert.equal(formatSignedCompactDelta(142), "+142 / 30d");
  assert.equal(formatSignedCompactDelta(-12), "-12 / 30d");
  assert.equal(formatSignedCompactDelta(1500, "closed / 30d"), "+1.5k closed / 30d");
  assert.equal(formatSignedCompactDelta(0), null);
  assert.equal(formatSignedCompactDelta(null), null);

  assert.equal(formatShortUtcDate("2026-12-04"), "Dec 4");
  assert.equal(formatShortUtcDate("2026-12-04", true), "Dec 4, 2026");

  assert.equal(formatTrendTickValue(0, 10_000_000, 100_000), "0");
  assert.equal(formatTrendTickValue(10_000_000, 10_000_000, 100_000), "10M");
  assert.equal(formatTrendTickValue(5_620_000, 5_650_000, 120_000), "5.62M");
  assert.equal(formatTrendTickValue(40_850, 40_890, 80), "40,850");
  assert.equal(formatTrendTickValue(40_850.5, 40_890, 80), "");
  assert.equal(formatTrendTickValue(45_000, 50_000, 8_000), "45k");
  assert.equal(formatTrendTickValue(308, 350, 42), "308");
  assert.equal(formatTrendTickValue(308.5, 350, 42), "");

  // Similar apps selection excludes self and archived apps, prefers shared primary category
  const similarFixtures = [
    ...FIXTURES,
    {
      ...FIXTURES[0],
      slug: "photoprism",
      name: "PhotoPrism",
      stars: 38000,
      popularityScore: 92,
      categories: [{ slug: "photos", name: "Photos & Media" }],
    },
    {
      ...FIXTURES[0],
      slug: "old-gallery",
      name: "Old Gallery",
      maintenanceStatus: "archived",
      stars: 90000,
      categories: [{ slug: "photos", name: "Photos & Media" }],
    },
  ];
  const similar = selectSimilarApps(
    { slug: "immich", categorySlugs: ["photos"] },
    similarFixtures,
    REF_DATE,
    6,
  );
  assert.deepEqual(
    similar.map((item) => item.slug),
    ["photoprism"],
  );
});

test("self-host apps UI and copy files contain zero em-dashes or en-dashes", () => {
  const files = [
    "lib/self-host-apps/picks.ts",
    "lib/self-host-apps/search.ts",
    "lib/self-host-apps/detail.ts",
    "lib/self-host-apps/hosting-helpers.ts",
    "lib/self-host-apps/activity-helpers.ts",
    "lib/self-host-apps/install-options.ts",
    "components/self-host-apps/app-card.tsx",
    "components/self-host-apps/app-header-card.tsx",
    "components/self-host-apps/app-hosting-details.tsx",
    "components/self-host-apps/app-activity-section.tsx",
    "components/self-host-apps/install-sidebar.tsx",
    "components/self-host-apps/category-grid.tsx",
    "components/self-host-apps/directory-browser.tsx",
    "app/(directories)/self-host-apps/copy.ts",
    "app/(directories)/self-host-apps/page.tsx",
    "app/(directories)/apps/[slug]/page.tsx",
    "app/(directories)/self-host-apps/categories/[category]/page.tsx",
  ];
  for (const rel of files) {
    const text = readFileSync(path.join(process.cwd(), rel), "utf8");
    assert.ok(!text.includes("\u2014"), `${rel} must not contain em-dash (U+2014)`);
    assert.ok(!text.includes("\u2013"), `${rel} must not contain en-dash (U+2013)`);
  }
});
