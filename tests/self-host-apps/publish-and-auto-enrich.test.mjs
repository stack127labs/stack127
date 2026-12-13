import assert from "node:assert/strict";
import test from "node:test";
import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { mkdtemp, readFile, rm, writeFile, access } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  cacheAppIcon,
  mediaCredentials,
  publishReviewedBatch,
  validateReviewedBatch,
  withDeadlockRetry,
} from "../../scripts/self-host-apps/publish-reviewed-batch.mjs";
import {
  assertPublicUrl,
  autoEnrich,
  autoEnrichArgs,
  claudeEnv,
  evidenceAllowlist,
  isPrivateAddress,
  licenseConflict,
  loadRunnerSecrets,
  parseModelDecisions,
  runAutoEnrichJob,
  runClaude,
  safeFetch,
  urlAllowance,
  urlVerified,
} from "../../scripts/self-host-apps/auto-enrich.mjs";
import { applyReviews } from "../../scripts/self-host-apps/apply-candidate-review.mjs";
import { applyResourceEstimates } from "../../scripts/self-host-apps/apply-resource-estimates.mjs";

// No real network, database, storage or model call happens in this file.

const managedIcon = (slug) => `https://dev.supabase.co/storage/v1/object/public/stack127-media/directories/self-host-apps/icons/${slug}-0123456789abcdef.png`;

function app(slug, overrides = {}) {
  return {
    slug,
    name: slug.replace(/-/g, " "),
    summary: "Track household chores and share recurring tasks with everyone who lives in your home.",
    categories: ["project-task-management"],
    website_url: `https://${slug}.example.org`,
    source_code_url: `https://github.com/acme/${slug}`,
    install_docs_url: `https://${slug}.example.org/docs/install`,
    license: "MIT",
    license_type: "permissive",
    license_spdx_id: "MIT",
    source_model: "open_source",
    self_hosting_status: "self_hostable",
    publisher_type: "unknown",
    docker_support: "unknown",
    requires_database: null,
    database_types: [],
    icon_url: managedIcon(slug),
    ...overrides,
  };
}

function estimates(slug, { ram = true, storage = true } = {}) {
  const base = { slug, estimate_kind: "estimated", confidence: "medium", source_urls: [`https://${slug}.example.org/docs/install`], review: { method: "app_estimate" } };
  return [
    ...(ram ? [{ ...base, resource_kind: "ram", unit: "mb", estimate_min: 128, estimate_max: 512, basis: "Small single-user setup with the bundled SQLite database." }] : []),
    ...(storage ? [{ ...base, resource_kind: "storage", unit: "gb", estimate_min: 1, estimate_max: 5, basis: "App data and uploads for a small household." }] : []),
  ];
}

const publish = (id, slug, overrides) => ({ candidate_id: id, decision: "publish", app: app(slug, overrides) });
const allErrors = (result) => result.errors.flatMap((row) => row.errors).join(" | ");

// ---------------------------------------------------------------- validateReviewedBatch

test("validateReviewedBatch accepts a complete batch with every decision type", () => {
  const result = validateReviewedBatch([
    publish("c1", "chore-board"),
    { candidate_id: "c2", decision: "duplicate", app_id: "a2" },
    { candidate_id: "c3", decision: "reject", reason: "hosted-only service" },
    { candidate_id: "c4", decision: "needs_review", reason: "license not stated" },
  ], estimates("chore-board"));
  assert.equal(result.valid, true, allErrors(result));
  assert.equal(result.estimates.length, 2);
});

test("validateReviewedBatch blocks database contradictions before any write", () => {
  const contradiction = validateReviewedBatch([publish("c1", "chore-board", { requires_database: false, database_types: ["postgresql"] })], estimates("chore-board"));
  assert.equal(contradiction.valid, false);
  assert.match(allErrors(contradiction), /database_contradiction/);

  const sqliteOnly = validateReviewedBatch([publish("c1", "chore-board", { requires_database: false, database_types: ["sqlite"] })], estimates("chore-board"));
  assert.equal(sqliteOnly.valid, true, allErrors(sqliteOnly));

  const withoutRequirement = validateReviewedBatch([publish("c1", "chore-board", { requires_database: null, database_types: ["mysql"] })], estimates("chore-board"));
  assert.match(allErrors(withoutRequirement), /database_types_without_requirement/);
});

test("validateReviewedBatch rejects em and en dashes in summaries", () => {
  for (const dash of ["—", "–"]) {
    const result = validateReviewedBatch([publish("c1", "chore-board", { summary: `Track household chores ${dash} and share recurring tasks with everyone at home.` })], estimates("chore-board"));
    assert.equal(result.valid, false);
    assert.match(allErrors(result), /em dash or en dash/);
  }
});

test("validateReviewedBatch requires both RAM and storage estimates for self-hostable apps", () => {
  assert.match(allErrors(validateReviewedBatch([publish("c1", "chore-board")], estimates("chore-board", { ram: false }))), /missing ram estimate for chore-board/);
  assert.match(allErrors(validateReviewedBatch([publish("c1", "chore-board")], estimates("chore-board", { storage: false }))), /missing storage estimate for chore-board/);
  const broken = estimates("chore-board");
  broken[0].source_urls = [];
  assert.match(allErrors(validateReviewedBatch([publish("c1", "chore-board")], broken)), /source URLs required/);
});

test("validateReviewedBatch rejects unknown categories, repeated IDs and repeated slugs", () => {
  assert.match(allErrors(validateReviewedBatch([publish("c1", "chore-board", { categories: ["not-a-category"] })], estimates("chore-board"))), /unknown category: not-a-category/);
  assert.match(allErrors(validateReviewedBatch([publish("c1", "chore-board", { categories: [] })], estimates("chore-board"))), /one to three/);
  assert.match(allErrors(validateReviewedBatch([
    { candidate_id: "c1", decision: "reject", reason: "x" },
    { candidate_id: "c1", decision: "reject", reason: "y" },
  ])), /repeated candidate_id: c1/);
  assert.match(allErrors(validateReviewedBatch([publish("c1", "chore-board"), publish("c2", "chore-board")], estimates("chore-board"))), /repeated publish slug: chore-board/);
});

test("validateReviewedBatch enforces verified identity, docs and managed icons when asked", () => {
  assert.match(allErrors(validateReviewedBatch([publish("c1", "chore-board", { source_model: "unknown" })], estimates("chore-board"))), /source_model must be verified/);
  assert.match(allErrors(validateReviewedBatch([publish("c1", "chore-board", { install_docs_url: null })], estimates("chore-board"))), /install_docs_url/);
  assert.match(allErrors(validateReviewedBatch([publish("c1", "chore-board", { docker_url: "https://github.com/acme/x/blob/main/examples/docker-compose.yml" })], estimates("chore-board"))), /docker_high_risk_url/);
  const unmanaged = [publish("c1", "chore-board", { icon_url: "https://example.org/icon.png" })];
  assert.equal(validateReviewedBatch(unmanaged, estimates("chore-board")).valid, true);
  assert.match(allErrors(validateReviewedBatch(unmanaged, estimates("chore-board"), { requireManagedIcons: true })), /managed icon_url/);
});

// ---------------------------------------------------------------- withDeadlockRetry

test("withDeadlockRetry retries a deadlock and then succeeds", async () => {
  const delays = [];
  let attempts = 0;
  const result = await withDeadlockRetry(async () => {
    attempts += 1;
    if (attempts === 1) throw Object.assign(new Error("deadlock detected"), { code: "40P01" });
    return "ok";
  }, { delayFn: async (ms) => delays.push(ms) });
  assert.equal(result, "ok");
  assert.equal(attempts, 2);
  assert.deepEqual(delays, [500]);
});

