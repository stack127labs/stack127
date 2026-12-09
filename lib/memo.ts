// A small per-process cache for database loaders, shared by every page built in one process.

// Data changes a few times a day, and pages are built once. Aggregates are kept per process for
// ten minutes so the dozens of pages in one build share them instead of re-running each query.
const memoMs = 10 * 60_000;

// Enough for every network, niche and their combinations; an old entry is dropped past this.
const memoLimit = 500;

/** Keep a loader's result per argument list for ten minutes. Only for loaders whose arguments
 * come from a fixed set (network slugs, niches); request input must never be a key. Expired
 * entries are dropped on the next call, and at most `memoLimit` are kept, so memory stays bounded. */
export function memo<Args extends unknown[], Result>(loader: (...args: Args) => Promise<Result>) {
  const entries = new Map<string, { at: number; value: Promise<Result> }>();
  return (...args: Args): Promise<Result> => {
    const now = Date.now();
    for (const [key, entry] of entries) {
      if (now - entry.at >= memoMs) entries.delete(key);
    }
    const key = JSON.stringify(args);
    const hit = entries.get(key);
    if (hit) return hit.value;
    const value = loader(...args);
    entries.set(key, { at: now, value });
    // Maps keep insertion order, so the first key is the oldest.
    if (entries.size > memoLimit) {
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
