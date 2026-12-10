// A small per-process cache for database loaders, shared by every page built in one process.

import { withoutQueryBounds } from "./db.ts";

// Data changes a few times a day, and pages are built once. Aggregates are kept per process for
// ten minutes so the dozens of pages in one build share them instead of re-running each query.
const memoMs = 10 * 60_000;

// The default number of entries per loader; the least recently used is dropped past this.
const memoLimit = 500;

const shared = globalThis as typeof globalThis & { stack127MemoEpoch?: number };
const currentEpoch = () => shared.stack127MemoEpoch ?? 0;

/** Invalidate every per-process memo store (called on cache revalidation) without retaining maps. */
export function clearAllMemos() {
  shared.stack127MemoEpoch = currentEpoch() + 1;
}

/** Keep a loader's result per argument list for ten minutes. Only for loaders whose arguments
 * come from a fixed set (network slugs, niches); request input must never be a key. Expired
 * entries are dropped on the next call, and at most `limit` are kept, so memory stays bounded.
 * Loaders run outside request query bounds, because their result is shared. */
export function memo<Args extends unknown[], Result>(
  loader: (...args: Args) => Promise<Result>,
  { limit = memoLimit }: { limit?: number } = {},
) {
  const entries = new Map<string, { at: number; value: Promise<Result> }>();
  let seenEpoch = currentEpoch();
  return (...args: Args): Promise<Result> => {
    const epoch = currentEpoch();
    if (epoch !== seenEpoch) {
      entries.clear();
      seenEpoch = epoch;
    }
    const now = Date.now();
    for (const [key, entry] of entries) {
      if (now - entry.at >= memoMs) entries.delete(key);
    }
    const key = JSON.stringify(args);
    const hit = entries.get(key);
    if (hit) {
      // Move it to the end, so the least recently used entry is the first to go.
      entries.delete(key);
      entries.set(key, hit);
      return hit.value;
    }
    const value = withoutQueryBounds(() => loader(...args));
    entries.set(key, { at: now, value });
    // Maps keep insertion order, so the first key is the least recently used.
    if (entries.size > limit) {
      const oldest = entries.keys().next().value;
      if (oldest !== undefined) entries.delete(oldest);
    }
    // A failed read is not kept, so the next call tries again.
    value.catch(() => {
      if (entries.get(key)?.value === value) entries.delete(key);
    });
    return value;
  };
}
