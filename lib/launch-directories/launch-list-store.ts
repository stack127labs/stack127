"use client";

import { useCallback, useSyncExternalStore } from "react";

const STORAGE_KEY = "stack127.launchList.v1";
const CHANGE_EVENT = "stack127:launch-list-change";

export type LaunchListSnapshot = {
  saved: readonly string[];
  applied: readonly string[];
};

const EMPTY_SNAPSHOT: LaunchListSnapshot = { saved: [], applied: [] };

let cachedRaw: string | null = null;
let cachedSnapshot: LaunchListSnapshot = EMPTY_SNAPSHOT;

function normalizeSlugs(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const slug = item.trim();
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    out.push(slug);
  }
  return out;
}

function readSnapshot(): LaunchListSnapshot {
  if (typeof window === "undefined") return EMPTY_SNAPSHOT;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedSnapshot;
    cachedRaw = raw;
    if (!raw) {
      cachedSnapshot = EMPTY_SNAPSHOT;
      return cachedSnapshot;
    }
    const parsed = JSON.parse(raw) as { saved?: unknown; applied?: unknown };
    const saved = normalizeSlugs(parsed?.saved);
    const savedSet = new Set(saved);
    const applied = normalizeSlugs(parsed?.applied).filter((slug) => savedSet.has(slug));
    cachedSnapshot = { saved, applied };
    return cachedSnapshot;
  } catch {
    cachedRaw = null;
    cachedSnapshot = EMPTY_SNAPSHOT;
    return cachedSnapshot;
  }
}

function writeSnapshot(next: LaunchListSnapshot) {
  if (typeof window === "undefined") return;
  try {
    const raw = JSON.stringify({ saved: next.saved, applied: next.applied });
    window.localStorage.setItem(STORAGE_KEY, raw);
    cachedRaw = raw;
    cachedSnapshot = next;
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Ignore storage quota or private-mode restrictions; keep UI responsive.
  }
}

function subscribe(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) onStoreChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
  };
}

function getServerSnapshot(): LaunchListSnapshot {
  return EMPTY_SNAPSHOT;
}

export function useLaunchList() {
  const snapshot = useSyncExternalStore(subscribe, readSnapshot, getServerSnapshot);

  const toggleSaved = useCallback((slug: string) => {
    const current = readSnapshot();
    const exists = current.saved.includes(slug);
    const saved = exists ? current.saved.filter((item) => item !== slug) : [...current.saved, slug];
    const applied = exists ? current.applied.filter((item) => item !== slug) : current.applied;
    writeSnapshot({ saved, applied });
  }, []);

  const addMany = useCallback((slugs: readonly string[]) => {
    const current = readSnapshot();
    const seen = new Set(current.saved);
    const additions = slugs.filter((slug) => slug && !seen.has(slug));
    if (additions.length === 0) return;
    writeSnapshot({ saved: [...current.saved, ...additions], applied: current.applied });
  }, []);

  const removeSaved = useCallback((slug: string) => {
    const current = readSnapshot();
    writeSnapshot({
      saved: current.saved.filter((item) => item !== slug),
      applied: current.applied.filter((item) => item !== slug),
    });
  }, []);

  const toggleApplied = useCallback((slug: string) => {
    const current = readSnapshot();
    if (!current.saved.includes(slug)) return;
    const exists = current.applied.includes(slug);
    const applied = exists
      ? current.applied.filter((item) => item !== slug)
      : [...current.applied, slug];
    writeSnapshot({ saved: current.saved, applied });
  }, []);

  const clearAll = useCallback(() => {
    writeSnapshot(EMPTY_SNAPSHOT);
  }, []);

  return {
    saved: snapshot.saved,
    applied: snapshot.applied,
    toggleSaved,
    addMany,
    removeSaved,
    toggleApplied,
    clearAll,
  };
}
