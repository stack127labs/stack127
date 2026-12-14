/**
 * Read through cache for RDAP responses and parsed WHOIS registration facts.
 *
 * The DNS tools cache nothing. RDAP has to, because registries throttle by source
 * IP and the whole site leaves through one address.
 *
 * Privacy: rows are keyed by the queried URL and hold the registry's answer. No
 * requester address, session, or identifier is stored, and nothing here is ever
 * joined to who asked. Requester identifiers live only in the in-memory rate
 * limiter for a few minutes.
 *
 * Degrades to no caching when DATABASE_POOLER_URL / DATABASE_URL is absent or the
 * table is missing, so local development and the public repository work without a
 * database. Uses a dedicated small writable pool so lib/db.ts stays strictly read-only.
 */

import dns from "node:dns";
import { Pool } from "pg";
import { observePoolErrors } from "../database-errors.ts";
import { loadDatabaseEnv } from "../db.ts";
import type { RdapFetch } from "./types.ts";

dns.setDefaultResultOrder("ipv4first");

const REGISTERED_TTL_SECONDS = 24 * 60 * 60;
const NOT_REGISTERED_TTL_SECONDS = 60 * 60;
export const RDAP_CACHE_RETRY_DELAY_MS = 60_000;

const globalRdapDb = globalThis as typeof globalThis & { stack127RdapCachePool?: Pool };

let cacheUsable: boolean | null = null;
let cacheRetryAfter = 0;
let probeInFlight: Promise<boolean> | null = null;

function rdapConnectionString() {
  loadDatabaseEnv();
  return process.env.DATABASE_POOLER_URL || process.env.DATABASE_URL || null;
}

function getRdapPool() {
  if (!globalRdapDb.stack127RdapCachePool) {
    const connectionString = rdapConnectionString();
    if (!connectionString) return null;
    const pool = new Pool({
      connectionString,
      max: 2,
      connectionTimeoutMillis: 15_000,
      idleTimeoutMillis: 10_000,
      query_timeout: 15_000,
    });
    observePoolErrors(pool);
    globalRdapDb.stack127RdapCachePool = pool;
  }
  return globalRdapDb.stack127RdapCachePool;
}

function ttlFor(status: RdapFetch["status"]) {
  if (status === "registered") return REGISTERED_TTL_SECONDS;
  if (status === "not_registered") return NOT_REGISTERED_TTL_SECONDS;
  return 0;
}

async function usable(): Promise<boolean> {
  if (cacheUsable === true) return true;
  if (cacheUsable === false && Date.now() < cacheRetryAfter) return false;
  const pool = getRdapPool();
  if (!pool) {
    cacheUsable = false;
    cacheRetryAfter = Number.POSITIVE_INFINITY;
    return false;
  }
  if (!probeInFlight) {
    probeInFlight = pool
      .query("select 1 from public.rdap_cache limit 1")
      .then(() => {
        cacheUsable = true;
        cacheRetryAfter = 0;
        return true;
      })
      .catch(() => {
        // Missing table or temporarily unreachable database. Work without the cache
        // for a short cooldown rather than failing the lookup or disabling it forever.
        cacheUsable = false;
        cacheRetryAfter = Date.now() + RDAP_CACHE_RETRY_DELAY_MS;
        return false;
      })
      .finally(() => {
        probeInFlight = null;
      });
  }
  return probeInFlight;
}

export async function readCachedRdap(
  url: string,
  source: RdapFetch["source"],
): Promise<RdapFetch | null> {
  if (!(await usable())) return null;
  const pool = getRdapPool();
  if (!pool) return null;
  try {
    const result = await pool.query<{
      http_status: number | null;
      status: string;
      body: unknown;
      fetched_at: Date;
    }>(
      `select http_status, status, body, fetched_at
         from public.rdap_cache
        where url = $1
          and fetched_at > now() - make_interval(secs => $2)
        limit 1`,
      [url, REGISTERED_TTL_SECONDS],
    );
    const row = result.rows[0];
    if (!row) return null;
    const age = (Date.now() - new Date(row.fetched_at).getTime()) / 1000;
    if (age > ttlFor(row.status as RdapFetch["status"])) return null;
    return {
      status: row.status as RdapFetch["status"],
      httpStatus: row.http_status,
      url,
      source,
      protocol: url.startsWith("whois://") ? "whois" : "rdap",
      body: row.body,
      error: null,
      fetchedAt: new Date(row.fetched_at).toISOString(),
      fromCache: true,
    };
  } catch {
    return null;
  }
}

export async function writeCachedRdap(url: string, value: RdapFetch) {
  if (!(await usable())) return;
  if (ttlFor(value.status) === 0) return;
  const pool = getRdapPool();
  if (!pool) return;
  try {
    await pool.query(
      `insert into public.rdap_cache (url, status, http_status, body, fetched_at)
       values ($1, $2, $3, $4, now())
       on conflict (url) do update
         set status = excluded.status,
             http_status = excluded.http_status,
             body = excluded.body,
             fetched_at = excluded.fetched_at`,
      [
        url,
        value.status,
        value.httpStatus,
        value.body === null ? null : JSON.stringify(value.body),
      ],
    );
  } catch {
    // A cache write failure must never affect the answer we already have.
  }
}

export function resetCacheStateForTests() {
  cacheUsable = null;
  cacheRetryAfter = 0;
  probeInFlight = null;
}
