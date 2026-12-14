#!/usr/bin/env node

import { mkdir, rename, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs, numberArg } from "./lib/args.mjs";
import { withClient } from "./lib/db.mjs";
import { databaseOptions } from "./lib/environment.mjs";
import { parseDockerTarget, fetchDockerRegistryFacts } from "./lib/docker-registry.mjs";
import { jobSummary } from "./lib/job-summary.mjs";

const LOCK_KEY_A = 1272026;
const LOCK_KEY_B = 4001;

export function dockerRefreshFailed(report) {
  const attempted = (report.refreshed ?? 0) + (report.failed ?? 0);
  if (attempted === 0) return false;
  return report.refreshed === 0 || report.failed * 100 > attempted * 40;
}

const failureBackoff = `case
  when coalesce(app.docker_consecutive_failures, 0) >= 5 then interval '30 days'
  when coalesce(app.docker_consecutive_failures, 0) >= 3 then interval '7 days'
  when coalesce(app.docker_consecutive_failures, 0) >= 1 then interval '24 hours'
  else interval '0 seconds'
end`;

async function atomicWriteJson(filePath, value) {
  await mkdir(dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.tmp`;
  await writeFile(tmp, `${JSON.stringify(value, null, 2)}\n`, { mode: 0o600 });
  await rename(tmp, filePath);
}

export async function assertDockerSchema(client) {
  const result = await client.query(`
    select
      count(*) filter (
        where attrelid = 'public.self_host_apps'::regclass
          and attname in (
            'docker_registry', 'docker_pull_count', 'docker_pull_gain_30d', 'docker_star_count',
            'docker_arches', 'docker_image_size_mb', 'docker_image_updated_at',
            'docker_checked_at', 'docker_last_attempt_at', 'docker_consecutive_failures'
          )
      ) = 10 as app_columns,
      to_regclass('public.self_host_app_daily_metrics') is not null as daily_metrics
    from pg_attribute
    where attrelid = 'public.self_host_apps'::regclass and not attisdropped
  `);
  const row = result.rows[0] ?? {};
  if (!row.app_columns || !row.daily_metrics) {
    throw new Error("Docker registry telemetry schema is missing (apply migration 20261214180000_self_host_telemetry_data_layer.sql first).");
  }
}

export async function rowsToRefreshDocker(client, args) {
  const limit = numberArg(args, "limit", 1200);
  const params = [];
  const conditions = [
    "app.published = true",
    "app.self_hosting_status = 'self_hostable'",
    "(app.docker_image is not null or app.docker_url is not null or coalesce(array_length(inst.docker_images, 1), 0) > 0 or coalesce(array_length(inst.docker_urls, 1), 0) > 0)",
  ];
  if (args.slug) {
    params.push(args.slug);
    conditions.push(`app.slug = $${params.length}`);
  }
  if (args["max-age-hours"] && !args.slug) {
    params.push(`${numberArg(args, "max-age-hours", 20)} hours`);
    conditions.push(`(greatest(app.docker_last_attempt_at, app.docker_checked_at) is null or greatest(app.docker_last_attempt_at, app.docker_checked_at) <= now() - $${params.length}::interval)`);
  }
  if (!args.slug && !args["ignore-backoff"]) {
    conditions.push(`(coalesce(app.docker_consecutive_failures, 0) = 0 or app.docker_last_attempt_at is null or app.docker_last_attempt_at <= now() - ${failureBackoff})`);
  }
  params.push(limit);
  const result = await client.query(
    `
      select
        app.id,
        app.slug,
        app.docker_image,
        app.docker_url,
        inst.docker_images,
        inst.docker_urls
      from public.self_host_apps app
      left join public.self_host_app_install_options inst on inst.app_id = app.id
      where ${conditions.join(" and ")}
      order by
        (greatest(app.docker_last_attempt_at, app.docker_checked_at) + ${failureBackoff}) nulls first,
        app.popularity_score desc nulls last,
        app.slug
      limit $${params.length}
    `,
    params,
  );
  return result.rows;
}

export async function writeDockerFacts(client, row, facts, checkedAt, dryRun) {
  if (dryRun) return;
  await client.query("begin");
  try {
    let gain30d = null;
    if (facts.docker_pull_count !== null) {
      await client.query(
        `
          insert into public.self_host_app_daily_metrics as metrics (
            app_id, recorded_on, docker_pulls, docker_stars, recorded_at
          )
          values ($1, ($2::timestamptz at time zone 'UTC')::date, $3, $4, $2::timestamptz)
          on conflict (app_id, recorded_on) do update set
            docker_pulls = coalesce(excluded.docker_pulls, metrics.docker_pulls),
            docker_stars = coalesce(excluded.docker_stars, metrics.docker_stars),
            recorded_at = excluded.recorded_at
          where (excluded.docker_pulls is not null and metrics.docker_pulls is distinct from excluded.docker_pulls)
             or (excluded.docker_stars is not null and metrics.docker_stars is distinct from excluded.docker_stars)
        `,
        [row.id, checkedAt, facts.docker_pull_count, facts.docker_star_count],
      );
      // True 30-day window: pick the daily snapshot closest to (today - 30 days)
      // within [today - 35d, today - 25d]. Never substitute a 1-day delta or retain
      // stale growth once a valid 30-day baseline is absent.
      const baseline = await client.query(
        `
          select docker_pulls
          from public.self_host_app_daily_metrics
          where app_id = $1
            and docker_pulls is not null
            and recorded_on between (($2::timestamptz at time zone 'UTC')::date - interval '35 days')::date
                                and (($2::timestamptz at time zone 'UTC')::date - interval '25 days')::date
          order by abs(recorded_on - (($2::timestamptz at time zone 'UTC')::date - 30)) asc, recorded_on desc
          limit 1
        `,
        [row.id, checkedAt],
      );
      if (baseline.rows[0]?.docker_pulls !== undefined && baseline.rows[0]?.docker_pulls !== null) {
        const delta = Number(facts.docker_pull_count) - Number(baseline.rows[0].docker_pulls);
        if (Number.isFinite(delta) && delta >= 0) gain30d = delta;
      }
    }

    await client.query(
      `
        update public.self_host_apps
        set
          docker_registry = $2,
          docker_pull_count = coalesce($3, docker_pull_count),
          docker_pull_gain_30d = case when $3 is not null then $4 else docker_pull_gain_30d end,
          docker_star_count = coalesce($5, docker_star_count),
          docker_arches = case when array_length($6::text[], 1) > 0 then $6::text[] else docker_arches end,
          docker_image_size_mb = coalesce($7, docker_image_size_mb),
          docker_image_updated_at = coalesce($8::timestamptz, docker_image_updated_at),
          docker_checked_at = $9::timestamptz,
          docker_last_attempt_at = $9::timestamptz,
          docker_consecutive_failures = 0
        where id = $1
      `,
      [
        row.id,
        facts.docker_registry,
        facts.docker_pull_count,
        gain30d,
        facts.docker_star_count,
        facts.docker_arches ?? [],
        facts.docker_image_size_mb,
        facts.docker_image_updated_at,
        checkedAt,
      ],
    );
    await client.query("commit");
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  }
}

export async function writeDockerFailure(client, row, attemptedAt, dryRun) {
  if (dryRun) return;
  await client.query(
    `
      update public.self_host_apps
      set
        docker_last_attempt_at = $2::timestamptz,
        docker_consecutive_failures = coalesce(docker_consecutive_failures, 0) + 1
      where id = $1
    `,
    [row.id, attemptedAt],
  );
}

export async function refreshDockerRegistry(client, args, { fetchImpl = fetch, signal } = {}) {
  await assertDockerSchema(client);
  const dryRun = Boolean(args["dry-run"]) || !args.apply;
  const concurrency = Math.max(1, Math.min(numberArg(args, "concurrency", 4), 10));
  const maxRuntimeMs = Math.max(1, numberArg(args, "max-runtime-minutes", 35)) * 60_000;
  const deadline = Date.now() + maxRuntimeMs;
  const checkedAt = new Date().toISOString();

  const rows = await rowsToRefreshDocker(client, args);
  let refreshed = 0;
  let skipped = 0;
  let stoppedEarly = false;
  const failures = [];
  const byRegistry = {};

  for (let index = 0; index < rows.length; index += concurrency) {
    if (signal?.aborted || Date.now() >= deadline) {
      stoppedEarly = true;
      break;
    }
    const chunk = rows.slice(index, index + concurrency);
    const fetched = await Promise.all(
      chunk.map(async (row) => {
        const target = parseDockerTarget(row);
        if (!target) return { row, target: null, facts: null, error: null };
        try {
          const facts = await fetchDockerRegistryFacts(target, { fetchImpl });
          return { row, target, facts, error: null };
        } catch (error) {
          return { row, target, facts: null, error };
        }
      }),
    );

    // Commit writes sequentially on the single pg.Client so transactions never interleave.
    for (const item of fetched) {
      if (!item.target) {
        skipped += 1;
        await writeDockerFailure(client, item.row, checkedAt, dryRun).catch(() => {});
        continue;
      }
      if (item.error) {
        failures.push({
          slug: item.row.slug,
          registry: item.target.registry,
          image: `${item.target.namespace}/${item.target.repository}:${item.target.tag}`,
          error: item.error.message,
        });
        await writeDockerFailure(client, item.row, checkedAt, dryRun).catch(() => {});
        continue;
      }
      try {
        await writeDockerFacts(client, item.row, item.facts, checkedAt, dryRun);
        refreshed += 1;
        byRegistry[item.facts.docker_registry] = (byRegistry[item.facts.docker_registry] ?? 0) + 1;
      } catch (error) {
        failures.push({
          slug: item.row.slug,
          registry: item.target.registry,
          image: `${item.target.namespace}/${item.target.repository}:${item.target.tag}`,
          error: error.message,
        });
        await writeDockerFailure(client, item.row, checkedAt, dryRun).catch(() => {});
      }
    }
  }

  const report = {
    checked_at: checkedAt,
    dry_run: dryRun,
    selected: rows.length,
    refreshed,
    skipped,
    failed: failures.length,
    stopped_early: stoppedEarly,
    by_registry: byRegistry,
    sample_failures: failures.slice(0, 20),
  };

  if (args["state-file"]) {
    await atomicWriteJson(args["state-file"], report).catch(() => {});
  }
  jobSummary("Docker registry facts", {
    Selected: rows.length,
    Refreshed: refreshed,
    Skipped: skipped,
    Failed: failures.length,
    "Stopped early": stoppedEarly,
    "Dry run": dryRun,
  }, failures);
  console.log(JSON.stringify(report, null, 2));
  return report;
}

async function main() {
  const args = parseArgs();
  if (args.slug !== undefined && (typeof args.slug !== "string" || !args.slug.trim())) {
    throw new Error("--slug needs an app slug");
  }
  const stateFile = args["state-file"] ?? join(homedir(), ".local", "state", "stack127", "self-host-docker", "status.json");
  const dbUrl = args.environment ? databaseOptions(args) : args["database-url"];

  const controller = new AbortController();
  const onSignal = () => controller.abort();
  process.on("SIGTERM", onSignal);
  process.on("SIGINT", onSignal);

  const report = await withClient(async (client) => {
    const lock = await client.query("select pg_try_advisory_lock($1, $2) as acquired", [LOCK_KEY_A, LOCK_KEY_B]);
    if (!lock.rows[0]?.acquired) {
      console.log("Another self-host Docker registry refresh holds the advisory lock; exiting 75.");
      process.exitCode = 75;
      return null;
    }
    try {
      return await refreshDockerRegistry(client, { ...args, "state-file": stateFile }, { signal: controller.signal });
    } finally {
      await client.query("select pg_advisory_unlock($1, $2)", [LOCK_KEY_A, LOCK_KEY_B]).catch(() => {});
    }
  }, dbUrl);

  process.off("SIGTERM", onSignal);
  process.off("SIGINT", onSignal);

  if (controller.signal.aborted) {
    process.exitCode = 143;
  } else if (report && dockerRefreshFailed(report)) {
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
