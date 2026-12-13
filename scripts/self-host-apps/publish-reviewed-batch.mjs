#!/usr/bin/env node

// One command for the post-research publish chain: validate a reviewed batch
// (with its RAM and storage estimates) before any write, cache managed icons,
// apply the reviews and the paired estimates in one transaction, refresh GitHub facts, and run
// a focused QA check on the newly published apps. Used by manual additions and
// by the unattended auto-enrich runner.

import { existsSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";
import { parseArgs } from "./lib/args.mjs";
import { withClient } from "./lib/db.mjs";
import { databaseOptions } from "./lib/environment.mjs";
import { getSelfHostAppCategory } from "./lib/categories.mjs";
import { normalizeRecord, validateRecord } from "./lib/schema.mjs";
import { validateSummary } from "./lib/summary-rules.mjs";
import { validateResourceEstimate } from "./lib/resource-review.mjs";
import { consistencyBlockers, iconBlockers, qaRowSelect, rowBlockers, summaryBlockers } from "./lib/qa-rules.mjs";
import { applyReviews } from "./apply-candidate-review.mjs";
import { applyResourceEstimates } from "./apply-resource-estimates.mjs";
import { refreshGithub } from "./refresh-github.mjs";
import {
  contentDigest,
  isManagedMediaUrl,
  mediaObjectPath,
  uploadMediaObject,
} from "../stack127/media/storage.mjs";

const decisions = new Set(["publish", "duplicate", "reject", "needs_review"]);
const repoRoot = fileURLToPath(new URL("../../", import.meta.url));
const managedIcon = (url) => isManagedMediaUrl(url, { directory: "self-host-apps", kind: "icons" });

const consistencyMessages = {
  database_contradiction: "requires_database is false but database_types lists a non-SQLite database",
  database_types_without_requirement: "database_types is set but requires_database is unknown",
  docker_high_risk_url: "docker_url points at a dev, CI, test or example file",
  official_docker_without_image_or_docs: "official docker_support needs docker_image, docker_url, compose_url or install_docs_url",
  closed_source_without_official_identity: "closed-source apps require website_url and publisher_name",
  source_project_without_code_or_license: "open and source-available apps require source_code_url and a verified license",
};

export function reviewRecords(input) {
  if (Array.isArray(input)) return input;
  if (Array.isArray(input?.records)) return input.records;
  if (Array.isArray(input?.reviews)) return input.reviews;
  return [input];
}

export function estimateRecords(input) {
  if (!input) return [];
  if (Array.isArray(input)) return input;
  if (Array.isArray(input.estimates)) return input.estimates;
  throw new Error("Estimate input must be an array or an { estimates: [] } object.");
}

export const reviewApp = (review) => review.app ?? review.project ?? review;

function withReviewApp(review, app) {
  if (review.app) return { ...review, app };
  if (review.project) return { ...review, project: app };
  return { ...review, ...app };
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Retry only Postgres deadlock and serialization failures. The cache worker
// touches stack127_revalidation_events from page triggers, so a publish can
// lose a deadlock race; the wrapped calls roll back fully before rethrowing.
export async function withDeadlockRetry(fn, { maxAttempts = 4, baseDelayMs = 500, delayFn = delay } = {}) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await fn(attempt);
    } catch (error) {
      if (!["40P01", "40001"].includes(error?.code) || attempt >= maxAttempts) throw error;
      await delayFn(baseDelayMs * 2 ** (attempt - 1));
    }
  }
}

