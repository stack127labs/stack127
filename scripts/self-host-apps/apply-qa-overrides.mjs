#!/usr/bin/env node

import { readFile } from "node:fs/promises";
import { isDeepStrictEqual } from 'node:util';
import { parseArgs, numberArg } from "./lib/args.mjs";
import { withClient } from "./lib/db.mjs";
import { databaseOptions } from "./lib/environment.mjs";
import { appColumns, appColumnTypes, resolveAppColumns, validateRecord } from "./lib/schema.mjs";
import { guardPartialCorrection, guardInstallCorrection, mergeReviewedInstallOptions } from "./lib/reviewed-corrections.mjs";
import { installMethods, installOptionsToRow } from "./lib/streamlined-storage.mjs";
import { changedColumns } from '../stack127/database/sync-records.mjs';

const editableColumns = appColumns.filter((column) => column !== "slug" && column !== "data_source_urls");

function recordsFromInput(input) {
  if (Array.isArray(input)) return input;
  if (Array.isArray(input.apps)) return input.apps;
  if (input.overrides && typeof input.overrides === "object") {
    return Object.entries(input.overrides).map(([slug, record]) => ({ slug, ...record }));
  }
  return [input];
}

function sqlValue(column, parameter) {
  const type = appColumnTypes[column];
  if (type === "text[]" || type === "jsonb" || type.startsWith("public.")) {
    return `${parameter}::${type}`;
  }
  return parameter;
}

async function replaceCategoryLinks(client, appId, categories) {
  await client.query("delete from public.self_host_app_category_links link where app_id=$1 and not exists(select 1 from public.self_host_app_categories category where category.id=link.category_id and category.slug=any($2::text[]))", [appId,categories ?? []]);
  if (!Array.isArray(categories) || categories.length === 0) return;

  const categoryResult = await client.query(
    "select id, slug from public.self_host_app_categories where slug = any($1::text[])",
    [categories],
  );
  const idsBySlug = new Map(categoryResult.rows.map((row) => [row.slug, row.id]));
  const missing = categories.filter((slug) => !idsBySlug.has(slug));
  if (missing.length > 0) throw new Error(`Missing categories: ${missing.join(", ")}`);

  for (const slug of categories) {
    await client.query(
      `
        insert into public.self_host_app_category_links (app_id, category_id)
        values ($1, $2)
        on conflict (app_id, category_id) do nothing
      `,
      [appId, idsBySlug.get(slug)],
    );
  }
}

