import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { createHmac } from "node:crypto";
import { EventEmitter } from "node:events";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import pg from "pg";
import ts from "typescript";
import { targetsForEvents } from "../../scripts/stack127/cache/targets.mjs";
import { cacheBodyDigest } from "../../scripts/stack127/cache/refresh.mjs";
import {
  acknowledgeSnapshot, checkCurrentRelease, completeRefresh, contentQueueMain, dispatchFrontendRefresh,
  exportProofs, frontendLatencyMinutes, frontendStatus, refreshApiRecords, refreshCommittedContent, releaseIgnoredPaths,
  retrySnapshot, snapshotQueue, verifyPublicAssets, verifyResourcePlannerQueries,
} from "../../scripts/stack127/frontend/content-queue.mjs";

const sha = "a".repeat(40);
const revision = "2026-10-05T10:00:00.123Z";
const event = { id: "9007199254740993", entity_type: "page", slug: "about", created_at: "2026-10-05 10:00:00.123456+00", fingerprint: "b".repeat(32) };
const json = (body, status = 200) => Response.json(body, { status });
const pages = ["", "about"].map(slug => ({ slug, is_published: true, is_indexable: true, page_family: "site", has_content: true, revision }));
const snapshot = (events = [event]) => ({ schema_version: 1, sha, captured_at: revision, build_required: true, events, pages, targets: targetsForEvents(events), launch_revision: "c".repeat(32) });

test("dispatch coalesces a queued, running, or approval-waiting refresh", async () => {
  for (const busy of ["queued", "in_progress", "waiting", "requested", "pending"]) {
    const calls = [];
    const result = await dispatchFrontendRefresh({ token: "scoped-token", fetchImplementation: async (url, init) => {
      calls.push({ url, init });
      const active = new URL(url).searchParams.get("status") === busy;
      return json({ total_count: active ? 1 : 0, workflow_runs: active ? [{ id: 1, status: busy }] : [] });
    } });
    assert.deepEqual(result, { dispatched: false, active: true });
    assert.equal(calls.length, 5);
    assert(calls.every(call => !call.init.method && new URL(call.url).searchParams.get("branch") === "main"));
  }
});

test("only a jobless queued run stuck for hours stops blocking dispatch", async () => {
  const now = () => Date.parse("2026-12-08T10:00:00Z");
  const old = "2026-12-07T19:14:03Z";
  for (const [status, created, jobs, dispatched] of [
    ["queued", old, 0, true], ["queued", old, 1, false], ["queued", "2026-12-08T08:00:00Z", 0, false],
    ["queued", undefined, 0, false], ["in_progress", old, 0, false], ["waiting", old, 0, false]]) {
    const calls = [];
    const result = await dispatchFrontendRefresh({ token: "scoped-token", now, fetchImplementation: async (url, init) => {
      calls.push({ url, init });
      if (init.method === "POST") return new Response(null, { status: 204 });
      if (url.includes("/actions/runs/7/jobs")) return json({ total_count: jobs, jobs: [] });
      const listed = new URL(url).searchParams.get("status") === status;
      return json({ total_count: listed ? 1 : 0, workflow_runs: listed ? [{ id: 7, status, created_at: created }] : [] });
    } });
    assert.equal(result.dispatched, dispatched, `${status} ${created} ${jobs}`);
    assert.equal(calls.filter(call => call.init.method === "POST").length, dispatched ? 1 : 0);
  }
});

test("dispatch makes no write or dispatch once its lease deadline has passed", async () => {
  let clock = 0;
  let prepared = 0;
  const posts = [];
  await assert.rejects(dispatchFrontendRefresh({ token: "scoped-token", now: () => clock, deadline: 150,
    beforeDispatch: async () => { prepared++; },
    fetchImplementation: async (url, init) => {
      if (init.method === "POST") { posts.push(url); return new Response(null, { status: 204 }); }
      clock = 152; // slow GitHub answers used up the lease
      return json({ total_count: 0, workflow_runs: [] });
    } }), /lease deadline/);
  assert.equal(prepared, 0);
  assert.equal(posts.length, 0);
});

test("dispatch runs its preparation only when a build will start", async () => {
  for (const active of [true, false]) {
    let prepared = 0;
    const order = [];
    await dispatchFrontendRefresh({ token: "scoped-token", beforeDispatch: async () => { prepared++; order.push("prepare"); },
      fetchImplementation: async (url, init) => {
        if (init.method === "POST") { order.push("dispatch"); return new Response(null, { status: 204 }); }
        return json({ total_count: active ? 1 : 0, workflow_runs: active ? [{ id: 1 }] : [] });
      } });
    assert.equal(prepared, active ? 0 : 1);
    assert.deepEqual(order, active ? [] : ["prepare", "dispatch"]);
  }
});

test("dispatch targets main once with the separate frontend token", async () => {
  const calls = [];
  const result = await dispatchFrontendRefresh({ token: "frontend-only", fetchImplementation: async (url, init) => {
    calls.push({ url, init });
    return init.method === "POST" ? new Response(null, { status: 204 }) : json({ total_count: 0, workflow_runs: [] });
  } });
  assert.equal(result.dispatched, true);
  const posts = calls.filter(call => call.init.method === "POST");
  assert.equal(posts.length, 1);
  assert.deepEqual(JSON.parse(posts[0].init.body), { ref: "main", inputs: { force: "false", dry_run: "false" } });
  assert.equal(posts[0].init.headers.Authorization, "Bearer frontend-only");
});

test("dispatch failures and invalid run lists stop without dispatch or acknowledgement", async () => {
  for (const response of [() => json({}, 401), () => json({ workflow_runs: [] })]) {
    let posted = false;
    await assert.rejects(dispatchFrontendRefresh({ token: "bad", fetchImplementation: async (_url, init) => {
      posted ||= init.method === "POST";
      return response();
    } }));
    assert.equal(posted, false);
  }
  await assert.rejects(dispatchFrontendRefresh({ token: "scoped", fetchImplementation: async (_url, init) =>
    init.method === "POST" ? json({}, 422) : json({ total_count: 0, workflow_runs: [] }) }), /HTTP 422/);
});

test("dispatch dry run requires no token and makes no external request", async () => {
  assert.deepEqual(await dispatchFrontendRefresh({ dryRun: true, fetchImplementation: () => assert.fail("Unexpected request") }), { dispatched: false, dryRun: true });
});

test("release checks reject stale main and a different backend revision", async () => {
  for (const [mainSha, backendSha, expected] of [["d".repeat(40), sha, /current main/], [sha, "d".repeat(40), /live backend/]]) {
    await assert.rejects(checkCurrentRelease({ sha, token: "read", fetchImplementation: async url =>
      url.includes("api.github.com") ? json({ object: { sha: mainSha } }) : json({ ok: true, build: { sha: backendSha } }) }), expected);
  }
});

