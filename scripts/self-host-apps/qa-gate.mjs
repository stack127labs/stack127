#!/usr/bin/env node

import { reportOutput } from "./lib/report-output.mjs";
import { parseArgs, numberArg } from "./lib/args.mjs";
import { withClient } from "./lib/db.mjs";
import { rowBlockers } from "./lib/qa-rules.mjs";
import { jobSummary } from "./lib/job-summary.mjs";

function groupCounts(rows) {
  const counts = {};
  for (const row of rows) {
    for (const issue of row.blockers) counts[issue] = (counts[issue] ?? 0) + 1;
  }
  return Object.fromEntries(Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])));
}

async function main() {
  const args = parseArgs();
  const limit = numberArg(args, "limit", 100);

  const rows = await withClient(async (client) => {
    const result = await client.query(
      `
        select
          slug,
          name,
          summary,
          icon_url,
          source_code_url,
          website_url,
          docs_url,
          install_docs_url,
          docker_url,
          docker_image,
          compose_url,
          license,
          source_model,
          publisher_name,
          published,
          self_hosting_status,
          requires_database,
          database_types,
          docker_support,
          resource.ram_estimate_min_mb,
          resource.ram_estimate_max_mb,
          resource.ram_estimate_kind,
          resource.ram_estimate_confidence,
          resource.ram_estimate_basis,
          resource.ram_source_urls,
          resource.storage_estimate_min_gb,
          resource.storage_estimate_max_gb,
          resource.storage_estimate_kind,
          resource.storage_estimate_confidence,
          resource.storage_estimate_basis,
          resource.storage_source_urls
        from public.self_host_apps
        left join public.self_host_app_resource_estimates resource on resource.app_id = self_host_apps.id
        where published = true
          and self_hosting_status = 'self_hostable'
        order by slug
      `,
    );
    const excludedResult = await client.query(
      `
        select count(*)::integer as count
        from public.self_host_apps
        where published = true
          and self_hosting_status <> 'self_hostable'
      `,
    );
    const publishedRows = result.rows;
    const blockedRows = publishedRows
      .map((row) => ({ ...row, blockers: rowBlockers(row) }))
      .filter((row) => row.blockers.length > 0)
      .sort((a, b) => b.blockers.length - a.blockers.length || a.slug.localeCompare(b.slug));

    return {
      rows: publishedRows,
      blockedRows,
      published_not_self_hostable: excludedResult.rows[0]?.count ?? 0,
    };
  }, args["database-url"]);

  const blocked = rows.blockedRows;

  const report = {
    generated_at: new Date().toISOString(),
    published: rows.rows.length,
    blocked_count: blocked.length,
    excluded_published_count: rows.published_not_self_hostable,
    blocker_counts: groupCounts(blocked),
    blocked_rows: blocked.slice(0, limit).map((row) => ({
      slug: row.slug,
      name: row.name,
      blockers: row.blockers,
      summary: row.summary,
      source_code_url: row.source_code_url,
      website_url: row.website_url,
      docker_url: row.docker_url,
    })),
  };

  reportOutput(report, args.out, {
    published: report.published, blocked_count: report.blocked_count,
    excluded_published_count: report.excluded_published_count,
    blocker_counts: report.blocker_counts,
    failures: report.blocked_rows.map(({ slug, blockers }) => ({ slug, blockers })),
  });
  jobSummary("Publication QA", { Published: report.published, Blocked: report.blocked_count, "Excluded published": report.excluded_published_count });
}

main().catch((error) => {
  console.error(error.stack ?? error.message);
  process.exit(1);
});
