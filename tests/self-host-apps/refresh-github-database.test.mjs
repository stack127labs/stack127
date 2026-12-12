import assert from "node:assert/strict";
import test from "node:test";
import pg from "pg";
import { resolveDatabaseUrl } from "../../scripts/stack127/tool-pages/lib.mjs";
import {
  hasRefreshAttemptColumns, hasStarHistoryTable, rowsToRefresh, writeFailureAttempt, writeRepositoryFacts, refreshGithub,
} from "../../scripts/self-host-apps/refresh-github.mjs";

// Opt in with SELF_HOST_APPS_TEST_ENVIRONMENT=development. Like the isolated
// niche-seed test, execute the real SQL against transaction-local temporary
// tables only. No public rows, migrations, triggers or grants are changed.
const databaseTest = { skip: process.env.SELF_HOST_APPS_TEST_ENVIRONMENT !== "development" };

async function fixture(t, work) {
  const client = new pg.Client({ connectionString: resolveDatabaseUrl({ environment: "development" }),
    connectionTimeoutMillis: 15000, query_timeout: 30000 });
  try {
    await client.connect();
    await client.query("begin");
    await client.query("set local statement_timeout = '30s'");
    await client.query(`
      create temporary table github_projects_fixture
        (like public.github_projects including defaults including constraints including indexes) on commit drop;
      alter table github_projects_fixture drop column if exists last_attempt_at cascade,
        drop column if exists consecutive_failures;
      create temporary table self_host_apps_fixture (
        id uuid default gen_random_uuid() primary key, slug text unique, name text, source_code_url text, github_owner text, github_repo text, github_project_id uuid,
        source_code_host text default 'github', published boolean default true,
        source_model public.self_host_app_source_model default 'unknown',
        license text, license_spdx_id text, license_type public.self_host_app_license_type default 'unknown',
        popularity_score integer default 0, popularity_basis text[] default '{}', popularity_checked_at timestamptz,
        release_version text, release_published_at timestamptz, release_checked_at timestamptz,
        maintenance_status text, data_source_urls text[], data_checked_at timestamptz, data_confidence text, updated_at timestamptz
      ) on commit drop;
      create temporary table terminal_apps (
        slug text primary key, github_project_id uuid, published boolean default true,
        source_model text default 'open_source',
        maintenance_status public.terminal_app_maintenance_status default 'unknown'
      ) on commit drop;
    `);
    let schemaChecks = 0;
    const isolated = { query(sql, params) {
      if (/^(begin|commit|rollback)$/i.test(sql.trim())) return Promise.resolve({rows:[],rowCount:0});
      if (sql.includes("from pg_attribute")) schemaChecks++;
      // The star history fixture starts absent; tests create it to model the migration.
      return client.query(sql.replaceAll("public.github_project_star_history", "pg_temp.github_project_star_history_fixture")
        .replaceAll("github_project_star_history.stars", "github_project_star_history_fixture.stars")
        .replaceAll("public.github_projects", "pg_temp.github_projects_fixture")
        .replaceAll("public.self_host_apps", "pg_temp.self_host_apps_fixture")
        .replaceAll("public.terminal_apps", "pg_temp.terminal_apps")
        .replaceAll("github_projects.consecutive_failures", "github_projects_fixture.consecutive_failures"), params);
    } };
    await work(client, isolated, () => schemaChecks);
  } finally {
    await client.query("rollback").catch(() => {});
    await client.end();
  }
}

const oldCheck = "2026-10-01T00:00:00.000Z";
const attempt = "2026-11-01T12:00:00.000Z";
const recoveredAt = "2026-11-01T13:00:00.000Z";

async function seed(client) {
  await client.query(`
    insert into github_projects_fixture (owner,repo,full_name,repository_url,checked_at) values
      ('example','failed','example/failed','https://github.com/example/failed',$1),
      ('example','older','example/older','https://github.com/example/older','2026-10-02T00:00:00Z');
  `, [oldCheck]);
  await client.query(`
    insert into self_host_apps_fixture (slug,source_code_url,github_owner,github_repo,github_project_id)
      select repo,repository_url,owner,repo,id from github_projects_fixture;
    insert into self_host_apps_fixture (slug,source_code_url,github_owner,github_repo)
      values ('unlinked','https://github.com/example/unlinked','example','unlinked');
  `);
}