test("a backend behind main by release-ignored files still runs current code", async () => {
  const live = "d".repeat(40);
  const check = (compare, health = { ok: true, build: { sha: live } }) => checkCurrentRelease({ sha, token: "read", fetchImplementation: async url => {
    if (url.includes("/compare/")) {
      assert.ok(url.endsWith(`/compare/${live}...${sha}`));
      return typeof compare === "number" ? json({}, compare) : json(compare);
    }
    return url.includes("api.github.com") ? json({ object: { sha } }) : json(health);
  } });
  const ahead = (...filenames) => ({ status: "ahead", files: filenames.map(filename => ({ filename })) });

  await check(ahead("AGENTS.md", "docs/deep/notes.md", "dev-space/a.csv", "stack127_docs/a.txt", "tests/a.mjs"));

  for (const compare of [
    ahead("AGENTS.md", "app/page.tsx"),
    ahead("content/page.mdx"),
    ahead("skills.json"),
    { status: "ahead", files: [{ filename: "stack127_docs/moved.ts", previous_filename: "lib/moved.ts" }] },
    { ...ahead("AGENTS.md"), status: "behind" },
    { ...ahead("AGENTS.md"), status: "diverged" },
    { status: "ahead", files: [] },
    { status: "ahead" },
    ahead(...Array.from({ length: 300 }, (_, index) => `docs/${index}.md`)),
  ]) await assert.rejects(check(compare), /live backend/);

  await assert.rejects(check(404), /HTTP 404/);
  await assert.rejects(check(ahead("AGENTS.md"), { ok: false, build: { sha: live } }), /live backend/);
  await assert.rejects(check(ahead("AGENTS.md"), { ok: true, build: { sha: "not-a-sha" } }), /live backend/);
});

test("an exact backend match needs no comparison", async () => {
  await checkCurrentRelease({ sha, token: "read", fetchImplementation: async url => {
    assert.equal(url.includes("/compare/"), false);
    return url.includes("api.github.com") ? json({ object: { sha } }) : json({ ok: true, build: { sha } });
  } });
});

test("release-ignored paths match the release workflow", async () => {
  const workflow = await readFile(new URL("../../.github/workflows/stack127-release-e2e.yml", import.meta.url), "utf8");
  const block = workflow.match(/paths-ignore:\n((?:\s+- .+\n)+)/)[1];
  assert.deepEqual([...block.matchAll(/- "(.+)"/g)].map(match => match[1]), releaseIgnoredPaths);
});

function captureClient(events = [event]) {
  const calls = [];
  return { calls, async query(text, values) {
    calls.push({ text, values });
    if (text.includes("select id::text")) return { rows: events };
    if (text.includes("stack127_cache_source_revisions")) return { rows: events.map(item => ({ entity_type: item.entity_type, slug: item.slug, fingerprint: item.fingerprint })) };
    if (text.includes("from public.stack127_pages page")) return { rows: pages.map(page => ({ ...page, row_updated_at: new Date(revision) })) };
    if (text.includes("from public.launch_directories")) return { rows: [{ fingerprint: "c".repeat(32) }] };
    return { rows: [] };
  } };
}

test("snapshot reads event versions and fingerprints in one read-only transaction", async () => {
  const client = captureClient();
  const result = await snapshotQueue(client, { sha, now: () => new Date(revision) });
  assert.match(client.calls[0].text, /repeatable read read only/);
  assert.equal(client.calls.at(-1).text, "commit");
  assert.equal(result.events[0].id, event.id);
  assert.equal(result.events[0].created_at, event.created_at);
  assert.equal(result.events[0].fingerprint, event.fingerprint);
  assert.deepEqual(client.calls.find(call => call.text.includes("select id::text")).values, [false]);
  assert.equal(result.build_required, true);
  assert(client.calls.every(call => !/update |delete |insert /i.test(call.text)));
});

test("empty queues skip a build, while manual recovery captures delayed work", async () => {
  assert.equal((await snapshotQueue(captureClient([]), { sha })).build_required, false);
  assert.equal((await snapshotQueue(captureClient([]), { sha, force: true })).build_required, true);
  const client = captureClient();
  assert.equal((await snapshotQueue(client, { sha, force: true })).events.length, 1);
  assert.deepEqual(client.calls.find(call => call.text.includes("select id::text")).values, [true]);
});

test("large app edits share catalog targets and keep every captured fingerprint", async () => {
  const events = Array.from({ length: 30 }, (_, index) => ({ ...event, id: String(index + 1), entity_type: "self_host_app", slug: `app-${index}` }));
  const result = await snapshotQueue(captureClient(events), { sha });
  assert.equal(result.events.length, 30);
  assert(result.events.every(item => item.fingerprint === event.fingerprint));
  assert(result.targets.nextTags.includes("stack127-self-host-apps"));
  assert(result.targets.edgeTags.includes("self-host-detail"));
  assert.equal(result.targets.paths.filter(value => value.startsWith("/api/self-host-apps/app-")).length, 0);
});

// Model only the queue transaction. Assert the SQL's version predicates too so
// driver rounding or a later unconditional delete cannot bypass this scenario.
function ackClient(currentEvent = event, fingerprint = event.fingerprint, fail = false) {
  const calls = [];
  let queued = currentEvent;
  let done = null;
  return { calls, get queued() { return queued; }, get done() { return done; }, async query(text, values) {
    calls.push({ text, values });
    if (!text.startsWith("with captured")) return { rows: [] };
    assert.match(text, /event\.created_at = captured\.created_at::timestamptz/);
    assert.match(text, /event\.id = captured\.id::bigint/);
    assert.match(text, /captured\.fingerprint = coalesce/);
    assert.match(text, /from captured join removed using/);
    if (fail) throw new Error("Fingerprint write failed");
    const captured = JSON.parse(values[0])[0];
    assert.equal(captured.created_at, event.created_at);
    const matches = queued && queued.id === captured.id && queued.created_at === captured.created_at && fingerprint === captured.fingerprint;
    if (matches) { queued = null; done = captured.fingerprint; }
    return { rowCount: matches ? 1 : 0 };
  } };
}

test("acknowledgement preserves a newer edit one microsecond after capture", async () => {
  const client = ackClient({ ...event, created_at: "2026-10-05 10:00:00.123457+00" });
  assert.deepEqual(await acknowledgeSnapshot(client, snapshot()), { acknowledged: 0, captured: 1 });
  assert.equal(client.queued.created_at, "2026-10-05 10:00:00.123457+00");
  assert.equal(client.done, null);
});

test("changed source fingerprints remain queued even if a trigger missed the edit", async () => {
  const client = ackClient(event, "e".repeat(32));
  assert.equal((await acknowledgeSnapshot(client, snapshot())).acknowledged, 0);
  assert.equal(client.queued.id, event.id);
  assert.equal(client.done, null);
});

test("acknowledgement writes the captured fingerprint in the queue deletion transaction", async () => {
  const client = ackClient();
  assert.equal((await acknowledgeSnapshot(client, snapshot())).acknowledged, 1);
  assert.equal(client.queued, null);
  assert.equal(client.done, event.fingerprint);
  assert.equal(client.calls[0].text, "begin");
  assert.equal(client.calls.at(-1).text, "commit");
  assert(client.calls.every(call => !call.text.includes("last_success_at")));
  const failed = ackClient(event, event.fingerprint, true);
  await assert.rejects(acknowledgeSnapshot(failed, snapshot()), /Fingerprint write failed/);
  assert.equal(failed.calls.at(-1).text, "rollback");
  assert.equal(failed.queued.id, event.id);
});

