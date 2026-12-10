// Tell IndexNow engines (Bing, Yandex, Seznam, Naver) which indexable pages
// changed in a deploy. The release and frontend refresh workflows capture the
// live sitemap before deployment, then run this after the new export is live.
// Only URLs that are new or have a new lastmod are sent.
//
// Dry run (default):  node --env-file=.env.local scripts/stack127/search-services/indexnow.mjs
// Workflow submit:    node scripts/stack127/search-services/indexnow.mjs --submit \
//                       --previous "$RUNNER_TEMP/sitemap-before.xml" --sitemap "$RUNNER_TEMP/frontend-assets/sitemap.xml"
import { readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";

// Public by design: engines fetch https://stack127.com/<key>.txt to verify it.
export const INDEXNOW_KEY = "7429684c3cfae61217e08e819cb1db05";
export const SITE_ORIGIN = "https://stack127.com";
export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
export const INDEXNOW_BATCH_LIMIT = 10_000;
const SITE_HOST = new URL(SITE_ORIGIN).hostname;

const responseNotes = {
  200: "received",
  202: "received; key validation pending",
  400: "bad request format",
  403: `key not valid: ${SITE_ORIGIN}/${INDEXNOW_KEY}.txt is missing or does not hold the key`,
  422: "a URL does not belong to the host, or the key does not match the protocol",
  429: "too many requests; engines may treat this as spam",
};

/** Clean canonical production page URL: https, stack127.com, no query, fragment, port, or credentials. */
export function isSubmittableUrl(value, origin = SITE_ORIGIN) {
  let url;
  try { url = new URL(value); } catch { return false; }
  const site = new URL(origin);
  return url.protocol === "https:" && url.origin === site.origin && url.hostname === SITE_HOST
    && !url.search && !value.includes("?") && !url.hash && !value.includes("#")
    && !url.username && !url.password && !url.port
    && !url.pathname.startsWith("/api/") && !url.pathname.startsWith("/vitals")
    && !url.pathname.endsWith(".txt") && !url.pathname.endsWith(".json") && !url.pathname.endsWith(".xml");
}

export function pageUrl(slug, origin = SITE_ORIGIN) {
  return `${origin}${slug ? `/${slug}` : "/"}`;
}

const decode = text => text.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

/**
 * @returns {Map<string, string | null>} URL to lastmod.
 * Throws on a truncated or non-sitemap body, so a partial download can never
 * make unchanged URLs look new.
 */
export function parseSitemap(xml) {
  const body = xml.trim();
  if (!/<urlset[\s>]/.test(body) || !body.endsWith("</urlset>")) {
    throw new Error("Sitemap is incomplete or not a <urlset> document");
  }
  const entries = new Map();
  for (const [, block] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = /<loc>\s*([^<]+?)\s*<\/loc>/.exec(block)?.[1];
    if (!loc) continue;
    entries.set(decode(loc), /<lastmod>\s*([^<]+?)\s*<\/lastmod>/.exec(block)?.[1] ?? null);
  }
  return entries;
}

const sameTime = (left, right) => {
  if (!left || !right) return left === right;
  const a = Date.parse(left), b = Date.parse(right);
  return Number.isNaN(a) || Number.isNaN(b) ? left === right : a === b;
};

/**
 * Pick the URLs to send.
 * @param {{ candidates: Array<{url: string, lastmod?: string | null, is_published?: boolean, is_indexable?: boolean}>,
 *   previous?: Map<string, string | null> | null, registry?: Set<string> | null, origin?: string }} input
 * `previous` is the live sitemap before deployment; null sends every candidate.
 * `registry`, when given, is the set of published, indexable page URLs; others are dropped.
 */
export function selectIndexNowUrls({ candidates, previous = null, registry = null, origin = SITE_ORIGIN }) {
  const urls = new Set();
  for (const page of candidates) {
    if (page.is_published === false || page.is_indexable === false) continue;
    if (!isSubmittableUrl(page.url, origin)) continue;
    if (registry && !registry.has(page.url)) continue;
    if (previous && previous.has(page.url) && sameTime(previous.get(page.url), page.lastmod ?? null)) continue;
    urls.add(page.url);
  }
  return [...urls].sort();
}

export function indexNowBatches(urls, limit = INDEXNOW_BATCH_LIMIT) {
  const batches = [];
  for (let start = 0; start < urls.length; start += limit) batches.push(urls.slice(start, start + limit));
  return batches;
}

async function readSitemap(source, fetchImplementation = fetch) {
  if (/^https:\/\//.test(source)) {
    const response = await fetchImplementation(source, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(30_000) });
    if (response.status !== 200) throw new Error(`Sitemap ${source} returned HTTP ${response.status}`);
    return parseSitemap(await response.text());
  }
  return parseSitemap(await readFile(source, "utf8"));
}