test("failed repositories move behind older work without claiming fresh facts, link missing projects, and recover", databaseTest, async (t) => {
  await fixture(t, async (client, isolated) => {
    // Reproduce the old schema first, then add the migration's retry fields.
    assert.equal(await hasRefreshAttemptColumns(isolated), false);
    await client.query(`alter table github_projects_fixture add column last_attempt_at timestamptz,
      add column consecutive_failures integer not null default 0 check (consecutive_failures >= 0)`);
    assert.equal(await hasRefreshAttemptColumns(isolated), true);
    await seed(client);
    const queue = async () => (await rowsToRefresh(isolated, { "published-only": true })).map(row => row.slug);
    const state = async repo => (await client.query(`select checked_at,last_attempt_at,consecutive_failures,stars
      from github_projects_fixture where repo=$1`, [repo])).rows[0];
    const apps = Object.fromEntries((await rowsToRefresh(isolated, {})).map(row => [row.slug, row]));
    assert.deepEqual(await queue(), ["unlinked", "failed", "older"]);

    await writeFailureAttempt(isolated, apps.failed, attempt, false);
    assert.deepEqual(await queue(), ["unlinked", "older", "failed"]);
    assert.equal((await state("failed")).checked_at.toISOString(), oldCheck);
    assert.equal((await state("failed")).last_attempt_at.toISOString(), attempt);
    assert.equal((await state("failed")).consecutive_failures, 1);
    await writeFailureAttempt(isolated, apps.failed, recoveredAt, false);
    assert.equal((await state("failed")).consecutive_failures, 2);
    assert.equal((await state("failed")).checked_at.toISOString(), oldCheck);

    await writeFailureAttempt(isolated, apps.unlinked, attempt, false);
    const linked = (await client.query(`select a.github_project_id,p.id,p.checked_at,p.consecutive_failures
      from self_host_apps_fixture a join github_projects_fixture p on p.owner=a.github_owner and p.repo=a.github_repo
      where a.slug='unlinked'`)).rows[0];
    assert.equal(linked.github_project_id, linked.id);
    assert.equal(linked.checked_at, null);
    assert.equal(linked.consecutive_failures, 1);
    assert.equal((await queue())[0], "older");

    await writeRepositoryFacts(isolated, apps.failed, { nameWithOwner: "example/failed", stargazerCount: 42 }, recoveredAt, false);
    const recovered = await state("failed");
    assert.equal(recovered.consecutive_failures, 0);
    assert.equal(recovered.checked_at.toISOString(), recoveredAt);
    assert.equal(recovered.last_attempt_at.toISOString(), recoveredAt);
    assert.equal(recovered.stars, 42);
  });
});

test("an unmigrated schema checks once, keeps the old queue, and writes successful mixed GraphQL results", databaseTest, async (t) => {
  const previousToken = process.env.GITHUB_TOKEN;
  process.env.GITHUB_TOKEN = "github-test-token";
  t.after(() => {
    if (previousToken === undefined) delete process.env.GITHUB_TOKEN;
    else process.env.GITHUB_TOKEN = previousToken;
  });
  await fixture(t, async (client, isolated, schemaChecks) => {
    await seed(client);
    t.mock.method(globalThis, "fetch", async () => Response.json({
      data: { repo0: null, repo1: { nameWithOwner: "example/failed", stargazerCount: 99 } },
      errors: [{ path: ["repo0"], message: "Repository example/unlinked is inaccessible" }],
    }));
    const report = await refreshGithub(isolated, { limit: 2, "published-only": true });
    assert.equal(report.retryMetadataAvailable, false);
    assert.equal(report.selected, 2);
    assert.equal(report.refreshed, 1);
    assert.equal(report.failed, 1);
    assert.equal(schemaChecks(), 1);
    const project = (await client.query("select stars,checked_at from github_projects_fixture where repo='failed'")).rows[0];
    assert.equal(project.stars, 99);
    assert.ok(project.checked_at > new Date(oldCheck));
    assert.equal((await client.query("select github_project_id from self_host_apps_fixture where slug='unlinked'")).rows[0].github_project_id, null);
    assert.deepEqual((await rowsToRefresh(isolated, {}, false)).map(row => row.slug), ["unlinked", "older", "failed"]);
  });
});