test("retry updates only captured versions and never acknowledges them", async () => {
  const calls = [];
  await retrySnapshot({ query: async (text, values) => { calls.push({ text, values }); } }, snapshot(), "Build failed");
  assert.equal(calls.length, 1);
  assert.match(calls[0].text, /event\.created_at = captured\.created_at::timestamptz/);
  assert.equal(JSON.parse(calls[0].values[0])[0].created_at, event.created_at);
  assert.equal(calls[0].values[1], "Build failed");
  assert.doesNotMatch(calls[0].text, /delete /i);
});

async function fixture() {
  const directory = await mkdtemp(path.join(os.tmpdir(), "stack127-frontend-queue-"));
  const bodies = new Map([
    ["/", `<html><link rel="canonical" href="https://stack127.com/"><meta name="robots" content="index, follow"><meta name="stack127-content-revision" content="${revision}"><main>Home</main></html>`],
    ["/about", `<html><link rel="canonical" href="https://stack127.com/about"><meta name="robots" content="index, follow"><meta name="stack127-content-revision" content="${revision}"><main>About</main></html>`],
    ["/robots.txt", "User-agent: *\nSitemap: https://stack127.com/sitemap.xml\n"],
    ["/sitemap.xml", "<urlset><url><loc>https://stack127.com/</loc></url><url><loc>https://stack127.com/about</loc></url></urlset>"],
    ["/frontend-release.json", JSON.stringify({ sha })],
  ]);
  for (const [pathname, body] of bodies) {
    const file = pathname === "/" ? "index.html" : pathname.includes(".") ? pathname.slice(1) : `${pathname.slice(1)}.html`;
    await writeFile(path.join(directory, file), body);
  }
  await writeFile(path.join(directory, "404.html"), "<main>Page not found</main>");
  const fetchImplementation = async url => {
    if (url.includes("api.github.com")) return json({ object: { sha } });
    const pathname = new URL(url).pathname;
    if (pathname === "/api/health") return json({ ok: true, build: { sha } });
    return new Response(bodies.get(pathname) ?? "<main>Page not found</main>", { status: bodies.has(pathname) ? 200 : 404, headers: { "X-Stack127-Frontend-SHA": sha } });
  };
  return { directory, bodies, fetchImplementation, close: () => rm(directory, { recursive: true, force: true }) };
}

test("public verification catches stale content from an earlier build of the same commit", async () => {
  const files = await fixture();
  try {
    assert.equal((await verifyPublicAssets(snapshot(), files.directory, files)).length, 5);
    files.bodies.set("/about", "<main>Earlier content from the same SHA</main>");
    await assert.rejects(verifyPublicAssets(snapshot(), files.directory, files), /differs from the deployed export/);
    await writeFile(path.join(files.directory, "about.html"), (await readFile(path.join(files.directory, 'about.html'), 'utf8')).replace(revision, '2026-10-04T00:00:00.000Z'));
    await assert.rejects(exportProofs(snapshot(), files.directory), /content revision differs/);
  } finally { await files.close(); }
});

test('static verification checks canonical, robots, structured data and sitemap before acknowledging', async () => {
  const files = await fixture();
  try {
    const original = files.bodies.get('/about');
    const captured = snapshot();
    captured.pages = captured.pages.map(page => ({...page, is_indexable: page.slug !== 'about'}));
    await writeFile(path.join(files.directory, 'about.html'), original.replace('index, follow', 'noindex, follow'));
    await assert.rejects(exportProofs(captured, files.directory), /sitemap inclusion/);
    await writeFile(path.join(files.directory, 'sitemap.xml'), '<urlset><url><loc>https://stack127.com/</loc></url></urlset>');
    await exportProofs(captured, files.directory);
    await writeFile(path.join(files.directory, 'about.html'), original.replace('index, follow', 'noindex, follow') + '<script type="application/ld+json">{}</script>');
    await assert.rejects(exportProofs(captured, files.directory), /structured data/);
    for (const html of [original, original.replace('https://stack127.com/about', 'https://stack127.com/wrong').replace('index, follow', 'noindex, follow')]) {
      await writeFile(path.join(files.directory, 'about.html'), html);
      await assert.rejects(exportProofs(captured, files.directory), /indexing metadata/);
    }
  } finally { await files.close(); }
});

test("public asset retries wait for the exact release bytes after status and SHA recover", async () => {
  const files = await fixture();
  let requests = 0;
  const waits = [];
  try {
    assert.equal((await verifyPublicAssets(snapshot(), files.directory, { attempts: 4, delayMs: 123,
      waitImplementation: async milliseconds => { waits.push(milliseconds); },
      fetchImplementation: async (url, init) => {
        if (new URL(url).pathname === "/frontend-release.json") {
          requests++;
          if (requests === 1) return new Response("not ready", { status: 503 });
          if (requests === 2) return new Response(files.bodies.get("/frontend-release.json"), { headers: { "x-stack127-frontend-sha": "d".repeat(40) } });
          if (requests === 3) return new Response(JSON.stringify({ sha, builtAt: "earlier build" }), { headers: { "x-stack127-frontend-sha": sha } });
        }
        return files.fetchImplementation(url, init);
      },
    })).length, 5);
    assert.equal(requests, 4);
    assert.deepEqual(waits, [123, 123, 123]);
  } finally { await files.close(); }
});

test("stale same-commit content exhausts retries before any API refresh or acknowledgement", async () => {
  const files = await fixture();
  const queries = [];
  let waits = 0;
  try {
    files.bodies.set("/about", "<main>Old content at the current SHA</main>");
    await assert.rejects(completeRefresh({ async query(text) { queries.push(text); return { rows: [] }; } }, snapshot(), files.directory, {
      token: "read", assetVerificationAttempts: 2, fetchImplementation: files.fetchImplementation,
      waitImplementation: async () => { waits++; },
    }), /content matches false/);
    assert.equal(waits, 1);
    assert.deepEqual(queries, []);
  } finally { await files.close(); }
});

test("retries cannot accept a removed page served with status 200", async () => {
  const files = await fixture();
  const captured = snapshot([{ ...event, slug: "removed", fingerprint: "deleted" }]);
  let requests = 0;
  try {
    await assert.rejects(verifyPublicAssets(captured, files.directory, { attempts: 2, waitImplementation: async () => {},
      fetchImplementation: (url, init) => {
        if (new URL(url).pathname === "/removed") {
          requests++;
          return new Response("<main>Page not found</main>", { headers: { "x-stack127-frontend-sha": sha } });
        }
        return files.fetchImplementation(url, init);
      },
    }), /status 200/);
    assert.equal(requests, 2);
  } finally { await files.close(); }
});

test("deleted pages require the exported 404 rather than an old static page", async () => {
  const files = await fixture();
  const captured = snapshot([{ ...event, slug: "removed", fingerprint: "deleted" }]);
  try {
    const proofs = await verifyPublicAssets(captured, files.directory, files);
    assert.equal(proofs.find(proof => proof.path === "/removed").status, 404);
    await writeFile(path.join(files.directory, "removed.html"), "<main>Old page</main>");
    await assert.rejects(exportProofs(captured, files.directory), /unpublished/);
  } finally { await files.close(); }
});

