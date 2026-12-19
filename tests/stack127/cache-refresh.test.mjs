import assert from "node:assert/strict";
import test from "node:test";
import { resolveApiRefreshExpected } from "../../lib/cache-refresh-api.ts";
import { refreshTargets, selectRevalidationBatch } from "../../scripts/stack127/cache/refresh.mjs";
import { inspectOriginIndexing, verifyOriginContentRevision } from "../../scripts/stack127/cache/verify-origin-indexing.mjs";
import { targetsForEvents } from "../../scripts/stack127/cache/targets.mjs";

test("related catalog updates rebuild their shared tool sidebars once", () => {
  const catalogs = ["saas-tools", "dns-tools", "storage-tools"];
  const queued = catalogs.map(slug => ({ entity_type: "page", slug }));
  queued.splice(1, 0, { entity_type: "platform_fees", slug: "courses" });
  const batch = selectRevalidationBatch(queued);
  assert.deepEqual(batch.map(event => event.slug), catalogs);
  const targets = targetsForEvents(batch, catalogs, ["raid-calculator", "dns-lookup"]);
  assert.equal(targets.verifyPaths.filter(path => path === "/raid-calculator").length, 1);
  assert.equal(targets.verifyPaths.filter(path => path === "/").length, 1);
});

test("the oldest ready source determines a bounded refresh batch", () => {
  for (const [entity_type, limit] of [["page", 8], ["platform_fees", 20], ["ad_networks", 20]]) {
    const events = Array.from({ length: 40 }, (_, index) => ({ entity_type, slug: String(index) }));
    events.splice(2, 0, { entity_type: "launch_directories", slug: "launch-directories" });
    const batch = selectRevalidationBatch(events);
    assert.equal(batch.length, limit);
    assert.equal(batch[0].slug, "0");
    assert.equal(batch.at(-1).slug, String(limit - 1));
    assert.ok(batch.every(event => event.entity_type === entity_type));
  }
  assert.deepEqual(selectRevalidationBatch([]), []);
});

test("a changed app refreshes its facts, planner, license counts, and homepage", () => {
  const t = targetsForEvents([{ entity_type: "self_host_app", slug: "immich" }]);
  for (const path of ["/software-licenses-for-self-hosting", "/self-host-apps", "/self-hosted-app-resource-planner", "/api/self-host-apps/immich", "/api/resource-planner-app/immich", "/"]) assert.ok(t.paths.includes(path), path);
  assert.ok(t.nextTags.includes("stack127-self-host-app:immich"));
  assert.ok(t.verifyPaths.includes("/api/self-host-apps/immich"));
});

test("shared GitHub facts refresh self-host catalogs and all cached app details", () => {
  const t = targetsForEvents([{ entity_type: "self_host_catalog", slug: "all" }]);
  assert.ok(t.paths.includes("/self-host-apps"));
  assert.ok(t.nextTags.includes("stack127-self-host-apps"));
  assert.ok(t.nextTags.includes("stack127-self-host-details"));
  assert.ok(t.edgeTags.includes("self-host-detail"));
});

test("unpublishing the planner also removes cached search and detail API responses", () => {
  const targets = targetsForEvents([{ entity_type: "page", slug: "self-hosted-app-resource-planner" }]);
  assert.ok(targets.paths.includes("/api/resource-planner-index"));
  assert.ok(targets.edgeTags.includes("page:api:resource-planner-index"));
  assert.ok(targets.edgeTags.includes("self-host-detail"));
});

test("Cloudflare is cleared only after the origin has verified fresh content", async () => {
  const calls = [];
  await refreshTargets({ verifyPaths: ["/about"], edgeTags: ["page:about"] }, {
    invalidate: async () => calls.push("invalidate"),
    rebuild: async () => { calls.push("verify"); return [{ path: "/about", revision: "new" }]; },
    purge: async () => calls.push("purge"),
    warm: async () => calls.push("warm"),
  });
  assert.deepEqual(calls, ["invalidate", "verify", "purge", "warm"]);
});

