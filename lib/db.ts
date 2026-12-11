// The stack127 Postgres database, read-only. This app shares stack127's login, so every
// connection is opened with read-only transactions: a bug here cannot write.
import { AsyncLocalStorage } from "node:async_hooks";
import dns from "node:dns";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";
import { Pool, type QueryResult, type QueryResultRow } from "pg";
import { observePoolErrors } from "./database-errors.ts";

dns.setDefaultResultOrder("ipv4first");

const urlKeys = ["DATABASE_POOLER_URL", "DATABASE_URL"] as const;

/**
 * Next.js does not read `.env.database`, so load it here when it exists (local dev and builds).
 * Deploys set the variables on the host and have no file. Only the two URL keys are taken,
 * and a variable that is already set always wins.
 */
export function loadDatabaseEnv() {
  if (urlKeys.some((key) => process.env[key])) return;
  const file = path.join(process.cwd(), ".env.database");
  if (!existsSync(file)) return;
  const values = parseEnv(readFileSync(file, "utf8"));
  for (const key of urlKeys) {
    const value = values[key];
    if (value && !process.env[key]) process.env[key] = value;
  }
}

function databaseUrl() {
  loadDatabaseEnv();
  const url = process.env.DATABASE_POOLER_URL || process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_POOLER_URL or DATABASE_URL is required: add .env.database locally, or set it on the host.",
    );
  }
  // pg lets an `options` parameter in the URL replace the pool's `options`, which would drop
  // the read-only setting below. Remove it, so read-only always applies.
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(
      "The database URL could not be read. Check DATABASE_POOLER_URL / DATABASE_URL.",
    );
  }
  parsed.searchParams.delete("options");
  return parsed.toString();
}

const isBuildPhase = () => process.env.NEXT_PHASE === "phase-production-build";

// One pool per process, kept across dev reloads.
const globalForPg = globalThis as typeof globalThis & { stack127UiPool?: Pool };

export function getPool() {
  if (!globalForPg.stack127UiPool) {
    const build = isBuildPhase();
    const pool = new Pool({
      connectionString: databaseUrl(),
      // Every transaction on these connections is read-only.
      options: "-c default_transaction_read_only=on",
      connectionTimeoutMillis: 15_000,
      idleTimeoutMillis: build ? 2_000 : 10_000,
      // Next.js runs many static-build workers in parallel, each with its own pool; keep each
      // worker to two connections so large static builds stay below Postgres role limits without
      // serializing per-page queries into 60s timeouts.
      max: build ? 2 : 4,
      query_timeout: 60_000,
    });
    // pg drops a broken idle client itself; handling the event keeps it from crashing the
    // process. Errors on running queries still reject. Only the error code is logged.
    observePoolErrors(pool);
    globalForPg.stack127UiPool = pool;
  }
  return globalForPg.stack127UiPool;
}

// At most three queries at once per runtime process (two per worker during `next build`), so a
// page's parallel report queries wait here rather than in the pool, where waiting counts against
// the connection timeout.
const queryLimit = 3;
let running = 0;
type Waiter = { start: () => void; bounded: boolean };
const waiting: Waiter[] = [];

/** Request work (the API routes) may queue at most this many queries behind the running three… */
const boundedQueueLimit = 12;
/** …and wait at most this long for a turn. The static build never sets these bounds. */
const boundedWaitMs = 5_000;

/** Thrown when bounded request work finds the queue full or waits too long. Routes answer 503. */
export class DatabaseBusyError extends Error {
  readonly code: "QUEUE_FULL" | "QUEUE_TIMEOUT";
  constructor(code: "QUEUE_FULL" | "QUEUE_TIMEOUT") {
    super("The database is busy.");
    this.code = code;
  }
}

const bounds = new AsyncLocalStorage<true>();

/** Run request work whose queries fail fast with DatabaseBusyError instead of queueing without
 * limit. Pages built ahead of time don't use this, so their many parallel queries still wait. */
export function withQueryBounds<T>(work: () => Promise<T>): Promise<T> {
  return bounds.run(true, work);
}

/** Run work outside any request's bounds. Shared cached loaders use this, so one busy request
 * can't fail work that other requests are waiting on too. */
export function withoutQueryBounds<T>(work: () => Promise<T>): Promise<T> {
  return bounds.exit(work);
}

function takeTurn(bounded: boolean) {
  const limit = isBuildPhase() ? 2 : queryLimit;
  return new Promise<void>((resolve, reject) => {
    if (running < limit) {
      running++;
      return resolve();
    }
    if (!bounded) return void waiting.push({ start: resolve, bounded });
    if (waiting.filter((waiter) => waiter.bounded).length >= boundedQueueLimit)
      return reject(new DatabaseBusyError("QUEUE_FULL"));
    const waiter: Waiter = {
      start: () => {
        clearTimeout(timer);
        resolve();
      },
      bounded,
    };
    const timer = setTimeout(() => {
      const index = waiting.indexOf(waiter);
      if (index >= 0) waiting.splice(index, 1);
      reject(new DatabaseBusyError("QUEUE_TIMEOUT"));
    }, boundedWaitMs);
    waiting.push(waiter);
  });
}

export async function query<Row extends QueryResultRow>(
  sql: string,
  values?: unknown[],
): Promise<QueryResult<Row>> {
  await takeTurn(bounds.getStore() === true);
  try {
    return await getPool().query<Row>(sql, values);
  } finally {
    const next = waiting.shift();
    if (next) next.start();
    else running--;
  }
}

/** Close the pool, for scripts that must exit. */
export async function closePool() {
  await globalForPg.stack127UiPool?.end();
  globalForPg.stack127UiPool = undefined;
}