async function apiOptions(stale = false) {
  const body = JSON.stringify([{ slug: "updated-provider" }]);
  const digest = await cacheBodyDigest(body);
  const calls = [];
  return { calls, zone: "zone", cloudflareToken: "purge-only", token: "read-main", fetchImplementation: async (url, init) => {
    const pathname = new URL(url).pathname;
    calls.push(pathname);
    if (pathname === "/api/cache/revalidate") {
      assert.deepEqual(JSON.parse(init.body).paths, ["/api/app-directories/payment-providers/index"]);
      assert.equal(init.headers.Authorization, `Bearer ${createHmac("sha256", "cache-key").update("stack127-cache-revalidation-v1").digest("hex")}`);
      return json({ ok: true });
    }
    if (pathname === "/api/cache/refresh") return json({ verified: [{ path: "/api/app-directories/payment-providers/index", status: 200, digest }] });
    if (pathname.endsWith("/purge_cache")) return json({ success: true });
    if (pathname === "/api/app-directories/payment-providers/index") return new Response(stale ? "[]" : body);
    throw new Error(`Unexpected request ${url}`);
  } };
}

test("retained APIs invalidate, verify origin data, purge, then verify public bytes", async () => {
  const captured = snapshot([{ ...event, entity_type: "indie_hacker_apps", slug: "payment-providers" }]);
  const options = await apiOptions();
  await refreshApiRecords(captured, "cache-key", options);
  assert.deepEqual(options.calls, ["/api/cache/revalidate", "/api/cache/refresh", "/client/v4/zones/zone/purge_cache", "/api/app-directories/payment-providers/index"]);
  await assert.rejects(refreshApiRecords(captured, "cache-key", await apiOptions(true)), /Public API content is stale/);
});

test("retained API refresh retries one 503 with identical signed targets before verifying public bytes", async () => {
  const captured = snapshot([{ ...event, entity_type: "indie_hacker_apps", slug: "payment-providers" }]);
  const options = await apiOptions();
  const requests = [];
  const attempts = [];
  await refreshApiRecords(captured, "cache-key", { ...options, fetchImplementation: async (url, init) => {
    const pathname = new URL(url).pathname;
    requests.push(pathname);
    if (pathname === "/api/cache/refresh") {
      attempts.push({ method: init.method, headers: init.headers, body: init.body });
      if (attempts.length === 1) return json({ error: "Origin refresh failed" }, 503);
    }
    return options.fetchImplementation(url, init);
  } });
  assert.equal(attempts.length, 2);
  assert.deepEqual(attempts[1], attempts[0]);
  assert.deepEqual(requests, ["/api/cache/revalidate", "/api/cache/refresh", "/api/cache/refresh",
    "/client/v4/zones/zone/purge_cache", "/api/app-directories/payment-providers/index"]);
});

test("retained API refresh stops after the second 503 and does not retry other failures", async () => {
  const captured = snapshot([{ ...event, entity_type: "indie_hacker_apps", slug: "payment-providers" }]);
  for (const [failedPath, status, expectedAttempts] of [
    ["/api/cache/refresh", 503, 2], ["/api/cache/refresh", 500, 1], ["/api/cache/revalidate", 503, 1],
  ]) {
    const options = await apiOptions();
    let attempts = 0;
    await assert.rejects(refreshApiRecords(captured, "cache-key", { ...options, fetchImplementation: async (url, init) => {
      if (new URL(url).pathname === failedPath) { attempts++; return json({ error: "Unavailable" }, status); }
      return options.fetchImplementation(url, init);
    } }), new RegExp(`HTTP ${status} ${failedPath}`));
    assert.equal(attempts, expectedAttempts);
    assert(!options.calls.some(path => path.includes("purge_cache") || path === "/api/app-directories/payment-providers/index"));
  }
});

test("a successful refresh retry still requires complete proofs and fresh public API bytes", async () => {
  const captured = snapshot([{ ...event, entity_type: "indie_hacker_apps", slug: "payment-providers" }]);
  for (const invalidProof of [true, false]) {
    const options = await apiOptions(!invalidProof);
    let attempts = 0;
    await assert.rejects(refreshApiRecords(captured, "cache-key", { ...options, fetchImplementation: async (url, init) => {
      if (new URL(url).pathname === "/api/cache/refresh") {
        if (++attempts === 1) return json({ error: "Unavailable" }, 503);
        if (invalidProof) return json({ verified: [] });
      }
      return options.fetchImplementation(url, init);
    } }), invalidProof ? /Backend did not verify every API path/ : /Public API content is stale/);
    assert.equal(attempts, 2);
    if (invalidProof) assert(!options.calls.some(path => path.includes("purge_cache")));
  }
});

test("a large page edit batch invalidates every tag without exceeding the backend limit", async () => {
  const events = Array.from({ length: 50 }, (_, index) => ({ ...event, id: String(index + 1), slug: `page-${index}` }));
  const captured = snapshot(events);
  assert(captured.targets.nextTags.length > 200);
  const batches = [];
  await refreshApiRecords(captured, "cache-key", {
    zone: "zone", cloudflareToken: "token",
    fetchImplementation: async (url, init) => {
      if (new URL(url).pathname === "/api/cache/revalidate") {
        const body = JSON.parse(init.body);
        if (body.paths.length > 200 || body.tags.length > 200) return json({ error: "Invalid targets" }, 400);
        batches.push(body);
        return json({ ok: true });
      }
      if (url.includes("purge_cache")) return json({ success: true });
      throw new Error(`Unexpected request: ${url}`);
    },
  });
  assert.equal(batches.length, 2);
  assert.deepEqual(batches.flatMap(batch => batch.tags), captured.targets.nextTags);
});

test("completion never acknowledges a deployment with stale retained APIs", async () => {
  const files = await fixture();
  const captured = snapshot([{ ...event, entity_type: "indie_hacker_apps", slug: "payment-providers" }]);
  captured.targets.verifyPaths = captured.targets.verifyPaths.filter(value => value.startsWith("/api/"));
  const options = await apiOptions(true);
  const queries = [];
  const client = { query: async text => { queries.push(text); return { rows: [{ signing_key: "cache-key" }] }; } };
  try {
    await assert.rejects(completeRefresh(client, captured, files.directory, { ...options,
      fetchImplementation: (url, init) => new URL(url).pathname.startsWith("/api/") && !url.includes("/api/health") || url.includes("purge_cache")
        ? options.fetchImplementation(url, init) : files.fetchImplementation(url, init),
    }), /Public API content is stale/);
    assert(queries.every(text => !/delete |insert |update /i.test(text)));
  } finally { await files.close(); }
});