test("stale origin content leaves Cloudflare and the queued update untouched", async () => {
  let purged = false;
  await assert.rejects(refreshTargets({ verifyPaths: ["/about"], edgeTags: [] }, {
    invalidate: async () => {}, rebuild: async () => { throw new Error("stale content"); },
    purge: async () => { purged = true; }, warm: async () => {},
  }), /stale content/);
  assert.equal(purged, false);
});

test("a failed public refresh cannot be acknowledged as a successful update", async () => {
  await assert.rejects(refreshTargets({ verifyPaths: ["/about"], edgeTags: [] }, {
    invalidate: async () => {}, rebuild: async () => [{ path: "/about" }],
    purge: async () => {}, warm: async () => { throw new Error("public response is stale"); },
  }), /public response is stale/);
});

test("directory copy changes invalidate the page reader and homepage cards", () => {
  const targets = targetsForEvents([{ entity_type: "page", slug: "launch-directories/product-hunt" }]);
  assert.ok(targets.nextTags.includes("stack127-directory-page:launch-directories/product-hunt"));
  assert.ok(targets.nextTags.includes("stack127-home-pages"));
  assert.ok(targets.paths.includes("/launch-directories/product-hunt"));
  assert.ok(targets.paths.includes("/"));
});


test("origin refresh rejects stale indexing metadata on published pages", () => {
  const html = '<link rel="canonical" href="https://stack127.com/example"><meta name="robots" content="noindex, follow">';
  const context = { path: '/example', page: { is_published: true, is_indexable: false }, published: true, canonicalOrigin: 'https://stack127.com' };
  inspectOriginIndexing(html, context);
  assert.throws(() => inspectOriginIndexing(html.replace('noindex', 'index'), context), /indexing metadata/);
  assert.throws(() => inspectOriginIndexing(html + '<script type="application/ld+json">{}</script>', context), /structured data/);
  assert.throws(() => inspectOriginIndexing(html, { ...context, page: { is_indexable: true } }), /indexing metadata/);
  assert.throws(() => inspectOriginIndexing(html, { ...context, page: {} }), /indexing flag/);
  inspectOriginIndexing('', { ...context, published: false });
});

test("origin sitemap verification uses both publication and indexing flags", () => {
  const context = { path: '/sitemap.xml', canonicalOrigin: 'https://stack127.com', sitemapPages: [
    { slug: 'public', is_published: true, is_indexable: true },
    { slug: 'noindex', is_published: true, is_indexable: false },
    { slug: 'draft', is_published: false, is_indexable: true },
  ] };
  const sitemap = '<urlset><url><loc>https://stack127.com/public</loc></url></urlset>';
  inspectOriginIndexing(sitemap, context);
  assert.throws(() => inspectOriginIndexing('<urlset/>', context), /sitemap inclusion/);
  for (const slug of ['noindex', 'draft']) {
    assert.throws(() => inspectOriginIndexing(sitemap.replace('</urlset>', `<url><loc>https://stack127.com/${slug}</loc></url></urlset>`), context), /sitemap inclusion/);
  }
});