function publishErrors(review, estimatesBySlug, { requireManagedIcons }) {
  const app = reviewApp(review);
  const input = { ...app, published: true };
  const validation = validateRecord(input);
  const record = normalizeRecord(input);
  const errors = [...validation.errors, ...validateSummary(record.summary).errors];
  const warnings = [...validation.warnings];

  if (/[—–]/.test(String(record.summary ?? ""))) errors.push("summary must not contain an em dash or en dash");
  for (const code of [...consistencyBlockers(record), ...summaryBlockers(record)]) {
    errors.push(consistencyMessages[code] ? `${code}: ${consistencyMessages[code]}` : code);
  }
  if (record.categories.length < 1 || record.categories.length > 3) errors.push("use one to three controlled categories");
  for (const slug of record.categories) {
    if (!getSelfHostAppCategory(slug)) errors.push(`unknown category: ${slug}`);
  }
  if (record.source_model === "unknown") errors.push("source_model must be verified before publication");
  if (record.self_hosting_status === "unknown") errors.push("self_hosting_status must be verified before publication");
  if (record.self_hosting_status === "self_hostable" && !record.install_docs_url) {
    errors.push("self-hostable apps require verified install_docs_url");
  }
  if (record.source_model === "closed_source") {
    if (!record.website_url) errors.push("closed-source apps require an official website_url");
    if (!record.publisher_name) errors.push("closed-source apps require a verified publisher_name");
  } else {
    if (!record.source_code_url) errors.push("open and source-available apps require source_code_url");
    if (!record.license || record.license_type === "unknown" || record.source_model === "unknown") {
      errors.push("open and source-available apps require a verified license and source model");
    }
  }
  const provenance = [
    record.website_url, record.source_code_url, record.docs_url,
    record.install_docs_url, record.docker_url, record.icon_source_url,
  ].filter((value) => typeof value === "string" && /^https?:\/\//i.test(value));
  if (provenance.length === 0) errors.push("published records require at least one source URL");

  if (record.self_hosting_status === "self_hostable") {
    const estimates = estimatesBySlug.get(record.slug) ?? new Map();
    for (const kind of ["ram", "storage"]) {
      const estimate = estimates.get(kind);
      if (!estimate) errors.push(`missing ${kind} estimate for ${record.slug}`);
      else if (estimate.error) errors.push(estimate.error);
    }
  }
  if (requireManagedIcons && !managedIcon(record.icon_url)) errors.push("a managed icon_url is required before publication");

  return { record, errors: [...new Set(errors)], warnings };
}

export function validateReviewedBatch(reviews, estimates = [], { requireManagedIcons = false } = {}) {
  const errors = [];
  const warnings = [];
  const list = reviewRecords(reviews);
  const add = (review, slug, messages) => {
    if (messages.length) errors.push({ candidate_id: review?.candidate_id ?? null, slug: slug ?? null, errors: messages });
  };

  const estimatesBySlug = new Map();
  const validatedEstimates = [];
  for (const raw of estimateRecords(estimates)) {
    const slug = String(raw?.slug ?? "").trim();
    const kind = raw?.resource_kind;
    const bySlug = estimatesBySlug.get(slug) ?? new Map();
    estimatesBySlug.set(slug, bySlug);
    if (bySlug.has(kind)) {
      bySlug.set(kind, { error: `duplicate ${kind} estimate for ${slug}` });
      continue;
    }
    try {
      const estimate = validateResourceEstimate(raw);
      bySlug.set(kind, { estimate });
      validatedEstimates.push(estimate);
    } catch (error) {
      bySlug.set(kind, { error: error.message });
    }
  }

  const candidateIds = new Set();
  const publishSlugs = new Set();
  for (const review of list) {
    const messages = [];
    const decision = review?.decision ?? "publish";
    let slug = null;
    if (!review?.candidate_id) messages.push("candidate_id is required");
    else if (candidateIds.has(review.candidate_id)) messages.push(`repeated candidate_id: ${review.candidate_id}`);
    else candidateIds.add(review.candidate_id);

    if (!decisions.has(decision)) messages.push(`unsupported decision: ${decision}`);
    else if (decision === "duplicate" && !review.app_id) messages.push("duplicate decisions require app_id");
    else if ((decision === "reject" || decision === "needs_review") && !String(review.reason ?? "").trim()) {
      messages.push(`${decision} decisions require reason`);
    } else if (decision === "publish") {
      const result = publishErrors(review, estimatesBySlug, { requireManagedIcons });
      slug = result.record.slug;
      messages.push(...result.errors);
      warnings.push(...result.warnings.map((warning) => `${slug}: ${warning}`));
      if (slug && publishSlugs.has(slug)) messages.push(`repeated publish slug: ${slug}`);
      if (slug) publishSlugs.add(slug);
    }
    add(review, slug, messages);
  }

  for (const slug of estimatesBySlug.keys()) {
    if (!publishSlugs.has(slug)) warnings.push(`estimate for ${slug || "<missing slug>"} has no publish decision in this batch and is ignored`);
  }

  return { valid: errors.length === 0, errors, warnings, estimates: validatedEstimates.filter((row) => publishSlugs.has(row.slug)) };
}

function envFileValues(file) {
  const values = {};
  if (!existsSync(file)) return values;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const index = trimmed.indexOf("=");
    if (index === -1) continue;
    values[trimmed.slice(0, index).trim()] = trimmed.slice(index + 1).trim().replace(/^['"]|['"]$/g, "");
  }
  return values;
}

// Media credentials always come from the named environment's own env file, as
// one matched URL and key pair. An inherited process.env pair is used only when
// the file has neither value, so the URL and key can never come from different
// projects, and a development upload can never use the production project.
export function mediaCredentials(environment = "development", { root = repoRoot, env = process.env } = {}) {
  if (!["development", "production"].includes(environment)) throw new Error("environment must be development or production");
  const file = environment === "production" ? ".env.database" : ".env.local";
  const values = envFileValues(`${root}/${file}`);
  let supabaseUrl;
  let secretKey;
  if (values.SUPABASE_URL || values.SUPABASE_SECRET_KEY) {
    if (!values.SUPABASE_URL || !values.SUPABASE_SECRET_KEY) {
      throw new Error(`${file} must set both SUPABASE_URL and SUPABASE_SECRET_KEY`);
    }
    supabaseUrl = values.SUPABASE_URL;
    secretKey = values.SUPABASE_SECRET_KEY;
  } else if (env.SUPABASE_URL && env.SUPABASE_SECRET_KEY) {
    supabaseUrl = env.SUPABASE_URL;
    secretKey = env.SUPABASE_SECRET_KEY;
  }
  if (!supabaseUrl || !secretKey) throw new Error(`SUPABASE_URL and SUPABASE_SECRET_KEY are required in ${file}`);
  if (environment === "development") {
    const production = envFileValues(`${root}/.env.database`).SUPABASE_URL;
    if (production && production.replace(/\/$/, "") === supabaseUrl.replace(/\/$/, "")) {
      throw new Error("Refusing development icon upload: the media project matches production");
    }
  }
  return { supabaseUrl, secretKey };
}

function iconSourceCandidates(app) {
  const candidates = [];
  if (app.icon_source_url) candidates.push({ kind: "official image", url: app.icon_source_url });
  for (const value of [app.website_url, app.publisher_url, app.source_code_url]) {
    if (!value) continue;
    try {
      const domain = new URL(value).hostname;
      candidates.push({ kind: "favicon fallback", url: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=256` });
      break;
    } catch {
      continue;
    }
  }
  return candidates;
}

async function fetchIconBytes(url, fetchImpl) {
  let lastError;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const response = await fetchImpl(url, {
        headers: {
          Accept: "image/avif,image/webp,image/png,image/jpeg,image/svg+xml,image/*,*/*;q=0.8",
          "User-Agent": "stack127-icon-cache",
        },
        redirect: "follow",
        signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok) throw new Error(`Icon fetch failed ${response.status}: ${url}`);
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length > 5 * 1024 * 1024) throw new Error(`Icon is larger than 5 MB: ${url}`);
      return bytes;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

// Same normalization as cache-icons.mjs: a 256x256 transparent PNG.
export async function normalizeIconPng(bytes) {
  return sharp(bytes, { density: 256 })
    .resize(256, 256, { fit: "contain", background: { alpha: 0, b: 0, g: 0, r: 0 }, withoutEnlargement: true })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

export async function cacheAppIcon(app, {
  environment = "development",
  refresh = false,
  fetchImpl = fetch,
  uploadImpl = uploadMediaObject,
  normalizeImpl = normalizeIconPng,
  credentials,
  root,
} = {}) {
  if (!refresh && managedIcon(app.icon_url)) return { ...app };
  const slug = normalizeRecord(app).slug;
  const candidates = iconSourceCandidates(app);
  if (!candidates.length) throw new Error(`${slug}: no official image or icon domain`);
  const { supabaseUrl, secretKey } = credentials ?? mediaCredentials(environment, { root });
  const failures = [];
  for (const candidate of candidates) {
    try {
      const png = await normalizeImpl(await fetchIconBytes(candidate.url, fetchImpl));
      const objectPath = mediaObjectPath({
        directory: "self-host-apps", digest: contentDigest(png), extension: "png", kind: "icons", slug,
      });
      const iconUrl = await uploadImpl({ bytes: png, contentType: "image/png", objectPath, supabaseUrl, secretKey });
      if (!managedIcon(iconUrl)) throw new Error(`upload returned an unmanaged URL for ${slug}`);
      return { ...app, icon_source_url: candidate.url, icon_url: iconUrl };
    } catch (error) {
      failures.push(`${candidate.kind}: ${error.message}`);
    }
  }
  throw new Error(`${slug}: icon caching failed (${failures.join("; ")})`);
}

const isGithubApp = (app) => app.source_code_host === "github" || String(app.source_code_url ?? "").startsWith("https://github.com/");

// Same rules as qa-gate.mjs, limited to the apps this batch published.
export async function postPublishQa(client, appIds) {
  if (!appIds.length) return [];
  const result = await client.query(
    `select ${qaRowSelect}
      from public.self_host_apps
      left join public.self_host_app_resource_estimates resource on resource.app_id = self_host_apps.id
      where self_host_apps.id = any($1::uuid[])
      order by slug`,
    [appIds],
  );
  return result.rows.flatMap((row) => {
    const blockers = row.self_hosting_status === "self_hostable"
      ? rowBlockers(row)
      : [...new Set([...iconBlockers(row), ...summaryBlockers(row), ...consistencyBlockers(row)])];
    if (!row.published) blockers.push("not_published");
    return blockers.length ? [{ slug: row.slug, app_id: row.id, blockers }] : [];
  });
}

const previewIcon = (slug) =>
  `https://preview.invalid/storage/v1/object/public/stack127-media/directories/self-host-apps/icons/${slug}-preview.png`;

export async function publishReviewedBatch(client, {
  reviews,
  estimates = [],
  environment = "development",
  apply = false,
  skipIcons = false,
  skipGithubRefresh = false,
} = {}, deps = {}) {
  const retry = (fn) => withDeadlockRetry(fn, deps.retryOptions);
  let prepared = structuredClone(reviewRecords(reviews));
  const counts = { publish: 0, duplicate: 0, reject: 0, needs_review: 0 };
  for (const review of prepared) counts[review.decision ?? "publish"] = (counts[review.decision ?? "publish"] ?? 0) + 1;

  const check = (requireManagedIcons) => {
    const validation = validateReviewedBatch(prepared, estimates, { requireManagedIcons });
    if (!validation.valid) {
      throw Object.assign(new Error(`Reviewed batch is invalid: ${validation.errors.map((row) => `${row.slug ?? row.candidate_id}: ${row.errors.join("; ")}`).join(" | ")}`), { validation });
    }
    return validation;
  };
  let validation = check(apply && skipIcons);

  const iconsPending = [];
  if (apply && !skipIcons) {
    const cacheIcon = deps.cacheIcon ?? cacheAppIcon;
    prepared = await Promise.all(prepared.map(async (review) => {
      if ((review.decision ?? "publish") !== "publish" || managedIcon(reviewApp(review).icon_url)) return review;
      return withReviewApp(review, await cacheIcon(reviewApp(review), { environment }));
    }));
  }
  if (apply) validation = check(true);
  else {
    // A preview never uploads. Mark pending icons and give the read-only
    // transaction a placeholder so the other publish checks still run.
    prepared = prepared.map((review) => {
      if ((review.decision ?? "publish") !== "publish" || managedIcon(reviewApp(review).icon_url)) return review;
      const slug = normalizeRecord(reviewApp(review)).slug;
      iconsPending.push(slug);
      return withReviewApp(review, { ...reviewApp(review), icon_url: previewIcon(slug) });
    });
  }

  const appBySlug = new Map(prepared
    .filter((review) => (review.decision ?? "publish") === "publish")
    .map((review) => [normalizeRecord(reviewApp(review)).slug, normalizeRecord(reviewApp(review))]));
  const estimatesFor = (results) => {
    const selfHostable = new Set(results
      .filter((row) => row.decision === "publish" && appBySlug.get(row.slug)?.self_hosting_status === "self_hostable")
      .map((row) => row.slug));
    return validation.estimates.filter((row) => selfHostable.has(row.slug));
  };

  let results;
  let publishEstimates;
  let estimatesApplied = 0;
  if (apply) {
    // Reviews and their estimates commit together or not at all. A deadlock
    // rolls the whole transaction back before the retry.
    results = await retry(async () => {
      await client.query("begin");
      try {
        const applied = await (deps.applyReviews ?? applyReviews)(client, prepared, false, { manageTransaction: false });
        const rows = estimatesFor(applied);
        if (rows.length) await (deps.applyResourceEstimates ?? applyResourceEstimates)(client, rows, true, { manageTransaction: false });
        await client.query("commit");
        return applied;
      } catch (error) {
        try {
          await client.query("rollback");
        } catch (rollbackError) {
          error.message = `${error.message}; rollback failed: ${rollbackError.message}`;
        }
        throw error;
      }
    });
    publishEstimates = estimatesFor(results);
    estimatesApplied = publishEstimates.length;
  } else {
    results = await retry(() => (deps.applyReviews ?? applyReviews)(client, prepared, true));
    publishEstimates = estimatesFor(results);
  }
  const published = results.filter((row) => row.decision === "publish");
  const publishedSlugs = published.map((row) => row.slug);

  const githubRefreshed = [];
  const githubWarnings = [];
  if (apply && !skipGithubRefresh) {
    for (const slug of publishedSlugs) {
      if (!isGithubApp(appBySlug.get(slug) ?? {})) continue;
      try {
        const report = await (deps.refreshGithub ?? refreshGithub)(client, { slug });
        if (report?.failed) githubWarnings.push(`${slug}: ${report.failures?.map((row) => row.error).join("; ") || "GitHub refresh failed"}`);
        else githubRefreshed.push(slug);
      } catch (error) {
        githubWarnings.push(`${slug}: ${error.message}`);
      }
    }
  }

  const qaBlockers = apply
    ? await (deps.postPublishQa ?? postPublishQa)(client, published.map((row) => row.app_id).filter(Boolean))
    : [];

  return {
    applied: apply,
    environment,
    counts,
    published_slugs: publishedSlugs,
    estimates_validated: publishEstimates.length,
    estimates_applied: estimatesApplied,
    icons_pending: iconsPending,
    github_refreshed: githubRefreshed,
    github_warnings: githubWarnings,
    qa_blockers: qaBlockers,
    warnings: validation.warnings,
    results,
  };
}

async function main() {
  const args = parseArgs();
  for (const flag of ["apply", "skip-icons", "skip-github-refresh"]) {
    if (args[flag] !== undefined && args[flag] !== true) throw new Error(`--${flag} is a flag and does not accept a value`);
  }
  if (!args.reviews || args.reviews === true) throw new Error("Pass --reviews <reviewed.json>.");
  const environment = args.environment ?? "development";
  const databaseUrl = databaseOptions({ ...args, environment });
  const reviews = reviewRecords(JSON.parse(await readFile(args.reviews, "utf8")));
  const estimates = args.estimates ? estimateRecords(JSON.parse(await readFile(args.estimates, "utf8"))) : [];
  const report = await withClient((client) => publishReviewedBatch(client, {
    reviews,
    estimates,
    environment,
    apply: args.apply === true,
    skipIcons: args["skip-icons"] === true,
    skipGithubRefresh: args["skip-github-refresh"] === true,
  }), databaseUrl);
  console.log(JSON.stringify(report, null, 2));
  if (report.qa_blockers.length) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((error) => {
  console.error(error.message);
  if (error.validation) console.error(JSON.stringify(error.validation.errors, null, 2));
  process.exit(1);
});