test("the shared queue unions published CLI projects, deduplicates memberships, and preserves ownership", databaseTest, async (t) => {
  await fixture(t, async (client, isolated) => {
    await client.query(`alter table github_projects_fixture add column last_attempt_at timestamptz,
      add column consecutive_failures integer not null default 0`);
    await seed(client);
    await client.query(`
      insert into github_projects_fixture (owner,repo,full_name,repository_url) values
        ('example','cli-only','example/cli-only','https://github.com/example/cli-only'),
        ('example','draft-only','example/draft-only','https://github.com/example/draft-only'),
        ('example','unused','example/unused','https://github.com/example/unused');
      insert into pg_temp.terminal_apps (slug,github_project_id,published)
        select 'shared-cli',id,true from github_projects_fixture where repo='failed';
      insert into pg_temp.terminal_apps (slug,github_project_id,published)
        select 'older',id,true from github_projects_fixture where repo='cli-only';
      insert into pg_temp.terminal_apps (slug,github_project_id,published)
        select 'cli-alias',id,true from github_projects_fixture where repo='cli-only';
      insert into pg_temp.terminal_apps (slug,github_project_id,published)
        select 'draft-cli',id,false from github_projects_fixture where repo='draft-only';
      insert into self_host_apps_fixture (slug,source_code_url,github_owner,github_repo)
        values ('also-failed','https://github.com/example/failed.git','example','failed');
    `);
    const rows = await rowsToRefresh(isolated, { "published-only": true, all: true });
    assert.equal(rows.length, 4);
    assert.equal(rows.filter(row => row.github_repo === "failed").length, 1);
    assert.deepEqual(rows.find(row => row.github_repo === "failed").self_host_slugs.sort(), ["also-failed", "failed"]);
    assert.equal(rows.filter(row => row.github_repo === "cli-only").length, 1);
    assert.ok(!rows.some(row => ["draft-only", "unused"].includes(row.github_repo)));
    const cliOnly = rows.find(row => row.github_repo === "cli-only");
    assert.deepEqual(cliOnly.self_host_slugs, []);
    const selfHostBefore = (await client.query("select * from self_host_apps_fixture where slug='older'")).rows[0];
    await writeRepositoryFacts(isolated, cliOnly, { nameWithOwner: "example/cli-only", stargazerCount: 70, pushedAt: recoveredAt }, recoveredAt, false);
    assert.deepEqual((await client.query("select * from self_host_apps_fixture where slug='older'")).rows[0], selfHostBefore,
      "A CLI slug must not update an unrelated self-host app with the same slug");
    assert.deepEqual((await client.query("select maintenance_status from pg_temp.terminal_apps where published and slug in ('older','cli-alias')")).rows.map(row => row.maintenance_status), ["active", "active"]);
    const shared = rows.find(row => row.github_repo === "failed");
    await writeRepositoryFacts(isolated, shared, { nameWithOwner: 'example/failed', stargazerCount: 5760,
      latestRelease: {tagName:'v1',publishedAt:recoveredAt} }, recoveredAt, false);
    assert.equal((await client.query("select count(*)::int n from self_host_apps_fixture where slug in ('also-failed','failed') and popularity_score=80 and release_version='v1'")).rows[0].n, 1);
    assert.equal((await client.query("select count(*)::int n from self_host_apps_fixture where slug in ('also-failed','failed') and release_version='v1'")).rows[0].n, 2);
    assert.deepEqual((await client.query("select popularity_score,popularity_basis from self_host_apps_fixture where slug='also-failed'")).rows[0],
      {popularity_score:0,popularity_basis:[]}, 'The second app gets the release but no repository star score');
    const appBefore = (await client.query("select *, xmin::text from self_host_apps_fixture where slug='failed'")).rows[0];
    await writeRepositoryFacts(isolated, shared, { nameWithOwner: 'example/failed', stargazerCount: 5760,
      latestRelease: {tagName:'v1',publishedAt:recoveredAt} }, attempt, false);
    assert.deepEqual((await client.query("select *, xmin::text from self_host_apps_fixture where slug='failed'")).rows[0], appBefore);
    await writeFailureAttempt(isolated, shared, attempt, false);
    const retryQueue = (await rowsToRefresh(isolated, { "published-only": true, all: true })).map(row => row.github_repo);
    assert.ok(retryQueue.indexOf("failed") > retryQueue.indexOf("older"));
    assert.equal((await client.query("select count(*)::int as count from self_host_apps_fixture where slug in ('also-failed','failed') and github_project_id=$1", [shared.github_project_id])).rows[0].count, 2);
  });
});

