// The stack127 Postgres database, read-only. This app shares stack127's login, so every
// connection is opened with read-only transactions: a bug here cannot write.
import dns from "node:dns";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";
import { Pool, type QueryResult, type QueryResultRow } from "pg";

dns.setDefaultResultOrder("ipv4first");

const urlKeys = ["DATABASE_POOLER_URL", "DATABASE_URL"] as const;

/**
 * Next.js does not read `.env.database`, so load it here when it exists (local dev and builds).
 * Deploys set the variables on the host and have no file. Only the two URL keys are taken,
 * and a variable that is already set always wins.
 */
function loadDatabaseEnv() {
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

// One pool per process, kept across dev reloads.
const globalForPg = globalThis as typeof globalThis & { stack127UiPool?: Pool };

export function getPool() {
  if (!globalForPg.stack127UiPool) {
    const pool = new Pool({
      connectionString: databaseUrl(),
      // Every transaction on these connections is read-only.
      options: "-c default_transaction_read_only=on",
      connectionTimeoutMillis: 15_000,
      idleTimeoutMillis: 10_000,
      max: 4,
      query_timeout: 60_000,
    });
    // pg drops a broken idle client itself; handling the event keeps it from crashing the
    // process. Errors on running queries still reject. Only the error code is logged.
    pool.on("error", (error) => {
      const code = (error as { code?: unknown }).code;
      console.error(
        JSON.stringify({
          event: "database_idle_connection_error",
          code: typeof code === "string" && /^[A-Z0-9_]{5,24}$/.test(code) ? code : "UNKNOWN",
        }),
      );
    });
    globalForPg.stack127UiPool = pool;
  }
  return globalForPg.stack127UiPool;
}

// At most three queries at once per process, so a page's parallel report queries wait here
// rather than in the pool, where waiting counts against the connection timeout.
const queryLimit = 3;
let running = 0;
const waiting: (() => void)[] = [];

export async function query<Row extends QueryResultRow>(
  sql: string,
  values?: unknown[],
): Promise<QueryResult<Row>> {
  await new Promise<void>((resolve) => {
    if (running < queryLimit) {
      running++;
      resolve();
    } else waiting.push(resolve);
  });
  try {
    return await getPool().query<Row>(sql, values);
  } finally {
    const next = waiting.shift();
    if (next) next();
    else running--;
  }
}

/** Close the pool, for scripts that must exit. */
export async function closePool() {
  await globalForPg.stack127UiPool?.end();
  globalForPg.stack127UiPool = undefined;
}
