"use client";

import { useCallback, useSyncExternalStore } from "react";

const STORAGE_PREFIX = "stack127:course-progress:v1:";
const CHANGE_EVENT = "stack127:course-progress-change";
const EMPTY_SLUGS: readonly string[] = Object.freeze([]);

type CachedSnapshot = { raw: string | null; slugs: readonly string[] };
const snapshotCache = new Map<string, CachedSnapshot>();
// In-memory fallback used when localStorage is blocked or full so clicks still update the UI.
const memoryFallback = new Map<string, readonly string[]>();

function storageKey(courseSlug: string) {
  return `${STORAGE_PREFIX}${courseSlug}`;
}

export function parseStoredSlugs(raw: string | null): readonly string[] {
  if (!raw) return EMPTY_SLUGS;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY_SLUGS;
    const unique = [...new Set(parsed.filter((item): item is string => typeof item === "string"))];
    return unique.length > 0 ? unique : EMPTY_SLUGS;
  } catch {
    return EMPTY_SLUGS;
  }
}

function readSnapshot(courseSlug: string): readonly string[] {
  if (typeof window === "undefined") return EMPTY_SLUGS;
  const fallback = memoryFallback.get(courseSlug);
  if (fallback !== undefined) return fallback;

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(storageKey(courseSlug));
  } catch {
    return EMPTY_SLUGS;
  }
  const cached = snapshotCache.get(courseSlug);
  if (cached && cached.raw === raw) return cached.slugs;
  const slugs = parseStoredSlugs(raw);
  snapshotCache.set(courseSlug, { raw, slugs });
  return slugs;
}

function writeSlugs(courseSlug: string, slugs: readonly string[]) {
  if (typeof window === "undefined") return;
  const unique = [...new Set(slugs)];
  const raw = JSON.stringify(unique);
  try {
    window.localStorage.setItem(storageKey(courseSlug), raw);
    memoryFallback.delete(courseSlug);
    snapshotCache.set(courseSlug, { raw, slugs: unique });
  } catch {
    memoryFallback.set(courseSlug, unique);
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: courseSlug }));
}

function subscribe(courseSlug: string, onChange: () => void) {
  if (typeof window === "undefined") return () => {};
  const key = storageKey(courseSlug);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === key) {
      memoryFallback.delete(courseSlug);
      onChange();
    }
  };
  const onLocal = (event: Event) => {
    const detail = (event as CustomEvent<string>).detail;
    if (!detail || detail === courseSlug) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, onLocal);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, onLocal);
  };
}

/** Browser-local lesson completion state for a course, synced across tree nav and footer button. */
export function useCourseProgress(courseSlug: string) {
  const subscribeForCourse = useCallback(
    (onChange: () => void) => subscribe(courseSlug, onChange),
    [courseSlug],
  );
  const getSnapshot = useCallback(() => readSnapshot(courseSlug), [courseSlug]);
  const getServerSnapshot = useCallback(() => EMPTY_SLUGS, []);

  const doneSlugs = useSyncExternalStore(subscribeForCourse, getSnapshot, getServerSnapshot);

  const isDone = useCallback((slug: string) => doneSlugs.includes(slug), [doneSlugs]);

  const toggleDone = useCallback(
    (slug: string) => {
      const current = readSnapshot(courseSlug);
      const next = current.includes(slug)
        ? current.filter((item) => item !== slug)
        : [...current, slug];
      writeSlugs(courseSlug, next);
    },
    [courseSlug],
  );

  return {
    doneSlugs,
    isDone,
    toggleDone,
  };
}