test("CLI maintenance changes trigger the public-date touch and cache queue once, while identical values do not", databaseTest, async (t) => {
  await fixture(t, async (client, isolated) => {
    await seed(client);
    // Reuse the installed trigger's routing logic, redirecting only its side
    // effects to temporary event rows. Public dates and cache queues stay untouched.
    const definition = (await client.query("select pg_get_functiondef('public.stack127_touch_directory_records()'::regprocedure) as definition")).rows[0].definition;
    await client.query(`
      create temporary table cli_refresh_events (kind text,slug text) on commit drop;
      create function pg_temp.record_cli_touch(slug text,reason text) returns void language sql as
        'insert into pg_temp.cli_refresh_events values (''date'',slug)';
      create function pg_temp.record_cli_cache(entity text,slug text,reason text) returns void language sql as
        'insert into pg_temp.cli_refresh_events values (entity,slug)';
    `);
    await client.query(definition.replaceAll("public.stack127_touch_directory_records", "pg_temp.stack127_touch_directory_records")
      .replaceAll("public.stack127_touch_page", "pg_temp.record_cli_touch")
      .replaceAll("public.stack127_enqueue_revalidation", "pg_temp.record_cli_cache"));
    await client.query(`
      create trigger test_cli_maintenance_update after update on pg_temp.terminal_apps
        referencing old table as old_rows new table as new_rows
        for each statement execute function pg_temp.stack127_touch_directory_records();
      insert into pg_temp.terminal_apps (slug,github_project_id)
        select 'test-cli',id from github_projects_fixture where repo='failed';
    `);
    const row = (await rowsToRefresh(isolated, { slug: "failed" }, false))[0];
    const repository = { nameWithOwner: "example/failed", stargazerCount: 5, pushedAt: recoveredAt };
    const refresh = () => writeRepositoryFacts(isolated, row, repository, recoveredAt, false, false);
    await refresh();
    assert.deepEqual((await client.query("select * from cli_refresh_events order by kind")).rows,
      [{ kind: "cli_apps", slug: "cli-apps" }, { kind: "date", slug: "cli-apps" }]);
    await client.query("truncate cli_refresh_events");
    await refresh();
    assert.equal((await client.query("select count(*)::int as count from cli_refresh_events")).rows[0].count, 0);
    repository.isArchived = true;
    await refresh();
    assert.equal((await client.query("select maintenance_status from pg_temp.terminal_apps where slug='test-cli'")).rows[0].maintenance_status, "archived");
    assert.equal((await client.query("select count(*)::int as count from cli_refresh_events")).rows[0].count, 2);
  });
});


