import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  RDAP_CACHE_RETRY_DELAY_MS,
  readCachedRdap,
  resetCacheStateForTests,
} from "../../lib/domain/cache.ts";

const migration = readFileSync(
  new URL("../../supabase/migrations/20260728090000_add_rdap_cache.sql", import.meta.url),
  "utf8",
);

test("RDAP cache is protected from public Data API roles", () => {
  assert.match(migration, /alter table public\.rdap_cache enable row level security\s*;/i);
  assert.match(migration, /revoke all on table public\.rdap_cache from anon, authenticated\s*;/i);
});

test("RDAP cache schema contains registry facts but no requester identity", () => {
  const tableDefinition = migration.match(
    /create table if not exists public\.rdap_cache\s*\(([\s\S]*?)\)\s*;/i,
  )?.[1];

  assert.ok(tableDefinition, "rdap_cache table definition is present");
  assert.doesNotMatch(tableDefinition, /\b(ip|requester|visitor|session|client_key|user_id)\b/i);
  assert.match(tableDefinition, /\burl text primary key\b/i);
  assert.match(tableDefinition, /\bbody jsonb\b/i);
});

test("RDAP cache retries availability probe after cooldown instead of staying disabled permanently", async (t) => {
  const prevPool = globalThis.stack127RdapCachePool;
  let now = 1_000_000;
  t.mock.method(Date, "now", () => now);
  t.after(() => {
    resetCacheStateForTests();
    if (prevPool === undefined) delete globalThis.stack127RdapCachePool;
    else globalThis.stack127RdapCachePool = prevPool;
  });

  let probeCalls = 0;
  let dbUp = false;
  globalThis.stack127RdapCachePool = {
    query: async (sql) => {
      if (String(sql).includes("select 1 from public.rdap_cache")) {
        probeCalls += 1;
        if (!dbUp) throw new Error("temporary db outage");
        return { rows: [] };
      }
      return {
        rows: [
          {
            http_status: 200,
            status: "registered",
            body: { ldhName: "example.com" },
            fetched_at: new Date(now - 5_000),
          },
        ],
      };
    },
  };
  resetCacheStateForTests();

  // First read fails probe -> returns null and enters cooldown
  assert.equal(await readCachedRdap("https://rdap.example/domain/example.com", "iana"), null);
  assert.equal(probeCalls, 1);

  // Second read during cooldown skips probe
  now += 5_000;
  assert.equal(await readCachedRdap("https://rdap.example/domain/example.com", "iana"), null);
  assert.equal(probeCalls, 1);

  // Once DB recovers and cooldown expires, probe succeeds and cached row is returned
  dbUp = true;
  now += RDAP_CACHE_RETRY_DELAY_MS;
  const hit = await readCachedRdap("https://rdap.example/domain/example.com", "iana");
  assert.equal(probeCalls, 2);
  assert.equal(hit?.status, "registered");
  assert.equal(hit?.fromCache, true);
});