async function readRegistry(connectionString) {
  const pool = new pg.Pool({ connectionString, max: 1, connectionTimeoutMillis: 15_000, statement_timeout: 30_000 });
  try {
    const { rows } = await pool.query(`select slug, is_published, is_indexable, updated_at
      from public.stack127_pages order by slug`);
    return rows.map(row => ({
      url: pageUrl(row.slug), is_published: row.is_published, is_indexable: row.is_indexable,
      lastmod: row.updated_at ? new Date(row.updated_at).toISOString() : null,
    }));
  } finally {
    await pool.end();
  }
}

async function keyFileIsLive(fetchImplementation = fetch) {
  const response = await fetchImplementation(`${SITE_ORIGIN}/${INDEXNOW_KEY}.txt`, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(20_000) });
  const body = response.status === 200 ? (await response.text()).trim() : "";
  return { ok: body === INDEXNOW_KEY, status: response.status };
}

export async function submitIndexNow(urls, fetchImplementation = fetch) {
  const results = [];
  for (const urlList of indexNowBatches(urls)) {
    const response = await fetchImplementation(INDEXNOW_ENDPOINT, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(30_000),
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: SITE_HOST, key: INDEXNOW_KEY, keyLocation: `${SITE_ORIGIN}/${INDEXNOW_KEY}.txt`, urlList }),
    });
    const ok = response.status === 200 || response.status === 202;
    console.log(`IndexNow HTTP ${response.status} for ${urlList.length} URLs: ${responseNotes[response.status] ?? "unexpected response"}`);
    results.push({ status: response.status, ok, count: urlList.length });
  }
  return results;
}

function option(args, name) {
  const position = args.indexOf(name);
  return position >= 0 ? args[position + 1] : undefined;
}

async function main(args, environment = process.env) {
  const submit = args.includes("--submit");
  const all = args.includes("--all");
  const sitemap = option(args, "--sitemap");
  const previousSource = all ? null : option(args, "--previous") ?? `${SITE_ORIGIN}/sitemap.xml`;
  const connectionString = environment.DATABASE_POOLER_URL || environment.DATABASE_URL;

  if (submit) {
    const siteUrl = (environment.STACK127_SITE_URL || SITE_ORIGIN).replace(/\/$/, "");
    if (environment.GITHUB_ACTIONS !== "true" || environment.GITHUB_REF !== "refs/heads/main" || siteUrl !== SITE_ORIGIN) {
      throw new Error("IndexNow submits only from a production workflow on main for https://stack127.com.");
    }
    if (!sitemap) throw new Error("--submit needs --sitemap with the deployed export's sitemap.");
  }

  let registryPages = null;
  if (connectionString) {
    try { registryPages = await readRegistry(connectionString); }
    catch (error) {
      if (!sitemap) throw error;
      console.log(`Registry check skipped: ${error.message}. The export sitemap already holds only indexable pages.`);
    }
  }
  if (!sitemap && !registryPages) throw new Error("Give --sitemap <file|url> or a DATABASE_URL to read the registry.");

  const candidates = sitemap
    ? [...(await readSitemap(sitemap)).entries()].map(([url, lastmod]) => ({ url, lastmod }))
    : registryPages;
  const registry = registryPages
    ? new Set(registryPages.filter(page => page.is_published && page.is_indexable).map(page => page.url))
    : null;

  let previous = null;
  if (previousSource) {
    try { previous = await readSitemap(previousSource); }
    catch (error) {
      // Without the old sitemap, every URL would look new. Send nothing.
      console.log(`IndexNow skipped: could not read the previous sitemap (${error.message}).`);
      return 0;
    }
  }

  const urls = selectIndexNowUrls({ candidates, previous, registry });
  const source = sitemap ? path.basename(sitemap) : "registry";
  console.log(`IndexNow: ${urls.length} changed URL(s) from ${candidates.length} ${source} entries${previous ? ` compared with ${previousSource}` : " (all)"}.`);
  for (const url of urls.slice(0, 50)) console.log(`  ${url}`);
  if (urls.length > 50) console.log(`  … and ${urls.length - 50} more`);

  if (!submit) {
    console.log("Dry run: nothing sent.");
    return 0;
  }
  if (!urls.length) return 0;

  const key = await keyFileIsLive();
  if (!key.ok) {
    console.log(`::warning::IndexNow skipped: ${SITE_ORIGIN}/${INDEXNOW_KEY}.txt returned HTTP ${key.status} or the wrong content.`);
    return 1;
  }
  const results = await submitIndexNow(urls);
  const failed = results.filter(result => !result.ok);
  if (failed.length) {
    console.log(`::warning::IndexNow rejected ${failed.length} request(s): HTTP ${failed.map(result => result.status).join(", ")}.`);
    return 1;
  }
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) {
  // The workflow step also uses continue-on-error; a failure here never fails a deploy.
  process.exitCode = await main(process.argv.slice(2)).catch(error => {
    console.log(`::warning::IndexNow failed: ${error.message}`);
    return 1;
  });
}