test("completion waits for static and API proofs before the acknowledgement transaction", async () => {
  const files = await fixture();
  const captured = snapshot([{ ...event, entity_type: "indie_hacker_apps", slug: "payment-providers" }]);
  captured.targets.verifyPaths = captured.targets.verifyPaths.filter(value => value.startsWith("/api/"));
  const options = await apiOptions();
  const client = ackClient(captured.events[0]);
  const query = client.query.bind(client);
  client.query = async (text, values) => {
    if (text.includes("signing_key")) return { rows: [{ signing_key: "cache-key" }] };
    if (text === "begin") assert.equal(options.calls.at(-1), "/api/app-directories/payment-providers/index");
    return await query(text, values);
  };
  try {
    assert.equal((await completeRefresh(client, captured, files.directory, { ...options,
      fetchImplementation: (url, init) => new URL(url).pathname.startsWith("/api/") && !url.includes("/api/health") || url.includes("purge_cache")
        ? options.fetchImplementation(url, init) : files.fetchImplementation(url, init),
    })).acknowledged, 1);
    const recorded = client.calls.findIndex(call => call.text.includes("last_success_at=now()"));
    assert(recorded > 0 && recorded < client.calls.length - 1);
    assert(client.calls.some(call => call.text.includes("healthy_since=null")));
  } finally { await files.close(); }
});

test("a verified forced build with no captured events still records actual completion", async () => {
  const files = await fixture();
  const captured = { ...snapshot([]), force: true };
  const calls = [];
  const client = { async query(text) {
    calls.push(text);
    return text.includes("signing_key") ? { rows: [{ signing_key: "cache-key" }] } : { rows: [] };
  } };
  try {
    assert.equal((await completeRefresh(client, captured, files.directory, { token: "read", fetchImplementation: async (url, init) =>
      url.endsWith("/api/cache/revalidate") ? json({ ok: true }) : files.fetchImplementation(url, init),
    })).acknowledged, 0);
    assert(calls.some(text => text.includes("last_success_at=now()")));
    assert(calls.indexOf("begin") < calls.findIndex(text => text.includes("last_success_at=now()")));
    assert.equal(calls.at(-1), "commit");
  } finally { await files.close(); }
});

test("Cloudflare status reports a 30-minute queue target and excludes legacy reliability gates", async () => {
  const calls = [];
  const result = await frontendStatus({ query: async (text, values) => {
    calls.push({ text, values });
    return { rows: [{ pending: 2, delayed: false, last_success_at: revision }] };
  } });
  assert.equal(frontendLatencyMinutes, 30);
  assert.deepEqual(calls[0].values, [30]);
  assert.equal(result.latency_target_minutes, 30);
  assert.equal(result.last_success_at, revision);
  assert.equal(result.legacy_reliability_applicable, false);
  assert.equal(result.github_schedule_can_retire, false);
  assert.equal(result.longer_ttl_ready, false);
  assert(calls.every(call => !/update |delete |insert /i.test(call.text)));
});

function plannerClient({ published = true, stale = false } = {}) {
  const calls = [];
  const requested = [];
  const rows = [{ slug: "changed_app", name: "Changed app", has_ram: true, has_storage: false }];
  return { calls, requested, async query(text, values) {
    calls.push({ text, values });
    if (text.startsWith("select is_published")) return { rows: [{ is_published: published }] };
    if (text.startsWith("select slug from")) return { rows: [{ slug: "changed_app" }] };
    if (text.includes("ram_estimate_min_mb")) {
      assert(text.includes("self_hosting_status='self_hostable'"));
      assert(text.includes("order by app.name asc, app.slug asc limit 50"));
      return { rows: values[0] === "%changed\\_app%" ? rows : [] };
    }
    throw new Error(`Unexpected query ${text}`);
  }, fetchImplementation: async url => {
    const query = new URL(url).searchParams.get("q");
    requested.push(query);
    if (!published) return json({ error: "Tool not found." }, 404);
    return json(query === "changed_app" ? [{ slug: "changed_app", name: "Changed app", hasRam: !stale, hasStorage: false }] : []);
  } };
}

function plannerSnapshot() {
  const captured = snapshot([{ ...event, entity_type: "self_host_app", slug: "changed_app" }]);
  captured.targets.verifyPaths = [];
  return captured;
}

test("resource planner query proof checks current flags, literal search, and empty results", async () => {
  const client = plannerClient();
  const proofs = await verifyResourcePlannerQueries(client, plannerSnapshot(), client);
  assert.equal(proofs.length, 2);
  assert(client.requested.includes("changed_app"));
  assert(client.requested.includes(`__stack127_missing_${sha.slice(0, 12)}__`));
  assert(client.calls.some(call => call.values?.[0] === "%changed\\_app%"));
  assert(client.calls.every(call => !/update |delete |insert /i.test(call.text)));
  const stale = plannerClient({ stale: true });
  await assert.rejects(verifyResourcePlannerQueries(stale, plannerSnapshot(), stale), /query is stale/);
});

test("resource planner query proof requires a public 404 after unpublishing", async () => {
  const client = plannerClient({ published: false });
  assert((await verifyResourcePlannerQueries(client, plannerSnapshot(), client)).every(proof => proof.status === 404));
  await assert.rejects(verifyResourcePlannerQueries(client, plannerSnapshot(), { fetchImplementation: async () => json([]) }), /query failed/);
});

test("stale resource planner queries block both acknowledgement and the success timestamp", async () => {
  const files = await fixture();
  const planner = plannerClient({ stale: true });
  const calls = [];
  const client = { async query(text, values) {
    calls.push(text);
    if (text.includes("signing_key")) return { rows: [{ signing_key: "cache-key" }] };
    return await planner.query(text, values);
  } };
  const order = [];
  try {
    await assert.rejects(completeRefresh(client, plannerSnapshot(), files.directory, { token: "read", zone: "zone", cloudflareToken: "purge",
      fetchImplementation: async (url, init) => {
        if (url.endsWith("/api/cache/revalidate")) { order.push("invalidate"); return json({ ok: true }); }
        if (url.includes("purge_cache")) { order.push("purge"); return json({ success: true }); }
        if (url.includes("/api/resource-planner-index?")) { order.push("query"); return planner.fetchImplementation(url, init); }
        return files.fetchImplementation(url, init);
      },
    }), /query is stale/);
    assert.deepEqual(order.slice(0, 3), ["invalidate", "purge", "query"]);
    assert(calls.every(text => !/delete |insert |update /i.test(text)));
  } finally { await files.close(); }
});

test("dry completion, acknowledgement, and failure handling make no writes or requests", async () => {
  const client = { query: () => assert.fail("Unexpected database operation") };
  await completeRefresh(client, snapshot(), "/unused", { dryRun: true, fetchImplementation: () => assert.fail("Unexpected request") });
  await acknowledgeSnapshot(client, snapshot(), { dryRun: true });
  await retrySnapshot(client, snapshot(), "Ignored", { dryRun: true });
});