test("origin sitemap verification handles legacy /labs redirect before and after products is registered", () => {
  const preMigration = {
    path: '/sitemap.xml',
    canonicalOrigin: 'https://stack127.com',
    sitemapPages: [
      { slug: 'about', is_published: true, is_indexable: true },
      { slug: 'labs', is_published: true, is_indexable: true },
    ],
  };
  const aboutOnly = '<urlset><url><loc>https://stack127.com/about</loc></url></urlset>';
  inspectOriginIndexing(aboutOnly, preMigration);
  assert.throws(
    () => inspectOriginIndexing(aboutOnly.replace('</urlset>', '<url><loc>https://stack127.com/labs</loc></url></urlset>'), preMigration),
    /sitemap inclusion.*labs/,
  );
  assert.throws(
    () => inspectOriginIndexing(aboutOnly.replace('</urlset>', '<url><loc>https://stack127.com/products</loc></url></urlset>'), preMigration),
    /sitemap inclusion.*products/,
  );

  const postMigration = {
    path: '/sitemap.xml',
    canonicalOrigin: 'https://stack127.com',
    sitemapPages: [
      { slug: 'about', is_published: true, is_indexable: true },
      { slug: 'labs', is_published: false, is_indexable: false },
      { slug: 'products', is_published: true, is_indexable: true },
    ],
  };
  const withProducts = '<urlset><url><loc>https://stack127.com/about</loc></url><url><loc>https://stack127.com/products</loc></url></urlset>';
  inspectOriginIndexing(withProducts, postMigration);
  assert.throws(() => inspectOriginIndexing(aboutOnly, postMigration), /sitemap inclusion.*products/);
  assert.throws(
    () => inspectOriginIndexing(withProducts.replace('</urlset>', '<url><loc>https://stack127.com/labs</loc></url></urlset>'), postMigration),
    /sitemap inclusion.*labs/,
  );
});

test("origin content revision returns null without the meta tag and enforces an exact match when present", () => {
  const updated = new Date("2026-12-10T12:00:00.000Z");
  assert.equal(verifyOriginContentRevision("<html><body><h1>Page</h1></body></html>", "/ad-networks", updated), null);
  assert.equal(
    verifyOriginContentRevision('<meta name="stack127-content-revision" content="2026-12-10T12:00:00.000Z">', "/ad-networks", updated),
    "2026-12-10T12:00:00.000Z",
  );
  assert.throws(
    () => verifyOriginContentRevision('<meta name="stack127-content-revision" content="2026-12-09T00:00:00.000Z">', "/ad-networks", updated),
    /rebuilt content is stale/,
  );
});

test("resolveApiRefreshExpected verifies active directory APIs, handles unmigrated routes as 404, and rejects unknown paths", async () => {
  const sampleSearch = { apps: [], total: 0, catalogTotal: 0, currentPage: 1, totalPages: 1, pageSize: 24, facets: { categories: [], licenses: [], installMethods: [] }, referenceDate: "2026-12-14T00:00:00.000Z" };
  const samplePlanner = { slug: "immich", name: "Immich", ram: null, storage: null };
  const published = new Set(["self-host-apps", "self-hosted-app-resource-planner"]);
  const deps = {
    isPagePublished: async (slug) => published.has(slug),
    loadSelfHostSearchDefault: async () => sampleSearch,
    loadResourcePlannerApp: async (slug) => (slug === "immich" ? samplePlanner : null),
  };

  assert.deepEqual(await resolveApiRefreshExpected("/api/self-host-apps/search", deps), sampleSearch);
  assert.deepEqual(await resolveApiRefreshExpected("/api/resource-planner-app/immich", deps), samplePlanner);
  assert.equal(await resolveApiRefreshExpected("/api/resource-planner-app/missing", deps), null);
  assert.equal(await resolveApiRefreshExpected(`/api/resource-planner-app/${"a".repeat(101)}`, deps), null);

  // Unmigrated directory APIs expect 404 (null) so refresh jobs can acknowledge updates cleanly
  assert.equal(await resolveApiRefreshExpected("/api/self-host-apps/immich", deps), null);
  assert.equal(await resolveApiRefreshExpected("/api/app-directories/indie-hacker-apps/index", deps), null);

  // Unpublished parent pages expect 404 (null)
  published.clear();
  assert.equal(await resolveApiRefreshExpected("/api/self-host-apps/search", deps), null);
  assert.equal(await resolveApiRefreshExpected("/api/resource-planner-app/immich", deps), null);

  // Unknown or nested API paths remain unsupported (undefined)
  assert.equal(await resolveApiRefreshExpected("/api/health", deps), undefined);
  assert.equal(await resolveApiRefreshExpected("/api/self-host-apps/immich/extra", deps), undefined);
});