test("identity-less and malformed unlinked apps cannot consume the queue head", databaseTest, async (t) => {
  await fixture(t, async (client, isolated) => {
    await seed(client);
    const invalid = [null, "", "not-a-url", "https://example.com/owner/repo", "https://github.com/owner", "https://github.com/owner/repo with spaces", "https://github.com/owner/.git", "https://github.com/owner/..", "javascript:owner/repo"];
    for (const [i, url] of invalid.entries()) {
      await client.query(`insert into self_host_apps_fixture (slug,source_code_url) values ($1,$2)`, [`binhex-${i}`,url]);
    }
    await client.query(`insert into self_host_apps_fixture (slug,source_code_url,github_project_id)
      select 'linked-null-url',null,id from github_projects_fixture where repo='failed'`);
    const rows = await rowsToRefresh(isolated, {"published-only":true,all:true}, false);
    assert.equal(rows.length, 3);
    assert.ok(!rows.some(row => row.self_host_slugs.some(slug => slug.startsWith("binhex-"))));
    assert.ok(rows.find(row=>row.github_repo==="failed").self_host_slugs.includes("linked-null-url"));
    assert.equal((await rowsToRefresh(isolated, {"published-only":true,limit:1}, false))[0].slug, "unlinked");
  });
});

async function addRetryColumns(client) {
  await client.query(`alter table github_projects_fixture add column last_attempt_at timestamptz,
    add column consecutive_failures integer not null default 0 check (consecutive_failures >= 0)`);
}

async function addStarHistory(client) {
  // Mirrors supabase/migrations/20261212160000_github_project_star_history.sql.
  await client.query(`
    create temporary table github_project_star_history_fixture (
      github_project_id uuid not null references github_projects_fixture (id) on delete cascade,
      recorded_on date not null,
      stars integer not null check (stars >= 0),
      recorded_at timestamptz not null default now(),
      primary key (github_project_id, recorded_on)
    ) on commit drop
  `);
}

test("star history keeps one UTC-dated row per day, updates only on change, and waits for its migration", databaseTest, async (t) => {
  await fixture(t, async (client, isolated) => {
    await addRetryColumns(client);
    await seed(client);
    const row = (await rowsToRefresh(isolated, { slug: "failed" }))[0];
    const history = async () => (await client.query(`select github_project_id, recorded_on::text, stars, recorded_at, xmin::text
      from github_project_star_history_fixture order by recorded_on`)).rows;
    const refresh = (stars, at, available = true) => writeRepositoryFacts(isolated, row,
      { nameWithOwner: "example/failed", stargazerCount: stars }, at, false, true, available);

    // Before the migration: facts still refresh and no history is attempted.
    assert.equal(await hasStarHistoryTable(isolated), false);
    await refresh(40, "2026-12-01T10:00:00.000Z", false);
    assert.equal((await client.query("select stars from github_projects_fixture where repo='failed'")).rows[0].stars, 40);

    await addStarHistory(client);
    assert.equal(await hasStarHistoryTable(isolated), true);

    // 23:30 in UTC+5:30 is still 18:00 UTC on 2026-12-01.
    await refresh(41, "2026-12-01T23:30:00+05:30");
    let rows = await history();
    assert.equal(rows.length, 1);
    assert.equal(rows[0].github_project_id, row.github_project_id);
    assert.equal(rows[0].recorded_on, "2026-12-01");
    assert.equal(rows[0].stars, 41);
    assert.equal(rows[0].recorded_at.toISOString(), "2026-12-01T18:00:00.000Z");

    // Same UTC day, new count: the row updates in place.
    await refresh(45, "2026-12-01T23:00:00.000Z");
    rows = await history();
    assert.equal(rows.length, 1);
    assert.equal(rows[0].stars, 45);
    assert.equal(rows[0].recorded_at.toISOString(), "2026-12-01T23:00:00.000Z");

    // Same UTC day, same count: no row version is written.
    const unchanged = rows[0].xmin;
    await refresh(45, "2026-12-01T23:59:00.000Z");
    rows = await history();
    assert.equal(rows[0].xmin, unchanged);
    assert.equal(rows[0].recorded_at.toISOString(), "2026-12-01T23:00:00.000Z");

    // The next UTC day adds a row.
    await refresh(47, "2026-12-02T00:00:00.000Z");
    assert.deepEqual((await history()).map(entry => [entry.recorded_on, entry.stars]), [["2026-12-01", 45], ["2026-12-02", 47]]);

    // A real run detects the table once and records the refreshed repository.
    const previousToken = process.env.GITHUB_TOKEN;
    process.env.GITHUB_TOKEN = "github-test-token";
    t.after(() => {
      if (previousToken === undefined) delete process.env.GITHUB_TOKEN;
      else process.env.GITHUB_TOKEN = previousToken;
    });
    t.mock.method(globalThis, "fetch", async () => Response.json({ data: { repo0: { nameWithOwner: "example/older", stargazerCount: 7 } } }));
    const report = await refreshGithub(isolated, { slug: "older" });
    assert.equal(report.starHistoryAvailable, true);
    assert.equal(report.refreshed, 1);
    assert.equal((await client.query(`select count(*)::int as count from github_project_star_history_fixture history
      join github_projects_fixture project on project.id = history.github_project_id where project.repo = 'older' and history.stars = 7`)).rows[0].count, 1);
  });
});