test("dry CLI completion and retry require no database or credentials", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "stack127-frontend-dry-"));
  const filename = path.join(directory, "snapshot.json");
  try {
    await writeFile(filename, JSON.stringify(snapshot()));
    const before = await readFile(filename, "utf8");
    await contentQueueMain(["complete", "--snapshot", filename, "--directory", "/unused", "--dry-run"], {});
    await contentQueueMain(["fail", "--snapshot", filename, "--dry-run"], {});
    assert.equal(await readFile(filename, "utf8"), before);
    await assert.rejects(contentQueueMain(["complete", "--snapshot", filename, "--directory", "/unused"], {}), /STACK127_FRONTEND_HOSTING=cloudflare/);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test("main advancing during API refresh prevents acknowledgement", async () => {
  const files = await fixture();
  const captured = snapshot([{ ...event, entity_type: "indie_hacker_apps", slug: "payment-providers" }]);
  captured.targets.verifyPaths = captured.targets.verifyPaths.filter(value => value.startsWith("/api/"));
  const options = await apiOptions();
  const queries = [];
  let checks = 0;
  try {
    await assert.rejects(completeRefresh({ query: async text => { queries.push(text); return { rows: [{ signing_key: "cache-key" }] }; } }, captured, files.directory, {
      ...options, fetchImplementation: (url, init) => {
        if (url.includes("api.github.com")) return json({ object: { sha: ++checks === 1 ? sha : "d".repeat(40) } });
        if ((new URL(url).pathname.startsWith("/api/") && !url.includes("/api/health")) || url.includes("purge_cache")) return options.fetchImplementation(url, init);
        return files.fetchImplementation(url, init);
      },
    }), /current main/);
    assert.equal(options.calls.at(-1), "/api/app-directories/payment-providers/index");
    assert(queries.every(text => !/delete |insert |update /i.test(text)));
  } finally { await files.close(); }
});

// Use real pg.Client event emitters without a database. Query models above
// supply the rows; every checkout must be discarded before another phase.
function refreshPool(...models) {
  const pool = new EventEmitter();
  pool.clients = [];
  pool.attempts = 0;
  pool.connect = callback => {
    const model = models[pool.attempts++];
    if (model instanceof Error) { callback(model); return; }
    assert(model, "Unexpected database checkout");
    const client = new pg.Client();
    client.discarded = false;
    client.query = (...args) => {
      assert.equal(client.discarded, false, "A discarded connection was reused");
      return model.query(...args);
    };
    client.release = destroy => {
      assert.equal(destroy, true, "Refresh connections must not return to the idle pool");
      assert.equal(client.discarded, false, "Connection released twice");
      client.discarded = true;
    };
    pool.clients.push(client);
    callback(null, client);
  };
  return pool;
}

function refreshOptions(files) {
  return { hosting: "cloudflare", sha, directory: files?.directory ?? "/unused", token: "read", zone: "zone", cloudflareToken: "purge",
    fetchImplementation: async (url, init) => {
      if (url.endsWith("/api/cache/revalidate")) return json({ ok: true });
      if (url.includes("purge_cache")) return json({ success: true });
      if (files) return files.fetchImplementation(url, init);
      return url.includes("api.github.com") ? json({ object: { sha } }) : json({ ok: true, build: { sha } });
    },
  };
}

function refreshCompletionClient() {
  const client = ackClient();
  const query = client.query;
  client.query = async (text, values) => {
    if (text.includes("select signing_key")) {
      client.calls.push({ text, values });
      return { rows: [{ signing_key: "cache-key" }] };
    }
    return query(text, values);
  };
  return client;
}

test("real pg checkout handles a fatal response in the ready packet during snapshot and retry acquisition", async t => {
  for (const phase of ["snapshot", "retry"]) await t.test(phase, async () => {
    // A child process makes an uncaught client error an observable failure.
    // The local peer speaks only enough PostgreSQL to exercise real checkout.
    const source = `
      import assert from 'node:assert/strict';
      import { createServer } from 'node:net';
      import { EventEmitter } from 'node:events';
      import pg from 'pg';
      import { refreshCommittedContent } from ${JSON.stringify(new URL("../../scripts/stack127/frontend/content-queue.mjs", import.meta.url).href)};
      const sha = ${JSON.stringify(sha)};
      const revision = ${JSON.stringify(revision)};
      const event = ${JSON.stringify(event)};
      const pages = ${JSON.stringify(pages)};
      const captureClient = ${captureClient.toString()};
      const original = new Error('Original build failure');
      const phase = ${JSON.stringify(phase)};
      const packet = (type, body) => {
        const header = Buffer.alloc(5);
        header.write(type); header.writeInt32BE(body.length + 4, 1);
        return Buffer.concat([header, body]);
      };
      let connections = 0, builds = 0;
      const server = createServer(socket => {
        connections++;
        socket.on('error', () => {});
        socket.once('data', () => socket.end(Buffer.concat([
          packet('R', Buffer.alloc(4)), packet('Z', Buffer.from('I')),
          packet('E', Buffer.from('SFATAL\\0C57P01\\0MCheckout terminated\\0\\0')),
        ])));
      });
      await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
      const realPool = new pg.Pool({ host:'127.0.0.1', port:server.address().port,
        user:'test', database:'test', password:'unused', ssl:false,
        connectionTimeoutMillis:2000, max:1 });
      const pool = new EventEmitter();
      realPool.on('error', error => pool.emit('error', error));
      let checkouts = 0;
      pool.connect = callback => {
        if (phase === 'retry' && checkouts++ === 0) {
          const client = new pg.Client();
          client.query = captureClient().query;
          client.release = destroy => assert.equal(destroy, true);
          if (callback) { callback(null, client); return; }
          return Promise.resolve(client);
        }
        return realPool.connect(callback);
      };
      try {
        await assert.rejects(refreshCommittedContent(pool, { hosting:'cloudflare', sha,
          directory:'/unused', token:'read',
          fetchImplementation: async url => Response.json(url.includes('api.github.com')
            ? {object:{sha}} : {ok:true,build:{sha}}),
          buildDeploy: async () => { builds++; throw original; },
        }), error => phase === 'retry' ? error === original
          : error.code === '57P01' && error.message === 'Checkout terminated');
        assert.equal(builds, phase === 'retry' ? 1 : 0);
        assert.equal(connections, 1);
      } finally {
        await realPool.end();
        await new Promise(resolve => server.close(resolve));
      }
    `;
    await promisify(execFile)(process.execPath, ["--input-type=module", "--eval", source], { timeout: 10000 });
  });
});

test("the publishing callback is inactive by default and records failed captured edits on a fresh connection", async () => {
  assert.deepEqual(await refreshCommittedContent(null, { hosting: "legacy" }), { skipped: true, hosting: "legacy" });
  const client = captureClient();
  const failure = captureClient();
  const pool = refreshPool(client, failure);
  await assert.rejects(refreshCommittedContent(pool, { ...refreshOptions(),
    buildDeploy: async captured => {
      assert.equal(client.calls.at(-1).text, "commit");
      assert.equal(captured.events[0].created_at, event.created_at);
      assert.equal(pool.clients[0].discarded, true);
      throw new Error("Build failed");
    },
  }), /Build failed/);
  const retry = failure.calls.at(-1);
  assert.match(retry.text, /update public.stack127_revalidation_events/);
  assert.equal(JSON.parse(retry.values[0])[0].created_at, event.created_at);
  assert.equal(pool.clients.length, 2);
  assert(pool.clients.every(connection => connection.discarded));
  assert(client.calls.every(call => !/update |delete |insert /i.test(call.text)));
});

test("build holds no connection, late async client errors are handled, and completion uses a fresh client", async () => {
  const files = await fixture();
  const captured = captureClient();
  const completion = refreshCompletionClient();
  const pool = refreshPool(captured, completion);
  try {
    const result = await refreshCommittedContent(pool, { ...refreshOptions(files), buildDeploy: async () => {
      assert.equal(pool.clients.length, 1);
      assert(pool.clients.every(client => client.discarded));
      // An error outside a query promise must not escape as an uncaught event,
      // even when the old socket finishes closing during the build pause.
      await new Promise(resolve => setImmediate(() => {
        pool.clients[0].emit("error", new Error("Late socket close"));
        resolve();
      }));
      assert.equal(completion.calls.length, 0);
    } });
    assert.deepEqual(result, { acknowledged: 1, captured: 1 });
    assert.equal(completion.queued, null);
    assert.equal(pool.clients.length, 2);
    assert(pool.clients.every(client => client.discarded));
    assert.equal(pool.listenerCount("error"), 0);
  } finally { await files.close(); }
});

test("async disconnect during completion keeps edits queued and records retry with a third client", async () => {
  const files = await fixture();
  const completion = refreshCompletionClient();
  const retry = captureClient();
  const pool = refreshPool(captureClient(), completion, retry);
  const disconnect = new Error("Connection terminated unexpectedly");
  const options = refreshOptions(files);
  let disconnected = false;
  try {
    await assert.rejects(refreshCommittedContent(pool, { ...options, buildDeploy: async () => {},
      fetchImplementation: async (url, init) => {
        if (url.endsWith("/api/cache/revalidate")) {
          await new Promise(resolve => setImmediate(() => {
            assert.equal(pool.clients[1].discarded, false);
            pool.clients[1].emit("error", disconnect);
            disconnected = true;
            resolve();
          }));
        }
        return options.fetchImplementation(url, init);
      },
    }), error => error === disconnect);
    assert.equal(disconnected, true);
    assert.equal(completion.queued, event);
    assert(completion.calls.every(call => !/delete |insert |update |^begin$/i.test(call.text)));
    assert.equal(pool.clients.length, 3);
    assert(pool.clients.every(client => client.discarded));
    assert.match(retry.calls.at(-1).text, /update public.stack127_revalidation_events/);
    assert.equal(retry.calls.at(-1).values[1], String(disconnect));
  } finally { await files.close(); }
});

test("async pool errors during a paused build stay in the failure path and preserve the queue", async () => {
  const retry = captureClient();
  const pool = refreshPool(captureClient(), retry);
  const disconnect = new Error("Idle pool connection lost");
  await assert.rejects(refreshCommittedContent(pool, { ...refreshOptions(), buildDeploy: async () => {
    assert(pool.clients.every(client => client.discarded));
    await new Promise(resolve => setImmediate(() => { pool.emit("error", disconnect); resolve(); }));
  } }), error => error === disconnect);
  assert.equal(pool.clients.length, 2);
  assert(pool.clients.every(client => client.discarded));
  assert.equal(retry.calls.length, 1);
  assert.match(retry.calls[0].text, /update public.stack127_revalidation_events/);
  assert.equal(retry.calls[0].values[1], String(disconnect));
});

test("retry connection, query, and async errors preserve the original refresh failure", async t => {
  const messages = [];
  t.mock.method(console, "error", message => { messages.push(message); });
  for (const mode of ["connect", "query", "async"]) {
    const original = new Error(`Build failed before ${mode} retry failure`);
    const retryError = new Error(`Retry ${mode} failed`);
    let pool;
    const retry = mode === "connect" ? retryError : { async query() {
      if (mode === "query") throw retryError;
      await new Promise(resolve => setImmediate(() => { pool.clients[1].emit("error", retryError); resolve(); }));
      return { rows: [] };
    } };
    pool = refreshPool(captureClient(), retry);
    await assert.rejects(refreshCommittedContent(pool, { ...refreshOptions(), buildDeploy: async () => { throw original; } }), error => error === original);
    assert.equal(pool.attempts, 2, "Failed retry writes must not be repeated blindly");
    assert(pool.clients.every(client => client.discarded));
    assert(messages.at(-1).includes(retryError.message));
  }
});

test("the publishing callback dry run captures without building, deploying, or writing", async () => {
  const client = captureClient();
  const pool = refreshPool(client);
  const result = await refreshCommittedContent(pool, { hosting: "cloudflare", sha, directory: "/unused", token: "read", dryRun: true,
    fetchImplementation: async url => url.includes("api.github.com") ? json({ object: { sha } }) : json({ ok: true, build: { sha } }),
    buildDeploy: () => assert.fail("Unexpected build or deploy"),
  });
  assert.equal(result.acknowledged, 0);
  assert.equal(result.captured, 1);
  assert(client.calls.every(call => !/update |delete |insert /i.test(call.text)));
  assert.equal(pool.clients.length, 1);
  assert.equal(pool.clients[0].discarded, true);
});

// Exercise the real Edge Function entry point without a Supabase connection.
// Deno's environment, postgres, fetch, and waitUntil are the external boundaries.
async function runWorker(environment, githubStatus = 204, queueMinutes = 0) {
  const source = await readFile(new URL("../../supabase/functions/cache-worker/index.ts", import.meta.url), "utf8");
  const queries = [];
  const requests = [];
  const work = [];
  let handler;
  const original = { Deno: globalThis.Deno, EdgeRuntime: globalThis.EdgeRuntime, fetch: globalThis.fetch };
  globalThis.__frontendWorkerPostgres = () => function sql(strings, ...values) {
    const text = strings.join("?");
    queries.push({ text, values });
    if (text.includes("select signing_key")) return Promise.resolve([{ signing_key: "cache-key" }]);
    if (text.includes("returning 1")) return Promise.resolve([{ id: true }]);
    if (text.includes("last_reconcile_at")) return Promise.resolve([{ last_reconcile_at: new Date().toISOString() }]);
    if (text.includes("entity_type <> 'self_host_app'")) return Promise.resolve([event]);
    if (text.includes("count(*)::int as pending")) return Promise.resolve([{ pending: 1, minutes: queueMinutes }]);
    if (text.includes("alert_issue_number")) return Promise.resolve([{ alert_issue_number: null }]);
    return Promise.resolve([]);
  };
  globalThis.Deno = { env: { get: name => environment[name] }, serve: fn => { handler = fn; } };
  globalThis.EdgeRuntime = { waitUntil: promise => work.push(promise) };
  globalThis.fetch = async (url, init = {}) => {
    requests.push({ url, init });
    if (!url.includes("api.github.com")) return json({}, 503);
    if (url.endsWith("/issues") && init.method === "POST") return json({ number: 42 });
    return init.method === "POST" ? new Response(null, { status: githubStatus }) : json({ total_count: 0, workflow_runs: [] });
  };
  try {
    let compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 } }).outputText;
    compiled = compiled.replace('import postgres from "npm:postgres@3.4.7";', "const postgres = globalThis.__frontendWorkerPostgres;");
    compiled = compiled.replaceAll(/from "(\.\.[^"]+)"/g, (_match, relative) => `from "${new URL(relative, new URL("../../supabase/functions/cache-worker/index.ts", import.meta.url)).href}"`);
    await import(`data:text/javascript;base64,${Buffer.from(compiled + `\n// ${Math.random()}`).toString("base64")}`);
    const token = createHmac("sha256", "cache-key").update("stack127-cache-worker-v1").digest("hex");
    assert.equal((await handler(new Request("https://example.invalid/functions/v1/cache-worker", { method: "POST", headers: { Authorization: `Bearer ${token}` } }))).status, 202);
    await Promise.all(work);
    return { queries, requests };
  } finally {
    Object.assign(globalThis, original);
    delete globalThis.__frontendWorkerPostgres;
  }
}

