#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import pg from "pg";
import { loadDatabaseEnv } from "../../lib/db.ts";
import { normalizeSafeHttpUrl } from "../../lib/launch-directories/format.ts";
import {
  ALL_LAUNCH_GROUPS,
  filterDirectoriesForGroup,
  formatLaunchGroupCopy,
} from "../../lib/launch-directories/groups.ts";
import { resolveDatabaseUrl } from "../stack127/tool-pages/lib.mjs";

const VALID_COST_KINDS = new Set(["free", "free_and_paid", "paid", "unknown"]);
const VALID_LINK_TYPES = new Set([
  "dofollow",
  "nofollow",
  "ugc",
  "sponsored",
  "multiple",
  "varies",
  "estimated_nofollow",
  "none",
  "unknown",
]);

function toNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

/** Map raw launch_directories rows to the minimal record fields used by category predicates. */
export function mapLaunchGroupPredicateRows(rows) {
  const directories = [];
  for (const row of rows) {
    if (!normalizeSafeHttpUrl(row.website_url)) continue;
    directories.push({
      categories: Array.isArray(row.categories) ? row.categories.filter(Boolean) : [],
      costKind: VALID_COST_KINDS.has(row.cost_kind) ? row.cost_kind : "unknown",
      linkTypeKind: VALID_LINK_TYPES.has(row.link_type_kind) ? row.link_type_kind : "unknown",
      domainRating: toNumber(row.domain_rating),
      reviewWaitMaxDays: toNumber(row.review_wait_max_days),
    });
  }
  return directories;
}

/** Build the directory publisher manifest using the exact code-owned copy rendered on each page. */
export function buildLaunchGroupManifest(directories, year = new Date().getUTCFullYear()) {
  const pages = ALL_LAUNCH_GROUPS.map((group) => {
    const count = filterDirectoriesForGroup(directories, group).length;
    const copy = formatLaunchGroupCopy(group, count, year);
    return {
      slug: group.href.slice(1),
      family: "directory",
      registry: {
        label: group.label,
        meta_title: copy.title,
        meta_description: copy.description,
        is_published: true,
        is_indexable: true,
        page_type: copy.type,
      },
      content: { title: copy.h1, card_name: "", card_description: "" },
      requirements: {
        route: "app/(directories)/launch-directories/(browse)/categories/[slug]/page.tsx",
        assets: ["lib/launch-directories/groups.ts"],
        checks: [],
        records: {
          kind: "database",
          checks: [
            {
              name: "Published launch listings loaded",
              sql_file: "scripts/launch-directories/published-records-ready.sql",
              params: [],
            },
          ],
        },
        smoke: [{ path: group.href, text: group.markPhrase }],
      },
    };
  });

  return { schema_version: 1, kind: "directories", pages };
}

async function main() {
  const { values } = parseArgs({
    options: {
      out: { type: "string" },
      environment: { type: "string", default: "development" },
    },
  });
  if (!values.out || !["development", "production"].includes(values.environment)) {
    throw new Error("Use --out <new manifest file> [--environment development|production]");
  }

  let connectionString;
  try {
    connectionString = resolveDatabaseUrl({ environment: values.environment });
  } catch (error) {
    if (values.environment !== "development") throw error;
    loadDatabaseEnv();
    connectionString = process.env.DATABASE_POOLER_URL || process.env.DATABASE_URL;
    if (!connectionString) throw error;
  }

  const client = new pg.Client({
    connectionString,
    options: "-c default_transaction_read_only=on",
    connectionTimeoutMillis: 15000,
  });
  await client.connect();
  let directories;
  try {
    const { rows } = await client.query(`
      select website_url, categories, cost_kind, link_type_kind, domain_rating, review_wait_max_days
      from public.launch_directories
      where is_published = true
    `);
    directories = mapLaunchGroupPredicateRows(rows);
  } finally {
    await client.end();
  }

  const manifest = buildLaunchGroupManifest(directories);
  const out = path.resolve(values.out);
  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, `${JSON.stringify(manifest, null, 2)}\n`, {
    mode: 0o600,
    flag: "wx",
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