test("failing repositories back off daily, weekly, then monthly, behind overdue healthy work", databaseTest, async (t) => {
  await fixture(t, async (client, isolated) => {
    await addRetryColumns(client);
    // Every repository was last checked 40 days ago; only the failure history differs.
    const cases = [
      ["healthy", 0, null],
      ["fail1-recent", 1, "23 hours"], ["fail1-cooled", 1, "25 hours"],
      ["fail3-recent", 3, "6 days"], ["fail3-cooled", 3, "9 days"],
      ["fail5-recent", 5, "29 days"], ["fail5-cooled", 5, "33 days"],
    ];
    for (const [repo, failures, ago] of cases) {
      await client.query(`
        insert into github_projects_fixture (owner,repo,full_name,repository_url,checked_at,last_attempt_at,consecutive_failures)
        values ('example',$1,'example/'||$1,'https://github.com/example/'||$1, now() - interval '40 days',
          case when $3::text is null then null else now() - $3::interval end, $2)
      `, [repo, failures, ago]);
    }
    await client.query(`insert into self_host_apps_fixture (slug,source_code_url,github_owner,github_repo,github_project_id)
      select repo,repository_url,owner,repo,id from github_projects_fixture`);

    const queue = async (args = {}) => (await rowsToRefresh(isolated, { all: true, ...args })).map(row => row.slug);
    // Healthy work is 40 days overdue. Cooled-down failures became due 3 days,
    // 2 days and 1 hour ago, so they follow in that order.
    assert.deepEqual(await queue(), ["healthy", "fail5-cooled", "fail3-cooled", "fail1-cooled"]);
    assert.deepEqual(await queue({ "max-age-hours": 12 }), ["healthy", "fail5-cooled", "fail3-cooled", "fail1-cooled"]);
    assert.deepEqual((await rowsToRefresh(isolated, { limit: 1 })).map(row => row.slug), ["healthy"]);

    // Named runs and --ignore-backoff skip the cooldown.
    assert.deepEqual(await queue({ slug: "fail5-recent" }), ["fail5-recent"]);
    assert.equal((await queue({ "ignore-backoff": true })).length, cases.length);
    // Without retry metadata (pre-migration queue) there is no backoff.
    assert.equal((await rowsToRefresh(isolated, { all: true }, false)).length, cases.length);

    // A successful refresh resets the counter, so the repository rejoins the normal queue.
    const [recent] = await rowsToRefresh(isolated, { slug: "fail1-recent" });
    const { rows: [{ now }] } = await client.query("select now()");
    await writeRepositoryFacts(isolated, recent, { nameWithOwner: "example/fail1-recent", stargazerCount: 3 }, now.toISOString(), false);
    assert.equal((await client.query("select consecutive_failures from github_projects_fixture where repo='fail1-recent'")).rows[0].consecutive_failures, 0);
    assert.ok((await queue()).includes("fail1-recent"));
    assert.ok(!(await queue({ "max-age-hours": 12 })).includes("fail1-recent"), "A fresh success still respects --max-age-hours");

    // Another failure on a cooled repository starts its next cooldown.
    const [cooled] = await rowsToRefresh(isolated, { slug: "fail1-cooled" });
    await writeFailureAttempt(isolated, cooled, now.toISOString(), false);
    assert.ok(!(await queue()).includes("fail1-cooled"));
  });
});