test("the Edge Function dry run never leases or changes queue state", async () => {
  const result = await runWorker({ CACHE_WORKER_DRY_RUN: "1", STACK127_FRONTEND_HOSTING: "cloudflare" });
  assert.equal(result.requests.length, 0);
  assert(result.queries.every(query => !/update |delete |insert /i.test(query.text)));
});

test("Cloudflare worker dispatch success holds its lease and leaves the queue intact", async () => {
  const result = await runWorker({ STACK127_FRONTEND_HOSTING: "cloudflare", GITHUB_FRONTEND_TOKEN: "scoped" });
  assert.equal(result.requests.filter(request => request.init.method === "POST").length, 1);
  assert(result.requests.every(request => request.url.includes("api.github.com")));
  assert(result.queries.every(query => !/delete from public.stack127_revalidation_events|insert into public.stack127_cache_processed/.test(query.text)));
  const release = result.queries.findLast(query => query.text.includes("lease_id = null"));
  assert.equal(release.values[0], true);
  const observation = result.queries.find(query => query.text.includes("healthy_since = null") && query.text.includes("last_check_at = now()"));
  assert(observation);
  assert(!observation.text.includes("2 minutes"));
  assert(observation.values.includes(30));
  assert(result.queries.every(query => !query.text.includes("last_success_at=now()")));
});