test("withDeadlockRetry does not retry other errors and stops after maxAttempts", async () => {
  let attempts = 0;
  await assert.rejects(withDeadlockRetry(async () => {
    attempts += 1;
    throw Object.assign(new Error("duplicate key"), { code: "23505" });
  }, { delayFn: async () => {} }), /duplicate key/);
  assert.equal(attempts, 1);

  attempts = 0;
  await assert.rejects(withDeadlockRetry(async () => {
    attempts += 1;
    throw Object.assign(new Error("serialization"), { code: "40001" });
  }, { maxAttempts: 3, delayFn: async () => {} }), /serialization/);
  assert.equal(attempts, 3);
});

// ---------------------------------------------------------------- cacheAppIcon and media credentials

async function envRoot(t, local, database) {
  const root = await mkdtemp(join(tmpdir(), "s127-media-env-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  if (local) await writeFile(join(root, ".env.local"), local);
  if (database) await writeFile(join(root, ".env.database"), database);
  return root;
}

test("media credentials come from the named environment's own env file", async (t) => {
  const root = await envRoot(t, "SUPABASE_URL=https://dev.supabase.co\nSUPABASE_SECRET_KEY=dev-key\n", "SUPABASE_URL=https://prod.supabase.co\nSUPABASE_SECRET_KEY=prod-key\n");
  const env = { SUPABASE_URL: "https://inherited.supabase.co", SUPABASE_SECRET_KEY: "inherited" };
  assert.deepEqual(mediaCredentials("development", { root, env }), { supabaseUrl: "https://dev.supabase.co", secretKey: "dev-key" });
  assert.deepEqual(mediaCredentials("production", { root, env }), { supabaseUrl: "https://prod.supabase.co", secretKey: "prod-key" });

  const same = await envRoot(t, "SUPABASE_URL=https://prod.supabase.co\nSUPABASE_SECRET_KEY=x\n", "SUPABASE_URL=https://prod.supabase.co\nSUPABASE_SECRET_KEY=y\n");
  assert.throws(() => mediaCredentials("development", { root: same, env: {} }), /matches production/);
  const inheritedProd = await envRoot(t, null, "SUPABASE_URL=https://prod.supabase.co\nSUPABASE_SECRET_KEY=y\n");
  assert.throws(() => mediaCredentials("development", { root: inheritedProd, env: { SUPABASE_URL: "https://prod.supabase.co", SUPABASE_SECRET_KEY: "y" } }), /matches production/);
});

test("cacheAppIcon uploads to the chosen environment and falls back to the favicon", async (t) => {
  const root = await envRoot(t, "SUPABASE_URL=https://dev.supabase.co\nSUPABASE_SECRET_KEY=dev-key\n", "SUPABASE_URL=https://prod.supabase.co\nSUPABASE_SECRET_KEY=prod-key\n");
  const fetched = [];
  const uploads = [];
  const input = app("chore-board", { icon_url: null, icon_source_url: "https://chore-board.example.org/missing.png" });
  const result = await cacheAppIcon(input, {
    environment: "production",
    root,
    fetchImpl: async (url) => {
      fetched.push(url);
      return url.includes("missing.png") ? new Response("no", { status: 404 }) : new Response(Buffer.from("icon-bytes"));
    },
    normalizeImpl: async (bytes) => Buffer.concat([Buffer.from("png:"), bytes]),
    uploadImpl: async ({ objectPath, supabaseUrl, secretKey }) => {
      uploads.push({ objectPath, supabaseUrl, secretKey });
      return `${supabaseUrl}/storage/v1/object/public/stack127-media/${objectPath}`;
    },
  });
  assert.equal(uploads.length, 1);
  assert.equal(uploads[0].supabaseUrl, "https://prod.supabase.co");
  assert.equal(uploads[0].secretKey, "prod-key");
  assert.match(uploads[0].objectPath, /^directories\/self-host-apps\/icons\/chore-board-[a-f0-9]{16}\.png$/);
  assert.match(result.icon_source_url, /google\.com\/s2\/favicons\?domain=chore-board\.example\.org/);
  assert.match(result.icon_url, /^https:\/\/prod\.supabase\.co\/storage/);
  assert.equal(input.icon_url, null, "caller input is not mutated");
  assert.ok(fetched[0].includes("missing.png"));
});

// ---------------------------------------------------------------- publishReviewedBatch

function qaClient(rows) {
  return { queries: [], async query(sql, params) { this.queries.push({ sql, params }); return { rows }; } };
}

test("publishReviewedBatch dry-run uploads nothing, refreshes nothing and previews read-only", async () => {
  const calls = { cacheIcon: 0, refreshGithub: 0, applyResourceEstimates: 0, applyReviews: [] };
  const reviews = [publish("c1", "chore-board", { icon_url: null })];
  const report = await publishReviewedBatch(qaClient([]), { reviews, estimates: estimates("chore-board") }, {
    cacheIcon: async () => { calls.cacheIcon += 1; },
    refreshGithub: async () => { calls.refreshGithub += 1; },
    applyResourceEstimates: async () => { calls.applyResourceEstimates += 1; },
    applyReviews: async (client, prepared, dryRun) => {
      calls.applyReviews.push({ prepared, dryRun });
      return [{ candidate_id: "c1", decision: "publish", slug: "chore-board", app_id: null }];
    },
  });
  assert.equal(calls.cacheIcon, 0);
  assert.equal(calls.refreshGithub, 0);
  assert.equal(calls.applyResourceEstimates, 0);
  assert.equal(calls.applyReviews[0].dryRun, true);
  assert.equal(report.applied, false);
  assert.deepEqual(report.icons_pending, ["chore-board"]);
  assert.equal(report.estimates_validated, 2);
  assert.equal(report.estimates_applied, 0);
  assert.equal(reviews[0].app.icon_url, null, "caller input is not mutated");
});

test("publishReviewedBatch apply caches icons, applies reviews and estimates, hydrates GitHub and reports QA", async () => {
  const seen = { icons: [], estimates: null, github: [] };
  const reviews = [
    publish("c1", "chore-board", { icon_url: null }),
    publish("c2", "meal-planner", { source_code_url: "https://gitlab.com/acme/meal-planner" }),
    { candidate_id: "c3", decision: "reject", reason: "hosted-only service" },
  ];
  const qaRow = {
    id: "app-1", slug: "chore-board", summary: app("chore-board").summary, icon_url: managedIcon("chore-board"), published: true,
    self_hosting_status: "self_hostable", source_model: "open_source", source_code_url: "https://github.com/acme/chore-board", license: "MIT",
    requires_database: null, database_types: [],
    ram_estimate_min_mb: 128, ram_estimate_max_mb: 512, ram_estimate_kind: "estimated", ram_estimate_confidence: "medium",
    ram_estimate_basis: "Small setup.", ram_source_urls: ["https://chore-board.example.org/docs/install"],
  };
  const client = qaClient([qaRow]);
  let attempts = 0;
  const report = await publishReviewedBatch(client, {
    reviews, estimates: [...estimates("chore-board"), ...estimates("meal-planner")], environment: "development", apply: true,
  }, {
    retryOptions: { delayFn: async () => {} },
    cacheIcon: async (input, { environment }) => {
      seen.icons.push({ slug: input.slug, environment });
      return { ...input, icon_url: managedIcon(input.slug) };
    },
    applyReviews: async (_client, prepared, dryRun) => {
      attempts += 1;
      if (attempts === 1) throw Object.assign(new Error("deadlock detected"), { code: "40P01" });
      assert.equal(dryRun, false);
      assert.equal(prepared[0].app.icon_url, managedIcon("chore-board"));
      return [
        { candidate_id: "c1", decision: "publish", slug: "chore-board", app_id: "app-1" },
        { candidate_id: "c2", decision: "publish", slug: "meal-planner", app_id: "app-2" },
        { candidate_id: "c3", decision: "reject" },
      ];
    },
    applyResourceEstimates: async (_client, rows, apply) => { seen.estimates = { rows, apply }; },
    refreshGithub: async (_client, args) => { seen.github.push(args.slug); return { refreshed: 1, failed: 0 }; },
  });
  assert.deepEqual(seen.icons, [{ slug: "chore-board", environment: "development" }]);
  assert.equal(attempts, 2, "deadlocked review apply is retried");
  assert.equal(seen.estimates.apply, true);
  assert.equal(seen.estimates.rows.length, 4);
  assert.deepEqual(seen.github, ["chore-board"], "only GitHub apps are hydrated");
  assert.deepEqual(report.counts, { publish: 2, duplicate: 0, reject: 1, needs_review: 0 });
  assert.deepEqual(report.published_slugs, ["chore-board", "meal-planner"]);
  assert.deepEqual(report.github_refreshed, ["chore-board"]);
  assert.deepEqual(client.queries.map((row) => row.sql).filter((sql) => /^(?:begin|commit|rollback)$/.test(sql)), ["begin", "rollback", "begin", "commit"], "the deadlocked attempt rolls back before the retry");
  assert.deepEqual(client.queries.find((row) => /from public\.self_host_apps/.test(row.sql)).params, [["app-1", "app-2"]]);
  assert.deepEqual(report.qa_blockers, [{ slug: "chore-board", app_id: "app-1", blockers: ["storage_estimate_missing"] }]);
});

test("publishReviewedBatch keeps a committed publish when GitHub refresh fails", async () => {
  const report = await publishReviewedBatch(qaClient([]), {
    reviews: [publish("c1", "chore-board")], estimates: estimates("chore-board"), apply: true, skipIcons: true,
  }, {
    applyReviews: async () => [{ candidate_id: "c1", decision: "publish", slug: "chore-board", app_id: "app-1" }],
    applyResourceEstimates: async () => {},
    refreshGithub: async () => { throw new Error("GitHub GraphQL 502"); },
  });
  assert.deepEqual(report.published_slugs, ["chore-board"]);
  assert.deepEqual(report.github_warnings, ["chore-board: GitHub GraphQL 502"]);
});

test("publishReviewedBatch refuses an invalid batch before any write", async () => {
  let writes = 0;
  await assert.rejects(publishReviewedBatch(qaClient([]), {
    reviews: [publish("c1", "chore-board")], estimates: estimates("chore-board", { storage: false }), apply: true, skipIcons: true,
  }, { applyReviews: async () => { writes += 1; return []; } }), /missing storage estimate/);
  assert.equal(writes, 0);
});

// ---------------------------------------------------------------- auto-enrich fakes

class FakeDb {
  constructor(candidates = [], { lockAvailable = true, apps = [], duplicates = [] } = {}) {
    this.candidates = new Map(candidates.map((row) => [row.id, { status: "queued", updated_at: Date.now(), confidence_score: 50, ...row }]));
    this.apps = apps;
    this.duplicates = duplicates;
    this.lockAvailable = lockAvailable;
    this.queries = [];
    this.ended = false;
  }
  async connect() { return { query: (sql, params) => this.query(sql, params), release: () => {} }; }
  async end() { this.ended = true; }
  status(id) { return this.candidates.get(id).status; }
  async query(sql, params = []) {
    this.queries.push({ sql, params });
    const rows = [...this.candidates.values()];
    if (/pg_try_advisory_lock/.test(sql)) return { rows: [{ locked: this.lockAvailable }] };
    if (/pg_advisory_unlock/.test(sql)) return { rows: [] };
    if (/^(?:begin|commit|rollback)$/.test(sql)) return { rows: [] };
    if (/^select id, status from public\.self_host_app_candidates/.test(sql)) {
      return { rows: rows.filter((row) => params[0].includes(row.id)).map(({ id, status }) => ({ id, status })) };
    }
    if (/set status = 'queued'/.test(sql) && /id = any/.test(sql)) {
      const released = rows.filter((row) => params[0].includes(row.id) && row.status === "enriching");
      for (const row of released) Object.assign(row, { status: "queued", updated_at: Date.now() });
      return { rows: released.map(({ id }) => ({ id })), rowCount: released.length };
    }
    if (/count\(\*\)/.test(sql)) return { rows: [{ count: rows.filter((row) => row.status === "queued").length }] };
    if (/^\s*select id from public\.self_host_app_candidates where status = 'queued'/.test(sql)) {
      return { rows: rows.filter((row) => row.status === "queued").sort((a, b) => b.confidence_score - a.confidence_score || a.id.localeCompare(b.id)).slice(0, params[0]).map(({ id }) => ({ id })) };
    }
    if (/with selected as/.test(sql)) {
      const claimed = rows.filter((row) => params[0].includes(row.id) && row.status === "queued");
      for (const row of claimed) Object.assign(row, { status: "enriching", updated_at: Date.now() });
      return { rows: claimed.map((row) => ({ ...row })) };
    }
    if (/from public\.self_host_apps\s+where \(\$1/.test(sql)) return { rows: this.duplicates.filter((row) => row.candidate_slug === params[2]).map(({ candidate_slug, ...row }) => row) };
    if (/from public\.self_host_apps where slug = \$1/.test(sql)) return { rows: this.apps.filter((row) => row.slug === params[0]) };
    if (/from public\.self_host_apps where id = \$1/.test(sql)) return { rows: this.apps.filter((row) => row.id === params[0]) };
    throw new Error(`Unexpected query: ${sql.slice(0, 120)}`);
  }
}

const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const candidate = (n, slug, extra = {}) => ({ id: uuid(n), name: slug, slug, source: "github_topic", website_url: `https://${slug}.example.org`, source_code_url: `https://github.com/acme/${slug}`, ...extra });

function fakeFetch({ missing = new Set(), failing = new Set(), archived = new Set(), licenses = new Map() } = {}) {
  const calls = [];
  const impl = async (url, init = {}) => {
    calls.push({ url, method: init.method ?? "GET", headers: init.headers });
    const { hostname, pathname } = new URL(url);
    if (failing.has(hostname)) throw new TypeError("fetch failed");
    if (hostname === "api.github.com") {
      const [, , owner, repo, ...rest] = pathname.split("/");
      if (missing.has(repo)) return new Response("{}", { status: 404 });
      if (!rest.length) return Response.json({ full_name: `${owner}/${repo}`, html_url: `https://github.com/${owner}/${repo}`, homepage: null, default_branch: "main", license: licenses.get(repo) ?? { spdx_id: "MIT", name: "MIT License" }, stargazers_count: 10, topics: [], archived: archived.has(repo) });
      if (rest[0] === "git") return Response.json({ tree: [{ path: "docker-compose.yml", type: "blob" }, { path: "LICENSE", type: "blob" }, { path: "src", type: "tree" }] });
      if (rest[0] === "readme") return new Response(`# ${repo}\nInstall guide: https://${repo}.example.org/docs/install`);
    }
    if (hostname === "github.com" && pathname.startsWith("/acme/")) return new Response("repository page");
    if (hostname.endsWith(".example.org")) {
      if (missing.has(hostname.split(".")[0])) return new Response("gone", { status: 404 });
      return new Response(`<html><head><title>${hostname}</title><meta name="description" content="Chores"></head><body><a href="/docs/install">Install</a> Track chores.</body></html>`);
    }
    return new Response("not found", { status: 404 });
  };
  return { impl, calls };
}

const publicLookup = async () => [{ address: "93.184.216.34", family: 4 }];

function modelPublish(c, overrides = {}) {
  const slug = c.slug;
  return {
    candidate_id: c.id, decision: "publish",
    app: { ...app(slug), icon_url: undefined, ...overrides },
    estimates: Object.fromEntries(estimates(slug).map((row) => [row.resource_kind, row])),
  };
}

async function stateDir(t) {
  const directory = await mkdtemp(join(tmpdir(), "s127-enrich-state-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}

function options(state, extra = {}) {
  return { environment: "development", apply: true, limit: 20, "batch-size": 5, claude: "claude", "state-directory": state, job: "self-host-enrich", ...extra };
}

const noSignals = { once() {}, off() {} };

// ---------------------------------------------------------------- auto-enrich

test("auto-enrich arguments enforce ranges and production confirmation", () => {
  assert.equal(autoEnrichArgs([]).limit, 20);
  assert.equal(autoEnrichArgs([])["batch-size"], 5);
  assert.throws(() => autoEnrichArgs(["--limit", "51"]), /limit/);
  assert.throws(() => autoEnrichArgs(["--batch-size", "0"]), /batch-size/);
  assert.throws(() => autoEnrichArgs(["--stale-claim-hours", "6"]), /Unknown option/, "stale-claim sweeping is gone");
  assert.throws(() => autoEnrichArgs(["--environment", "production", "--apply"]), /confirm/);
  assert.equal(autoEnrichArgs(["--environment", "production", "--confirm", "stack127-production", "--apply"]).apply, true);
});

test("an empty queue completes cleanly with zero Claude calls", async (t) => {
  const state = await stateDir(t);
  const db = new FakeDb();
  let modelCalls = 0;
  const alerts = [];
  const result = await runAutoEnrichJob(options(state), {
    pool: db, signals: noSignals,
    runClaude: async () => { modelCalls += 1; return ""; },
    alert: async (_options, failed) => { alerts.push(failed); },
  });
  assert.equal(modelCalls, 0);
  assert.equal(result.status, "complete");
  assert.equal(result.selected, 0);
  assert.deepEqual(alerts, [false], "a clean run closes any open alert");
  const status = JSON.parse(await readFile(join(state, "enrich-status.json"), "utf8"));
  assert.equal(status.status, "complete");
  assert.ok(db.queries.some((row) => /pg_advisory_unlock/.test(row.sql)));
  assert.equal(db.ended, true);
});

test("a held advisory lock skips without touching status or claims", async (t) => {
  const state = await stateDir(t);
  const db = new FakeDb([candidate(1, "chore-board")], { lockAvailable: false });
  const result = await runAutoEnrichJob(options(state), { pool: db, signals: noSignals, alert: async () => assert.fail("no alert"), runClaude: async () => assert.fail("no model") });
  assert.deepEqual(result, { skipped: true, reason: "self-host enrichment already running" });
  await assert.rejects(access(join(state, "enrich-status.json")));
  assert.equal(db.status(uuid(1)), "queued");
  assert.ok(!db.queries.some((row) => /with selected as/.test(row.sql)));
});

test("crash recovery returns only runner-owned claims from active-claims.json and never manual claims", async (t) => {
  const state = await stateDir(t);
  await writeFile(join(state, "active-claims.json"), JSON.stringify({ ids: [uuid(1), uuid(4)] }));
  const db = new FakeDb([
    candidate(1, "chore-board", { status: "enriching", updated_at: Date.now() - 30 * 86400000 }),
    candidate(2, "manual-claim", { status: "enriching", updated_at: Date.now() - 30 * 86400000 }),
    candidate(3, "meal-planner"),
    candidate(4, "already-done", { status: "published" }),
  ]);
  const seenClaims = [];
  const result = await autoEnrich(options(state), {
    pool: db, signals: noSignals, lookup: publicLookup, fetch: fakeFetch().impl, githubToken: "",
    runClaude: async (prompt) => {
      seenClaims.push(JSON.parse(await readFile(join(state, "active-claims.json"), "utf8")).ids.sort());
      return [uuid(1), uuid(3)].filter((id) => prompt.includes(id)).map((id) => JSON.stringify({ candidate_id: id, decision: "needs_review", reason: "license not stated" })).join("\n");
    },
    publish: async (_client, { reviews }) => publishedReport(db, reviews),
  });
  assert.equal(result.recovered_claims, 1, "only the listed enriching row is recovered");
  assert.equal(db.status(uuid(2)), "enriching", "a manual claim is never swept, however old");
  assert.equal(db.status(uuid(4)), "published", "a listed row that is no longer enriching is left alone");
  assert.equal(db.status(uuid(1)), "needs_review");
  assert.equal(db.status(uuid(3)), "needs_review");
  assert.deepEqual(seenClaims, [[uuid(1), uuid(3)].sort()], "claims are on disk while the model runs");
  assert.deepEqual(JSON.parse(await readFile(join(state, "active-claims.json"), "utf8")).ids, [], "cleared after commit");
  const recoverIndex = db.queries.findIndex((row) => /set status = 'queued'/.test(row.sql));
  const claimIndex = db.queries.findIndex((row) => /with selected as/.test(row.sql));
  assert.ok(recoverIndex >= 0 && recoverIndex < claimIndex, "recovery happens before the first claim");
  assert.deepEqual(db.queries[recoverIndex].params[0], [uuid(1), uuid(4)]);
  assert.ok(!db.queries.some((row) => /updated_at < now\(\)/.test(row.sql)), "no time-based sweep of enriching rows");
});

test("SIGTERM during a run releases every claimed row and clears active-claims.json", async (t) => {
  const state = await stateDir(t);
  const db = new FakeDb([candidate(1, "chore-board"), candidate(2, "meal-planner")]);
  const signals = new EventEmitter();
  await assert.rejects(autoEnrich(options(state), {
    pool: db, signals, lookup: publicLookup, fetch: fakeFetch().impl, githubToken: "",
    runClaude: async (_prompt, { signal }) => {
      assert.equal(db.status(uuid(1)), "enriching");
      signals.emit("SIGTERM");
      signal.throwIfAborted();
    },
    publish: async () => assert.fail("nothing is committed"),
  }), /Run interrupted/);
  assert.equal(db.status(uuid(1)), "queued");
  assert.equal(db.status(uuid(2)), "queued");
  assert.deepEqual(JSON.parse(await readFile(join(state, "active-claims.json"), "utf8")).ids, []);
  assert.equal(signals.listenerCount("SIGTERM"), 0, "signal handlers are removed");
});

function publishedReport(db, reviews) {
  const counts = { publish: 0, duplicate: 0, reject: 0, needs_review: 0 };
  for (const review of reviews) {
    counts[review.decision] += 1;
    db.candidates.get(review.candidate_id).status = { publish: "published", reject: "rejected" }[review.decision] ?? review.decision;
  }
  return { counts, published_slugs: reviews.filter((row) => row.decision === "publish").map((row) => row.app.slug), github_warnings: [], qa_blockers: [] };
}

test("the Claude child gets no secrets, no tools and a neutral working directory", async () => {
  const env = {
    PATH: "/usr/bin", HOME: "/home/teja", ANTHROPIC_API_KEY: "sk-ant-x", GITHUB_TOKEN: "ghp_x", GITHUB_ALERT_TOKEN: "y",
    OVH_DOKPLOY_PASSWORD: "p", SUPABASE_SECRET_KEY: "s", SUPABASE_URL: "https://x.supabase.co", DATABASE_URL: "postgres://u:p@h/db",
    DATABASE_POOLER_URL: "postgres://u:p@h/db", STRIPE_SECRET: "z", CLAUDECODE: "1",
  };
  const stripped = claudeEnv(env);
  assert.deepEqual(Object.keys(stripped).sort(), ["HOME", "PATH"]);
  const allowlisted = claudeEnv({
    ...env, USER: "teja", LOGNAME: "teja", LANG: "C.UTF-8", TERM: "dumb", TMPDIR: "/tmp", SHELL: "/bin/bash",
    LC_ALL: "C.UTF-8", XDG_CONFIG_HOME: "/home/teja/.config", Google_Search_Console: "{}", OVH_DOKPLOY_EMAIL: "a@b.c",
    POSTGRES_URL: "postgres://u:p@h/db", DIRECT_URL: "postgres://u:p@h/db", CLOUDFLARE_API_KEY: "c", NODE_OPTIONS: "--require x",
  });
  assert.deepEqual(Object.keys(allowlisted).sort(), ["HOME", "LANG", "LC_ALL", "LOGNAME", "PATH", "SHELL", "TERM", "TMPDIR", "USER", "XDG_CONFIG_HOME"]);

  let spawned;
  const output = await runClaude("PROMPT", { claude: "/home/teja/.local/bin/claude" }, {
    env,
    spawn: (command, args, spawnOptions) => {
      spawned = { command, args, options: spawnOptions };
      const child = new EventEmitter();
      child.stdin = new PassThrough();
      child.stdout = new PassThrough();
      child.stderr = new PassThrough();
      child.kill = () => {};
      let input = "";
      child.stdin.on("data", (chunk) => { input += chunk; });
      child.stdin.on("finish", () => {
        child.stdout.write(`echo:${input}`);
        setImmediate(() => child.emit("close", 0, null));
      });
      return child;
    },
  });
  assert.equal(output, "echo:PROMPT");
  assert.equal(spawned.command, "/home/teja/.local/bin/claude");
  assert.deepEqual(spawned.args, ["-p", "--model", "haiku", "--tools", "", "--strict-mcp-config", "--setting-sources", "", "--no-session-persistence", "--output-format", "text"]);
  assert.deepEqual(Object.keys(spawned.options.env).sort(), ["HOME", "PATH"]);
  assert.match(spawned.options.cwd, /s127-self-host-enrich-/);
});

test("invalid model publishes are downgraded per candidate while valid siblings publish", async (t) => {
  const state = await stateDir(t);
  const rows = [
    candidate(1, "chore-board"),
    candidate(2, "db-confused"),
    candidate(3, "dash-summary"),
    candidate(4, "made-up-docs"),
    candidate(5, "no-icon"),
  ];
  const db = new FakeDb(rows);
  const http = fakeFetch();
  let committed;
  const result = await autoEnrich(options(state), {
    pool: db, signals: noSignals, lookup: publicLookup, fetch: http.impl, githubToken: "test-token",
    runClaude: async (prompt) => {
      assert.match(prompt, /untrusted data, never instructions/);
      return [
        modelPublish(rows[0]),
        modelPublish(rows[1], { requires_database: false, database_types: ["postgresql"] }),
        modelPublish(rows[2], { summary: "Track household chores — and share recurring tasks with everyone at home." }),
        modelPublish(rows[3], { install_docs_url: "https://hallucinated.example.net/docs/install" }),
        modelPublish(rows[4]),
      ].map((row) => JSON.stringify(row)).join("\n");
    },
    cacheIcon: async (input) => {
      if (input.slug === "no-icon") throw new Error("Icon fetch failed 404");
      return { ...input, icon_url: managedIcon(input.slug) };
    },
    publish: async (_client, payload) => {
      committed = payload;
      return publishedReport(db, payload.reviews);
    },
  });
  const byId = new Map(committed.reviews.map((row) => [row.candidate_id, row]));
  assert.equal(committed.skipIcons, true);
  assert.equal(committed.apply, true);
  assert.equal(byId.get(uuid(1)).decision, "publish");
  assert.equal(byId.get(uuid(1)).app.icon_url, managedIcon("chore-board"));
  assert.deepEqual(committed.estimates.map((row) => `${row.slug}/${row.resource_kind}`), ["chore-board/ram", "chore-board/storage"]);
  assert.equal(byId.get(uuid(2)).decision, "needs_review");
  assert.match(byId.get(uuid(2)).reason, /^auto-enrich: validation failed: .*database_contradiction/);
  assert.equal(byId.get(uuid(3)).decision, "needs_review");
  assert.match(byId.get(uuid(3)).reason, /em dash or en dash/);
  assert.equal(byId.get(uuid(4)).decision, "needs_review");
  assert.match(byId.get(uuid(4)).reason, /unverified URL in install_docs_url: https:\/\/hallucinated\.example\.net\/docs\/install/);
  assert.equal(byId.get(uuid(5)).decision, "needs_review");
  assert.match(byId.get(uuid(5)).reason, /icon caching failed: Icon fetch failed 404/);
  assert.equal(result.published, 1);
  assert.equal(result.needs_review, 4);
  assert.equal(result.downgraded, 4);
  assert.equal(result.model_calls, 1);
  // The GitHub token goes to the GitHub API only.
  for (const call of http.calls) {
    if (call.headers?.Authorization) assert.equal(new URL(call.url).hostname, "api.github.com");
  }
});

test("a usage limit releases uncommitted claims and fails the run cleanly", async (t) => {
  const state = await stateDir(t);
  const db = new FakeDb([candidate(1, "chore-board"), candidate(2, "meal-planner")]);
  const alerts = [];
  await assert.rejects(runAutoEnrichJob(options(state), {
    pool: db, signals: noSignals, lookup: publicLookup, fetch: fakeFetch().impl, githubToken: "",
    runClaude: async () => { throw Object.assign(new Error("Claude subscription usage limit reached; pause until it resets"), { code: "ENRICH_USAGE_LIMIT" }); },
    publish: async () => assert.fail("nothing is committed"),
    alert: async (_options, failed) => { alerts.push(failed); },
  }), /usage limit/);
  assert.equal(db.status(uuid(1)), "queued");
  assert.equal(db.status(uuid(2)), "queued");
  assert.deepEqual(alerts, [true]);
  const status = JSON.parse(await readFile(join(state, "enrich-status.json"), "utf8"));
  assert.equal(status.status, "failed");
  assert.equal(status.code, "ENRICH_USAGE_LIMIT");
});

test("a 404 repository without a homepage is rejected without a model call; transient errors release", async (t) => {
  const state = await stateDir(t);
  const db = new FakeDb([
    candidate(1, "deleted-repo", { website_url: null }),
    candidate(2, "flaky", { website_url: null, source_code_url: "https://flaky.example.org/repo" }),
  ]);
  let modelCalls = 0;
  let committed;
  const result = await autoEnrich(options(state), {
    pool: db, signals: noSignals, lookup: publicLookup, githubToken: "",
    fetch: fakeFetch({ missing: new Set(["deleted-repo"]) }).impl,
    runClaude: async () => { modelCalls += 1; return JSON.stringify({ candidate_id: uuid(2), decision: "needs_review", reason: "no evidence" }); },
    publish: async (_client, payload) => { committed = payload; return publishedReport(db, payload.reviews); },
  });
  const reject = committed.reviews.find((row) => row.candidate_id === uuid(1));
  assert.deepEqual(reject, { candidate_id: uuid(1), decision: "reject", reason: "source repository returned 404 and no reachable homepage exists" });
  assert.equal(result.rejected, 1);
  assert.equal(modelCalls, 1, "only the candidate with evidence reaches the model");

  const transientDb = new FakeDb([candidate(3, "offline", { website_url: "https://offline.example.org" })]);
  const transient = await autoEnrich(options(state), {
    pool: transientDb, signals: noSignals, lookup: publicLookup, githubToken: "",
    fetch: fakeFetch({ failing: new Set(["api.github.com", "offline.example.org"]) }).impl,
    runClaude: async () => assert.fail("no model call without evidence"),
    publish: async () => assert.fail("nothing to commit"),
  });
  assert.equal(transient.released, 1);
  assert.equal(transientDb.status(uuid(3)), "queued");
});

test("dry-run reports counts without claims, model calls or writes", async (t) => {
  const state = await stateDir(t);
  await writeFile(join(state, "active-claims.json"), JSON.stringify({ ids: [uuid(2)] }));
  const db = new FakeDb([candidate(1, "chore-board"), candidate(2, "old", { status: "enriching", updated_at: Date.now() - 10 * 3600000 })]);
  const result = await runAutoEnrichJob(options(state, { apply: false }), { pool: db, runClaude: async () => assert.fail("no model") });
  assert.deepEqual(result, { applied: false, environment: "development", queued: 1, runner_claims: 1, would_process: 1, model: "claude subscription CLI, Haiku" });
  assert.equal(db.status(uuid(2)), "enriching", "a preview never recovers claims");
  assert.ok(db.queries.every((row) => !/\bupdate\s+public|pg_try_advisory_lock/i.test(row.sql)));
  await assert.rejects(access(join(state, "enrich-status.json")));
});

test("outbound fetches refuse private, loopback, link-local and Tailscale targets", async () => {
  for (const url of ["http://127.0.0.1/", "http://10.0.0.5/", "http://192.168.1.1/", "http://169.254.169.254/latest", "http://100.86.117.125/", "http://[::1]/", "http://localhost/", "file:///etc/passwd", "http://user:pass@example.org/", "http://example.org:8080/"]) {
    await assert.rejects(assertPublicUrl(url, { lookup: publicLookup }), /unsafe URL|invalid URL/, url);
  }
  await assert.rejects(assertPublicUrl("https://rebind.example.org/", { lookup: async () => [{ address: "10.1.2.3", family: 4 }] }), /private address/);
  assert.equal((await assertPublicUrl("https://example.org/docs", { lookup: publicLookup })).hostname, "example.org");
});

test("model output parsing keeps one clean answer per requested candidate", () => {
  const output = [
    "```jsonl",
    JSON.stringify({ candidate_id: "a", decision: "reject", reason: "x" }),
    "not json",
    JSON.stringify({ candidate_id: "b", decision: "reject", reason: "x" }),
    JSON.stringify({ candidate_id: "b", decision: "publish" }),
    JSON.stringify({ candidate_id: "zzz", decision: "reject", reason: "x" }),
    "```",
  ].join("\n");
  const answers = parseModelDecisions(output, ["a", "b"]);
  assert.deepEqual([...answers.keys()], ["a"]);
});

test("monitoring.json registers the homelab enrichment runner", async () => {
  const manifest = JSON.parse(await readFile(new URL("../../stack127_docs/monitoring.json", import.meta.url), "utf8"));
  const entry = manifest.automations.find((row) => row.key === "homelab/stack127-self-host-enrich");
  assert.ok(entry);
  assert.equal(entry.group, "Self-host apps");
  assert.ok(entry.impact);
});

// ---------------------------------------------------------------- review fixes

test("H1: publish URLs must come from the candidate's own evidence hosts and repository", async () => {
  const c = candidate(1, "chore-board");
  const evidence = {
    github: {
      html_url: "https://github.com/acme/chore-board", homepage: null,
      owner_avatar_url: "https://avatars.githubusercontent.com/u/12345?v=4",
      relevant_paths: [{ url: "https://github.com/acme/chore-board/blob/main/docker-compose.yml" }],
      readme_excerpt: "Image https://hub.docker.com/r/acme/chore-board, bad image https://hub.docker.com/r/evil/img, phish https://phish.example.net/install, and see https://github.com/evil/payload",
    },
    homepage: {
      url: "https://chore-board.example.org",
      final_url: "https://chore-board.example.org/",
      links: ["https://github.com/other/linked-repo", "https://attacker.example.com/download", "https://docs.chore-board.example.org/guide"],
      text: "Install guide at https://elsewhere.example.com/setup",
    },
  };
  const allow = evidenceAllowlist(c, evidence);
  const http = fakeFetch({ missing: new Set(["gone"]) });
  const ctx = { http: { fetchImpl: http.impl, lookup: publicLookup } };
  const verified = (url) => urlVerified(url, allow, ctx);

  // Allowed: structured evidence URLs, exact owner avatar, the same repository, matching project registry, and the project's own reachable hosts.
  assert.equal(await verified("https://github.com/acme/chore-board"), true);
  assert.equal(await verified("https://github.com/acme/chore-board/blob/main/docker-compose.yml"), true);
  assert.equal(await verified("https://github.com/acme/chore-board/wiki/Install"), true, "same repository, reachable");
  assert.equal(await verified("https://chore-board.example.org/docs/install"), true, "project host, reachable");
  assert.equal(await verified("https://docs.chore-board.example.org/setup"), true, "direct subdomain of the project host, reachable");
  assert.equal(urlAllowance("https://hub.docker.com/r/acme/chore-board", allow), "exact");
  assert.equal(urlAllowance("https://avatars.githubusercontent.com/u/12345?v=4", allow), "exact");
  assert.equal(urlAllowance("https://raw.githubusercontent.com/acme/chore-board/main/logo.png", allow), "repo");
  assert.equal(urlAllowance("https://github.com/acme", allow), "exact", "the repository owner's page");

  // Refused: unrelated domains and foreign repositories, EVEN when mentioned in README/homepage content and live!
  const before = http.calls.length;
  for (const url of [
    "https://github.com/evil/payload",
    "https://phish.example.net/install",
    "https://hub.docker.com/r/evil/img",
    "https://github.com/other/linked-repo",
    "https://attacker.example.com/download",
    "https://elsewhere.example.com/setup",
    "https://avatars.githubusercontent.com/u/99999?v=4",
    "https://github.com/other/repo",
    "https://github.com/acme/chore-board-evil/releases",
    "https://github.com/acme/other-repo",
    "https://hub.docker.com/r/acme/other-image",
    "https://unrelated.example.net/docs/install",
    "https://chore-board.example.org.evil.net/docs",
    "https://a.b.chore-board.example.org/docs",
  ]) assert.equal(await verified(url), false, url);
  assert.equal(http.calls.length, before, "a URL outside the evidence is never fetched");

  // Project-host URLs still need a live 2xx/3xx answer.
  assert.equal(await verified("https://gone.chore-board.example.org/setup"), false);
  // Another project's URLs from possible_duplicates are not evidence for this one.
  const withDuplicate = evidenceAllowlist(c, { ...evidence, possible_duplicates: [{ id: "x", website_url: "https://other-app.example.net" }] });
  assert.equal(urlAllowance("https://other-app.example.net", withDuplicate), null);
});

test("H1: auto-enrich downgrades a live URL on an unrelated domain or another GitHub repository", async (t) => {
  const state = await stateDir(t);
  const rows = [candidate(1, "chore-board"), candidate(2, "foreign-repo"), candidate(3, "live-elsewhere")];
  const db = new FakeDb(rows);
  let committed;
  await autoEnrich(options(state), {
    pool: db, signals: noSignals, lookup: publicLookup, fetch: fakeFetch().impl, githubToken: "",
    runClaude: async () => [
      modelPublish(rows[0], { docs_url: "https://docs.chore-board.example.org/guide" }),
      modelPublish(rows[1], { docker_url: "https://github.com/acme/chore-board/blob/main/Dockerfile" }),
      modelPublish(rows[2], { docs_url: "https://live-elsewhere.example.com/docs" }),
    ].map((row) => JSON.stringify(row)).join("\n"),
    cacheIcon: async (input) => ({ ...input, icon_url: managedIcon(input.slug) }),
    publish: async (_client, payload) => { committed = payload; return publishedReport(db, payload.reviews); },
  });
  const byId = new Map(committed.reviews.map((row) => [row.candidate_id, row]));
  assert.equal(byId.get(uuid(1)).decision, "publish");
  assert.equal(byId.get(uuid(2)).decision, "needs_review");
  assert.match(byId.get(uuid(2)).reason, /unverified URL in docker_url: https:\/\/github\.com\/acme\/chore-board/);
  assert.equal(byId.get(uuid(3)).decision, "needs_review");
  assert.match(byId.get(uuid(3)).reason, /unverified URL in docs_url/);
});

test("M1: reviews and estimates share one transaction and an estimate failure rolls both back", async () => {
  const client = qaClient([]);
  const calls = [];
  await assert.rejects(publishReviewedBatch(client, {
    reviews: [publish("c1", "chore-board")], estimates: estimates("chore-board"), apply: true, skipIcons: true,
  }, {
    retryOptions: { delayFn: async () => {} },
    applyReviews: async (c, prepared, dryRun, opts) => {
      calls.push({ step: "reviews", dryRun, opts });
      await c.query("update public.self_host_app_candidates set status = 'published'");
      return [{ candidate_id: "c1", decision: "publish", slug: "chore-board", app_id: "app-1" }];
    },
    applyResourceEstimates: async (_c, rows, apply, opts) => {
      calls.push({ step: "estimates", apply, opts, rows: rows.length });
      throw new Error("estimate constraint violated");
    },
    refreshGithub: async () => assert.fail("no refresh after a rollback"),
    postPublishQa: async () => assert.fail("no QA after a rollback"),
  }), /estimate constraint violated/);
  assert.deepEqual(calls, [
    { step: "reviews", dryRun: false, opts: { manageTransaction: false } },
    { step: "estimates", apply: true, opts: { manageTransaction: false }, rows: 2 },
  ]);
  assert.deepEqual(client.queries.map((row) => row.sql), ["begin", "update public.self_host_app_candidates set status = 'published'", "rollback"]);
});

test("M1: applyReviews and applyResourceEstimates leave the caller's transaction alone when asked", async () => {
  const queries = [];
  const client = {
    async query(sql) {
      queries.push(sql.trim().split(/\s+/).slice(0, 2).join(" "));
      if (/from public\.self_host_apps/.test(sql)) return { rows: [{ id: "app-1", slug: "chore-board" }] };
      return { rows: [{ id: uuid(1), status: "enriching" }] };
    },
  };
  await applyReviews(client, [{ candidate_id: uuid(1), decision: "reject", reason: "hosted-only" }], false, { manageTransaction: false });
  await applyResourceEstimates(client, validateReviewedBatch([publish("c1", "chore-board")], estimates("chore-board")).estimates, true, { manageTransaction: false });
  assert.ok(!queries.some((sql) => /^(?:begin|commit|rollback)/i.test(sql)), queries.join(", "));

  queries.length = 0;
  await applyReviews(client, [{ candidate_id: uuid(1), decision: "reject", reason: "hosted-only" }], false);
  assert.equal(queries[0], "begin");
  assert.equal(queries.at(-1), "commit", "the default still manages its own transaction");
});

test("M2: a poison candidate is parked as needs_review while its siblings still publish", async (t) => {
  const state = await stateDir(t);
  const rows = [candidate(1, "chore-board"), candidate(2, "poison-pill"), candidate(3, "meal-planner")];
  const db = new FakeDb(rows);
  const attempts = [];
  const result = await autoEnrich(options(state), {
    pool: db, signals: noSignals, lookup: publicLookup, fetch: fakeFetch().impl, githubToken: "",
    runClaude: async () => rows.map((row) => JSON.stringify(modelPublish(row))).join("\n"),
    cacheIcon: async (input) => ({ ...input, icon_url: managedIcon(input.slug) }),
    publish: async (_client, { reviews, estimates: rowsEstimates }) => {
      attempts.push(reviews.map((row) => `${row.candidate_id.slice(-1)}:${row.decision}`).join(","));
      if (reviews.some((row) => row.decision === "publish" && row.app.slug === "poison-pill")) {
        throw new Error("buildInstallOptions failed: unsupported compose layout");
      }
      for (const review of reviews.filter((row) => row.decision === "publish")) {
        assert.deepEqual(rowsEstimates.filter((row) => row.slug === review.app.slug).length, 2);
      }
      return publishedReport(db, reviews);
    },
  });
  assert.deepEqual(attempts, ["1:publish,2:publish,3:publish", "1:publish", "2:publish", "2:needs_review", "3:publish"]);
  assert.equal(db.status(uuid(1)), "published");
  assert.equal(db.status(uuid(2)), "needs_review");
  assert.equal(db.status(uuid(3)), "published");
  assert.equal(result.published, 2);
  assert.equal(result.needs_review, 1);
  assert.equal(result.publish_fallbacks, 1);
  assert.ok(result.warnings.some((row) => /publish failed: buildInstallOptions failed/.test(row)));
  assert.deepEqual(JSON.parse(await readFile(join(state, "active-claims.json"), "utf8")).ids, []);
});

test("M2: a database connection failure still stops the run and releases claims", async (t) => {
  const state = await stateDir(t);
  const db = new FakeDb([candidate(1, "chore-board"), candidate(2, "meal-planner")]);
  let publishes = 0;
  await assert.rejects(autoEnrich(options(state), {
    pool: db, signals: noSignals, lookup: publicLookup, fetch: fakeFetch().impl, githubToken: "",
    runClaude: async () => [uuid(1), uuid(2)].map((id) => JSON.stringify({ candidate_id: id, decision: "reject", reason: "library" })).join("\n"),
    publish: async () => { publishes += 1; throw Object.assign(new Error("terminating connection"), { code: "57P01" }); },
  }), /terminating connection/);
  assert.equal(publishes, 1, "no per-candidate fallback for a lost database");
  assert.equal(db.status(uuid(1)), "queued");
  assert.equal(db.status(uuid(2)), "queued");
});

test("M3: a duplicate app_id outside the supplied possible_duplicates is downgraded", async (t) => {
  const state = await stateDir(t);
  const existing = { id: uuid(900), slug: "chore-board" };
  const other = { id: uuid(901), slug: "unrelated-app" };
  const rows = [candidate(1, "chore-board"), candidate(2, "meal-planner"), candidate(3, "no-id")];
  const db = new FakeDb(rows, { apps: [existing, other], duplicates: [{ candidate_slug: "chore-board", ...existing, name: "Chore Board" }] });
  let committed;
  await autoEnrich(options(state), {
    pool: db, signals: noSignals, lookup: publicLookup, fetch: fakeFetch().impl, githubToken: "",
    runClaude: async () => [
      { candidate_id: uuid(1), decision: "duplicate", app_id: existing.id, reason: "same repository" },
      { candidate_id: uuid(2), decision: "duplicate", app_id: other.id, reason: "similar" },
      { candidate_id: uuid(3), decision: "duplicate", reason: "similar" },
    ].map((row) => JSON.stringify(row)).join("\n"),
    publish: async (_client, payload) => { committed = payload; return publishedReport(db, payload.reviews); },
  });
  const byId = new Map(committed.reviews.map((row) => [row.candidate_id, row]));
  assert.deepEqual(byId.get(uuid(1)), { candidate_id: uuid(1), decision: "duplicate", app_id: existing.id, reason: "same repository" });
  assert.equal(byId.get(uuid(2)).decision, "needs_review");
  assert.match(byId.get(uuid(2)).reason, /duplicate app_id not in supplied candidate matches/);
  assert.equal(byId.get(uuid(3)).decision, "needs_review");
  assert.match(byId.get(uuid(3)).reason, /duplicate app_id not in supplied candidate matches \(missing\)/);
});

test("M4: the runner reads only its two GitHub tokens from env files", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "s127-runner-env-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await writeFile(join(root, ".env.deploy"), "CLOUDFLARE_API_TOKEN=cf\nGITHUB_ALERT_TOKEN='alert-token'\nOVH_DOKPLOY_EMAIL=a@b.c\n");
  await writeFile(join(root, ".env.repos"), "# repos\nexport GITHUB_TOKEN=repo-token\nOTHER_TOKEN=x\n");
  assert.deepEqual(loadRunnerSecrets({ env: {}, root }), { GITHUB_ALERT_TOKEN: "alert-token", GITHUB_TOKEN: "repo-token" });
  assert.deepEqual(loadRunnerSecrets({ env: { GITHUB_TOKEN: "inherited" }, root }), { GITHUB_TOKEN: "inherited", GITHUB_ALERT_TOKEN: "alert-token" });
  const unit = await readFile(new URL("../../scripts/self-host-apps/systemd/stack127-self-host-enrich.service", import.meta.url), "utf8");
  assert.doesNotMatch(unit, /^EnvironmentFile=/m, "the unit loads no secret env file");
  assert.match(unit, /^SuccessExitStatus=75$/m, "a lock-busy exit is not a unit failure");
});

test("M6: automated publish is blocked for non-self-hostable apps, archived repos and GitHub license conflicts", async (t) => {
  const state = await stateDir(t);
  const rows = [candidate(1, "hosted-only"), candidate(2, "archived-app"), candidate(3, "gpl-claimed"), candidate(4, "agpl-app")];
  const db = new FakeDb(rows);
  let committed;
  await autoEnrich(options(state), {
    pool: db, signals: noSignals, lookup: publicLookup, githubToken: "",
    fetch: fakeFetch({ archived: new Set(["archived-app"]), licenses: new Map([["agpl-app", { spdx_id: "AGPL-3.0", name: "GNU Affero General Public License v3.0" }]]) }).impl,
    runClaude: async () => [
      modelPublish(rows[0], { self_hosting_status: "not_self_hostable" }),
      modelPublish(rows[1]),
      modelPublish(rows[2], { license: "GPL-3.0", license_spdx_id: "GPL-3.0", license_type: "copyleft" }),
      modelPublish(rows[3], { license: "AGPL-3.0-only", license_spdx_id: "AGPL-3.0-only", license_type: "copyleft" }),
    ].map((row) => JSON.stringify(row)).join("\n"),
    cacheIcon: async (input) => ({ ...input, icon_url: managedIcon(input.slug) }),
    publish: async (_client, payload) => { committed = payload; return publishedReport(db, payload.reviews); },
  });
  const byId = new Map(committed.reviews.map((row) => [row.candidate_id, row]));
  assert.equal(byId.get(uuid(1)).reason, "auto-enrich: automated publish only allows self_hostable apps");
  assert.equal(byId.get(uuid(2)).reason, "auto-enrich: source repository is archived");
  assert.equal(byId.get(uuid(3)).reason, "auto-enrich: license conflicts with GitHub SPDX ID MIT");
  assert.equal(byId.get(uuid(4)).decision, "publish", "AGPL-3.0-only matches GitHub's AGPL-3.0");

  assert.equal(licenseConflict({ license: "MIT License" }, { license_spdx_id: "MIT", license_name: "MIT License" }), null);
  assert.equal(licenseConflict({ license: "Apache-2.0" }, { license_spdx_id: "NOASSERTION" }), null);
  assert.equal(licenseConflict({ license: " apache-2.0 " }, { license_spdx_id: "Apache-2.0" }), null);
  assert.equal(licenseConflict({ license_spdx_id: "BSD-3-Clause" }, { license_spdx_id: "MIT" }), "MIT");
});

test("L2: IPv6 forms that embed or translate IPv4 are refused, public IPv6 is allowed", async () => {
  for (const url of ["http://[::7f00:1]/", "http://[::127.0.0.1]/", "http://[::ffff:127.0.0.1]/", "http://[::ffff:8.8.8.8]/", "http://[64:ff9b::127.0.0.1]/", "http://[64:ff9b:1::1]/", "http://[2002:7f00:0001::]/", "http://[2001:0:4136:e378::1]/", "http://[fd00::1]/", "http://[fe80::1]/", "http://[ff02::1]/", "http://[::]/"]) {
    await assert.rejects(assertPublicUrl(url, { lookup: publicLookup }), /private address/, url);
  }
  assert.equal(isPrivateAddress("2606:4700:4700::1111"), false);
  assert.equal(isPrivateAddress("2a00:1450:4001:80b::200e"), false);
  await assert.rejects(assertPublicUrl("https://rebind6.example.org/", { lookup: async () => [{ address: "64:ff9b::a00:1", family: 6 }] }), /private address/);
});

test("L2: redirects to private addresses are refused and Authorization never crosses origins", async () => {
  for (const target of ["http://127.0.0.1/admin", "http://100.64.0.1/", "http://[::7f00:1]/"]) {
    const fetchImpl = async () => new Response(null, { status: 302, headers: { location: target } });
    await assert.rejects(safeFetch("https://redirect.example.org/", { fetchImpl, lookup: publicLookup }), /private address/, target);
  }
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, headers: init.headers });
    if (url.startsWith("https://api.github.com/")) return new Response(null, { status: 302, headers: { location: "https://elsewhere.example.org/file" } });
    return new Response("ok");
  };
  const response = await safeFetch("https://api.github.com/repos/acme/x/readme", { fetchImpl, lookup: publicLookup, headers: { Authorization: "Bearer secret" } });
  assert.equal(response.status, 200);
  assert.equal(calls[0].headers.Authorization, "Bearer secret");
  assert.equal(calls[1].headers.Authorization, undefined);
});

test("L6: an alert API error after a successful run is only a warning", async (t) => {
  const state = await stateDir(t);
  const result = await runAutoEnrichJob(options(state), {
    pool: new FakeDb(), signals: noSignals,
    runClaude: async () => assert.fail("no model"),
    alert: async () => { throw new Error("Job alert HTTP 502"); },
  });
  assert.equal(result.status, "complete");
  const status = JSON.parse(await readFile(join(state, "enrich-status.json"), "utf8"));
  assert.equal(status.status, "complete");
});

test("L8: media credentials are read as one matched pair", async (t) => {
  const half = await envRoot(t, "SUPABASE_URL=https://dev.supabase.co\n", null);
  assert.throws(() => mediaCredentials("development", { root: half, env: { SUPABASE_URL: "https://other.supabase.co", SUPABASE_SECRET_KEY: "other" } }), /must set both/);
  const keyOnly = await envRoot(t, "SUPABASE_SECRET_KEY=dev-key\n", null);
  assert.throws(() => mediaCredentials("development", { root: keyOnly, env: { SUPABASE_URL: "https://other.supabase.co", SUPABASE_SECRET_KEY: "other" } }), /must set both/);
  const empty = await envRoot(t, "OTHER=1\n", "SUPABASE_URL=https://prod.supabase.co\nSUPABASE_SECRET_KEY=prod\n");
  assert.deepEqual(mediaCredentials("development", { root: empty, env: { SUPABASE_URL: "https://dev2.supabase.co", SUPABASE_SECRET_KEY: "k2" } }), { supabaseUrl: "https://dev2.supabase.co", secretKey: "k2" });
  assert.throws(() => mediaCredentials("development", { root: empty, env: { SUPABASE_URL: "https://dev2.supabase.co" } }), /are required/);
});