async function recordDataSources(client, appId, record, currentRow, factsChanged) {
  const urls = [
    record.source_url,
    ...(record.data_source_urls ?? []),
    currentRow.source_code_url,
    currentRow.website_url,
  ].filter((value) => typeof value === "string" && /^https?:\/\//i.test(value));
  if (urls.length === 0) return;
  await client.query(
    `
      update public.self_host_apps
      set data_source_urls = coalesce((
        select array_agg(distinct url order by url)
        from unnest(coalesce(data_source_urls, '{}') || $2::text[]) as values(url)
      ), '{}'),
      data_checked_at = case when $4 then data_checked_at else now() end,
      data_confidence = case when $4 then data_confidence else coalesce(nullif($3, ''), data_confidence) end,
      updated_at = now()
      where id = $1
        and ($5 or data_source_urls is distinct from (
          select array_agg(distinct url order by url)
          from unnest(coalesce(data_source_urls, '{}') || $2::text[]) as values(url)
        ) or (not $4 and data_confidence is distinct from coalesce(nullif($3, ''), data_confidence)))
    `,
    [appId, urls, record.confidence ?? "high", record.review_scope === "partial", factsChanged],
  );
}

async function applyRecord(client, record, dryRun) {
  if (!record.slug) throw new Error("record.slug is required");

  const availableColumns = new Set(await resolveAppColumns(client));
  let columns = editableColumns.filter((column) => Object.hasOwn(record, column) && availableColumns.has(column));
  if (columns.length === 0 && !(record.sources?.length || record.data_source_urls?.length)) {
    console.log(`Skipped ${record.slug}: no fields to update`);
    return;
  }

  const current = await client.query("select * from public.self_host_apps where slug = $1 for update", [
    record.slug,
  ]);
  if (current.rowCount === 0) throw new Error(`Missing app row: ${record.slug}`);
  const currentRow = current.rows[0];
  const appId = currentRow.id;
  if (Object.hasOwn(record, "categories") || currentRow.published || Boolean(record.published)) {
    currentRow.categories = (await client.query("select category.slug from public.self_host_app_category_links link join public.self_host_app_categories category on category.id = link.category_id where link.app_id = $1 order by category.slug", [appId])).rows.map(row => row.slug);
  }
  const mergedRecord = {
    ...currentRow,
    ...record,
    categories: Object.hasOwn(record, "categories") ? record.categories : currentRow.categories,
  };
  const validation = validateRecord(mergedRecord);
  if (validation.record.published && validation.errors.length > 0) {
    throw new Error(`${record.slug}: correction cannot leave this app published: ${validation.errors.join("; ")}`);
  }
  guardPartialCorrection(record, currentRow);
  columns = columns.filter(column=>!isDeepStrictEqual(currentRow[column],record[column]));

  if (columns.length > 0) {
    const values = [record.slug, ...columns.map((column) => appColumnTypes[column] === "jsonb" ? JSON.stringify(record[column]) : record[column])];
    const assignments = columns
      .map((column, index) => `${column} = ${sqlValue(column, `$${index + 2}`)}`)
      .join(",\n          ");

    await client.query(
      `
        update public.self_host_apps
        set
          ${assignments},
          updated_at = now()
        where slug = $1
      `,
      values,
    );
  }

  if (Object.hasOwn(record, "categories")) {
    await replaceCategoryLinks(client, appId, record.categories);
  }

  if (record.install_options) {
    const currentInstall = (await client.query("select * from public.self_host_app_install_options where app_id = $1 for update", [appId])).rows[0];
    guardInstallCorrection(record, currentInstall?.options ?? []);
    const options = mergeReviewedInstallOptions(currentInstall?.options ?? [], record.install_options, record.reviewed_install_methods);
    const row = installOptionsToRow(options, { catalogSources: currentInstall?.catalog_sources ?? [], checkedAt: currentInstall?.checked_at ?? null });
    if (row.options.length !== options.length) throw new Error(`${record.slug}: invalid install option`);
    const columns = ["options", "catalog_sources", "source_urls", "checked_at", "docker_images", ...installMethods.map(method => `${method}_urls`)];
    const fields = ["app_id", ...columns];
    const values = [appId, ...columns.map(column => ["options", "catalog_sources"].includes(column) ? JSON.stringify(row[column]) : row[column])];
    await client.query(`insert into public.self_host_app_install_options (${fields.join(", ")}) values (${fields.map((_, i) => `$${i + 1}`).join(", ")}) on conflict (app_id) do update set ${columns.map(column => `${column} = excluded.${column}`).join(", ")}, updated_at = now() where ${changedColumns('self_host_app_install_options', columns)}`, values);
  }

  await recordDataSources(client, appId, record, currentRow, columns.length > 0);
  console.log(`${dryRun ? "Checked" : "Applied"} QA override: ${record.slug}`);
}

async function main() {
  const args = parseArgs();
  const databaseUrl = databaseOptions(args);
  if (!args.file) {
    console.error("Usage: node scripts/self-host-apps/apply-qa-overrides.mjs --environment development|production [--confirm stack127-production] --file overrides.json [--dry-run]");
    process.exit(1);
  }

  const input = JSON.parse(await readFile(args.file, "utf8"));
  const records = recordsFromInput(input).slice(0, numberArg(args, "limit", Number.MAX_SAFE_INTEGER));
  const dryRun = Boolean(args["dry-run"]);

  await withClient(async (client) => {
    await client.query("begin");
    try {
      for (const record of records) {
        await applyRecord(client, record, dryRun);
      }

      if (dryRun) {
        await client.query("rollback");
        console.log(`Dry run OK. Checked ${records.length} QA override(s).`);
      } else {
        await client.query("commit");
        console.log(`Committed ${records.length} QA override(s).`);
      }
    } catch (error) {
      await client.query("rollback");
      throw error;
    }
  }, databaseUrl);
}

main().catch((error) => {
  console.error(error.stack ?? error.message);
  process.exit(1);
});
