#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, rename, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs, numberArg } from "./lib/args.mjs";
import { withClient } from "./lib/db.mjs";
import { databaseOptions } from "./lib/environment.mjs";
import { jobSummary } from "./lib/job-summary.mjs";
import { readBoundedJson, readBoundedText } from "./lib/bounded-http.mjs";

const LOCK_KEY_A = 1272026;
const LOCK_KEY_B = 4002;
const REPO_ROOT = fileURLToPath(new URL("../../", import.meta.url));
const MIN_RATE_LIMIT_REMAINING = 300;
const MAX_GITHUB_REST_BYTES = 2 * 1024 * 1024;

function envFileKey(file, key) {
  if (!existsSync(file)) return null;
  const pattern = new RegExp(`^\\s*(?:export\\s+)?${key}\\s*=`);
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    if (!pattern.test(line)) continue;
    let value = line.slice(line.indexOf("=") + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    return value.trim() || null;
  }
  return null;
}

let cachedToken;
export function resolveGithubToken() {
  if (cachedToken !== undefined) return cachedToken;
  if (process.env.GITHUB_TOKEN) {
    cachedToken = process.env.GITHUB_TOKEN.trim();
    return cachedToken;
  }
  const fromRepos = envFileKey(join(REPO_ROOT, ".env.repos"), "GITHUB_TOKEN");
  if (fromRepos) {
    cachedToken = fromRepos;
    return cachedToken;
  }
  try {
    cachedToken = execFileSync("gh", ["auth", "token"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    cachedToken = "";
  }
  return cachedToken;
}

async function atomicWriteJson(filePath, value) {
  await mkdir(dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.tmp`;
  await writeFile(tmp, `${JSON.stringify(value, null, 2)}\n`, { mode: 0o600 });
  await rename(tmp, filePath);
}

export async function assertGithubActivitySchema(client) {
  const result = await client.query(`
    select count(*) = 4 as available
    from pg_attribute
    where attrelid = 'public.github_projects'::regclass
      and attname in ('commit_activity', 'commit_activity_checked_at', 'contributors_count', 'contributors_checked_at')
      and not attisdropped
  `);
  if (result.rows[0]?.available !== true) {
    throw new Error("GitHub activity telemetry columns are missing (apply migration 20261214180000_self_host_telemetry_data_layer.sql first).");
  }
}

export function normalizeCommitActivity(weeks) {
  if (!Array.isArray(weeks) || weeks.length === 0) return null;
  const cleaned = weeks
    .filter((entry) => entry && Number.isInteger(entry.week) && Number.isInteger(entry.total))
    .slice(-52)
    .map((entry) => ({
      week: entry.week,
      total: Math.max(0, entry.total),
      days: Array.isArray(entry.days) && entry.days.length === 7
        ? entry.days.map((d) => (Number.isInteger(d) && d >= 0 ? d : 0))
        : [0, 0, 0, 0, 0, 0, 0],
    }));
  if (!cleaned.length) return null;
  const total52w = cleaned.reduce((sum, entry) => sum + entry.total, 0);
  const activeWeeks52w = cleaned.filter((entry) => entry.total > 0).length;
  return { total_52w: total52w, active_weeks_52w: activeWeeks52w, weeks: cleaned };
}

export function parseContributorsCount(responseStatus, linkHeader, body) {
  if (responseStatus === 204) return 0;
  if (typeof linkHeader === "string") {
    const match = linkHeader.match(/[?&]page=(\d+)>;\s*rel="last"/);
    if (match) {
      const parsed = Number(match[1]);
      if (Number.isInteger(parsed) && parsed >= 0) return parsed;
    }
  }
  if (Array.isArray(body)) return body.length;
  return null;
}

async function githubRest(url, token, fetchImpl) {
  const response = await fetchImpl(url, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "User-Agent": "stack127-self-host-activity/1.0",
    },
    redirect: "error",
    signal: AbortSignal.timeout(20_000),
  });
  const remainingHeader = response.headers.get("x-ratelimit-remaining");
  const remaining = remainingHeader !== null ? Number(remainingHeader) : null;
  return { response, remaining: Number.isFinite(remaining) ? remaining : null };
}

export function isGithubRateLimit(response, remaining, bodyText = "") {
  if (response.status === 429) return true;
  if (response.status !== 403) return false;
  if (remaining === 0) return true;
  if (response.headers?.get?.("retry-after")) return true;
  return /rate limit|secondary rate|abuse detection/i.test(String(bodyText ?? ""));
}

export async function fetchRepoActivity(owner, repo, token, { fetchImpl = fetch, retry202DelayMs = 1500 } = {}) {
  const base = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  let remaining = null;

  // 1. 52-week commit activity (GitHub returns 202 when computing stats cache).
  let commitActivity = null;
  let commitActivityReady = false;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const { response, remaining: rem } = await githubRest(`${base}/stats/commit_activity`, token, fetchImpl);
    if (rem !== null) remaining = rem;
    if (response.status === 200) {
      const body = await readBoundedJson(response, MAX_GITHUB_REST_BYTES);
      commitActivity = normalizeCommitActivity(body);
      commitActivityReady = true;
      break;
    }
    if (response.status === 204) {
      commitActivity = { total_52w: 0, active_weeks_52w: 0, weeks: [] };
      commitActivityReady = true;
      break;
    }
    if (response.status === 202) {
      if (attempt === 0 && retry202DelayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, retry202DelayMs));
        continue;
      }
      // Stats still warming; keep commitActivityReady=false so next pass retries it.
      break;
    }
    const errText = await readBoundedText(response, 16 * 1024).catch(() => "");
    const error = new Error(`GitHub commit_activity HTTP ${response.status} for ${owner}/${repo}`);
    error.status = response.status;
    error.remaining = remaining;
    error.rateLimited = isGithubRateLimit(response, remaining, errText);
    throw error;
  }

  // 2. Contributors count (uses per_page=1 + Link rel="last" header).
  // Note: GitHub returns HTTP 403 ("too large to list contributors") on massive
  // repos like torvalds/linux even with quota left; only real rate limits abort.
  let contributorsCount = null;
  const contribRes = await githubRest(`${base}/contributors?per_page=1&anon=false`, token, fetchImpl);
  if (contribRes.remaining !== null) remaining = contribRes.remaining;
  if (contribRes.response.status === 200) {
    const body = await readBoundedJson(contribRes.response, MAX_GITHUB_REST_BYTES);
    contributorsCount = parseContributorsCount(200, contribRes.response.headers.get("link"), body);
  } else if (contribRes.response.status === 204) {
    contributorsCount = 0;
  } else if (contribRes.response.status === 403 || contribRes.response.status === 429) {
    const errText = await readBoundedText(contribRes.response, 16 * 1024).catch(() => "");
    if (isGithubRateLimit(contribRes.response, contribRes.remaining, errText)) {
      const error = new Error(`GitHub contributors rate limited (${contribRes.response.status})`);
      error.status = contribRes.response.status;
      error.remaining = remaining;
      error.rateLimited = true;
      throw error;
    }
  }

  return { commitActivity, commitActivityReady, contributorsCount, remaining };
}

export async function rowsToRefreshActivity(client, args) {
  const limit = numberArg(args, "limit", 850);
  const maxAgeDays = numberArg(args, "max-age-days", 7);
  const params = [];
  const conditions = [
    "gp.owner is not null",
    "gp.repo is not null",
    "coalesce(gp.consecutive_failures, 0) < 3",
    "exists (select 1 from public.self_host_apps app where app.github_project_id = gp.id and app.published = true and app.self_hosting_status = 'self_hostable')",
  ];
  if (args.slug) {
    params.push(args.slug);
    conditions.push(`exists (select 1 from public.self_host_apps app where app.github_project_id = gp.id and app.slug = $${params.length})`);
  } else {
    params.push(`${maxAgeDays} days`);
    conditions.push(`(gp.commit_activity_checked_at is null or gp.commit_activity_checked_at <= now() - $${params.length}::interval)`);
  }
  params.push(limit);
  const result = await client.query(
    `
      select gp.id, gp.owner, gp.repo, gp.stars
      from public.github_projects gp
      where ${conditions.join(" and ")}
      order by gp.commit_activity_checked_at nulls first, gp.stars desc nulls last, gp.id
      limit $${params.length}
    `,
    params,
  );
  return result.rows;
}

export async function refreshGithubActivity(client, args, { fetchImpl = fetch, token = resolveGithubToken(), signal } = {}) {
  await assertGithubActivitySchema(client);
  if (!token) throw new Error("GITHUB_TOKEN is required for GitHub activity refresh.");

  const dryRun = Boolean(args["dry-run"]) || !args.apply;
  const concurrency = Math.max(1, Math.min(numberArg(args, "concurrency", 4), 8));
  const maxRuntimeMs = Math.max(1, numberArg(args, "max-runtime-minutes", 25)) * 60_000;
  const deadline = Date.now() + maxRuntimeMs;
  const checkedAt = new Date().toISOString();

  const rows = await rowsToRefreshActivity(client, args);
  let refreshed = 0;
  let warming202 = 0;
  let stoppedForRateLimit = false;
  let stoppedEarly = false;
  let lastRemaining = null;
  const failures = [];

  for (let index = 0; index < rows.length; index += concurrency) {
    if (signal?.aborted || Date.now() >= deadline) {
      stoppedEarly = true;
      break;
    }
    if (stoppedForRateLimit || (lastRemaining !== null && lastRemaining < MIN_RATE_LIMIT_REMAINING)) {
      stoppedForRateLimit = true;
      break;
    }
    const chunk = rows.slice(index, index + concurrency);
    const fetched = await Promise.all(
      chunk.map(async (row) => {
        try {
          const data = await fetchRepoActivity(row.owner, row.repo, token, { fetchImpl });
          return { row, data, error: null };
        } catch (error) {
          return { row, data: null, error };
        }
      }),
    );

    for (const item of fetched) {
      const rem = item.data?.remaining ?? item.error?.remaining;
      if (rem !== null && rem !== undefined) {
        lastRemaining = rem;
      }
      if (item.error) {
        failures.push({ repo: `${item.row.owner}/${item.row.repo}`, error: item.error.message });
        if (item.error.rateLimited || item.error.status === 429) {
          stoppedForRateLimit = true;
        } else if (!dryRun && [403, 404, 422, 451].includes(item.error.status)) {
          // Move permanently unavailable repos to the back of the 7-day rolling queue.
          await client.query(
            `update public.github_projects set commit_activity_checked_at = $2::timestamptz, row_updated_at = now() where id = $1`,
            [item.row.id, checkedAt],
          ).catch(() => {});
        }
        continue;
      }
      const { commitActivity, commitActivityReady, contributorsCount } = item.data;
      if (!commitActivityReady) warming202 += 1;
      if (!dryRun) {
        await client.query(
          `
            update public.github_projects
            set
              commit_activity = case when $2::boolean then $3::jsonb else commit_activity end,
              commit_activity_checked_at = case when $2::boolean then $4::timestamptz else commit_activity_checked_at end,
              contributors_count = coalesce($5, contributors_count),
              contributors_checked_at = case when $5 is not null then $4::timestamptz else contributors_checked_at end,
              row_updated_at = now()
            where id = $1
          `,
          [
            item.row.id,
            commitActivityReady,
            commitActivity === null ? null : JSON.stringify(commitActivity),
            checkedAt,
            contributorsCount,
          ],
        );
      }
      if (commitActivityReady || contributorsCount !== null) refreshed += 1;
    }
  }

  const report = {
    checked_at: checkedAt,
    dry_run: dryRun,
    selected: rows.length,
    refreshed,
    warming_202: warming202,
    failed: failures.length,
    rate_limit_remaining: lastRemaining,
    stopped_for_rate_limit: stoppedForRateLimit,
    stopped_early: stoppedEarly,
    sample_failures: failures.slice(0, 20),
  };

  if (args["state-file"]) {
    await atomicWriteJson(args["state-file"], report).catch(() => {});
  }
  jobSummary("GitHub commit activity & contributors", {
    Selected: rows.length,
    Refreshed: refreshed,
    "Warming (202)": warming202,
    Failed: failures.length,
    "Rate limit remaining": lastRemaining ?? "unknown",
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
  const stateFile = args["state-file"] ?? join(homedir(), ".local", "state", "stack127", "self-host-activity", "github-activity-status.json");
  const dbUrl = args.environment ? databaseOptions(args) : args["database-url"];

  const controller = new AbortController();
  const onSignal = () => controller.abort();
  process.on("SIGTERM", onSignal);
  process.on("SIGINT", onSignal);

  const report = await withClient(async (client) => {
    const lock = await client.query("select pg_try_advisory_lock($1, $2) as acquired", [LOCK_KEY_A, LOCK_KEY_B]);
    if (!lock.rows[0]?.acquired) {
      console.log("Another self-host GitHub activity refresh holds the advisory lock; exiting 75.");
      process.exitCode = 75;
      return null;
    }
    try {
      return await refreshGithubActivity(client, { ...args, "state-file": stateFile }, { signal: controller.signal });
    } finally {
      await client.query("select pg_advisory_unlock($1, $2)", [LOCK_KEY_A, LOCK_KEY_B]).catch(() => {});
    }
  }, dbUrl);

  process.off("SIGTERM", onSignal);
  process.off("SIGINT", onSignal);

  if (controller.signal.aborted) {
    process.exitCode = 143;
  } else if (report) {
    const attempted = report.refreshed + report.failed;
    if (attempted > 0 && (report.refreshed === 0 || report.failed * 100 > attempted * 30)) {
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
