#!/usr/bin/env node
// Read-only tier report. Before the migration has run on a store, it previews
// the tiers the migration would assign; afterwards it shows the stored tiers.
// It never writes, so it is safe on the live OVH store or a backup copy.
import { DatabaseSync } from "node:sqlite";
import { parseArgs } from "node:util";
import { defaultLocalDatabasePath } from "./local-db.mjs";
import { CHECK_TIERS, FOLLOWUP_FAILURE_LIMIT, cappedNextCheckSql, dueSinceSql, migrationParameters, migrationTierSql, tierCounts } from "./check-tiers.mjs";

const { values } = parseArgs({ options: { "local-database": { type: "string", default: defaultLocalDatabasePath } } });
const database = new DatabaseSync(values["local-database"], { readOnly: true });
try {
  const migrated = database.prepare("select value from schema_meta where key = 'check_tiers_version'").get()?.value === "1";
  const now = new Date(), at = now.toISOString(), week = new Date(now.getTime() - 7 * 86_400_000).toISOString();
  const empty = () => ({ total: 0, due: 0, overdueWeek: 0, oldestDueHours: null });
  const tiers = migrated ? tierCounts(database, now) : Object.fromEntries(CHECK_TIERS.map(tier => [tier, empty()]));
  if (!migrated) {
    // Due counts use the dates the migration's caps will leave.
    tiers.followup.pastFailureLimit = 0;
    for (const row of database.prepare(`select tier, count(*) total,
        coalesce(sum(next <= :at), 0) due, coalesce(sum(next < :week), 0) overdue_week,
        min(case when next <= :at then next end) oldest_due, coalesce(sum(failures > :limit), 0) past_limit
      from (select ${migrationTierSql} tier,
        ${dueSinceSql(`(${cappedNextCheckSql})`)} next,
        p.consecutive_failures failures from publishers p)
      group by 1`).all({ ...migrationParameters(now), at, week, limit: FOLLOWUP_FAILURE_LIMIT })) {
      tiers[row.tier] = { total: Number(row.total), due: Number(row.due), overdueWeek: Number(row.overdue_week),
        oldestDueHours: row.oldest_due ? Math.floor((now.getTime() - Date.parse(row.oldest_due)) / 3_600_000) : null,
        ...(row.tier === "followup" ? { pastFailureLimit: Number(row.past_limit) } : {}) };
    }
  }
  console.log(JSON.stringify({ database: values["local-database"], generatedAt: at,
    mode: migrated ? "stored" : "migration_preview", tiers }, null, 2));
} finally {
  database.close();
}