test("Cloudflare queue alerts wait 30 minutes while legacy alerts still wait five", async () => {
  const environment = { STACK127_FRONTEND_HOSTING: "cloudflare", GITHUB_FRONTEND_TOKEN: "scoped", GITHUB_ALERT_TOKEN: "existing-alert-token" };
  const waiting = await runWorker(environment, 204, 29);
  assert(waiting.requests.every(request => !request.url.endsWith("/issues")));
  const late = await runWorker(environment, 204, 30);
  assert(late.requests.some(request => request.url.endsWith("/issues")));
  const legacy = await runWorker({ GITHUB_ALERT_TOKEN: "existing-alert-token" }, 204, 5);
  assert(legacy.requests.some(request => request.url.endsWith("/issues")));
});

test("Cloudflare worker dispatch errors retry the captured version without acknowledgement", async () => {
  const result = await runWorker({ STACK127_FRONTEND_HOSTING: "cloudflare", GITHUB_FRONTEND_TOKEN: "scoped" }, 401);
  assert(result.queries.some(query => query.text.includes("attempts = event.attempts + 1") && query.text.includes("event.created_at = done.created_at")));
  assert(result.queries.every(query => !/delete from public.stack127_revalidation_events|insert into public.stack127_cache_processed/.test(query.text)));
});

test("failed dispatches still open the overdue content alert", async () => {
  const result = await runWorker({
    STACK127_FRONTEND_HOSTING: "cloudflare", GITHUB_FRONTEND_TOKEN: "scoped", GITHUB_ALERT_TOKEN: "existing-alert-token",
  }, 401, 30);
  const alert = result.requests.find(request => request.url.endsWith("/issues") && request.init.method === "POST");
  assert(alert);
  assert.match(JSON.parse(alert.init.body).body, /HTTP 401/);
  assert(result.queries.every(query => !/delete from public.stack127_revalidation_events|insert into public.stack127_cache_processed/.test(query.text)));
});

test("without the hosting secret the Edge Function still calls legacy Next.js revalidation", async () => {
  const result = await runWorker({});
  assert(result.requests.some(request => request.url.endsWith("/api/cache/revalidate")));
  assert(result.requests.every(request => !request.url.includes("api.github.com")));
});

test("export proofs and public verification handle legacy /labs redirect and inherited /products before Step 4", async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "stack127-queue-labs-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const labsEvent = { ...event, slug: "labs" };
  const labsPages = [
    { slug: "", is_published: true, is_indexable: true, page_family: "site", has_content: true, revision },
    { slug: "labs", is_published: true, is_indexable: true, page_family: "site", has_content: true, revision },
  ];
  const snap = {
    schema_version: 1,
    sha,
    captured_at: revision,
    build_required: true,
    events: [labsEvent],
    pages: labsPages,
    targets: targetsForEvents([labsEvent]),
    launch_revision: "unpublished",
  };
  const indexHtml = `<!doctype html><html><head><link rel="canonical" href="https://stack127.com/"><meta name="stack127-content-revision" content="${revision}"></head><body><main>home</main></body></html>`;
  const productsHtml = `<!doctype html><html><head><link rel="canonical" href="https://stack127.com/products"><meta name="robots" content="noindex, follow"><meta name="stack127-content-revision" content="${revision}"></head><body><main>products</main></body></html>`;
  const sitemapXml = `<urlset><url><loc>https://stack127.com/</loc></url></urlset>`;
  const robotsTxt = "User-agent: *\nAllow: /\n";
  const releaseJson = JSON.stringify({ sha });
  await writeFile(path.join(directory, "index.html"), indexHtml);
  await writeFile(path.join(directory, "products.html"), productsHtml);
  await writeFile(path.join(directory, "404.html"), "<html>404</html>");
  await writeFile(path.join(directory, "sitemap.xml"), sitemapXml);
  await writeFile(path.join(directory, "robots.txt"), robotsTxt);
  await writeFile(path.join(directory, "frontend-release.json"), releaseJson);
  await writeFile(path.join(directory, "_redirects"), "/labs /products 308\n");

  const proofs = await exportProofs(snap, directory);
  assert.ok(proofs.some(p => p.path === "/labs" && p.status === 308 && p.location === "/products"));
  assert.ok(proofs.some(p => p.path === "/products" && p.status === 200));

  const bodyByPath = new Map([
    ["/", indexHtml],
    ["/products", productsHtml],
    ["/sitemap.xml", sitemapXml],
    ["/robots.txt", robotsTxt],
    ["/frontend-release.json", releaseJson],
  ]);
  await verifyPublicAssets(snap, directory, {
    fetchImplementation: async (url) => {
      const { pathname } = new URL(url);
      if (pathname === "/labs") {
        return new Response(null, { status: 308, headers: { location: "/products" } });
      }
      return new Response(bodyByPath.get(pathname) ?? "not found", {
        status: bodyByPath.has(pathname) ? 200 : 404,
        headers: { "x-stack127-frontend-sha": sha },
      });
    },
  });
});
