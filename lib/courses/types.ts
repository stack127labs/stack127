export type CourseLesson = {
  /** Empty string for the course landing page, sub-path segment for lessons, or null if draft. */
  slug: string | null;
  /** Full stack127_pages registry slug (e.g. "self-hosting-for-beginners/install-docker"). */
  registrySlug: string | null;
  order: number;
  /** Heading HTML with optional <mark>…</mark> highlight spans. */
  title: string;
  sidebarLabel: string;
  metaTitle: string;
  metaDescription: string;
  published: boolean;
  updatedAt: string | null;
};

export type CourseDefinition = {
  registrySlug: string;
  basePath: `/${string}`;
  title: string;
  introMarkdown: string;
  contentMarkdown: string | null;
  cardName: string;
  cardDescription: string;
  author: {
    name: string;
    avatarUrl: string;
  };
  navigationLabel: string;
  lessons: CourseLesson[];
};

export type CoursePhaseDefinition = {
  id: string;
  title: string;
  /** Lesson slugs ("" for the landing lesson) belonging to this phase. */
  slugs: readonly string[];
};

export type CoursePhaseGroup = {
  id: string;
  title: string;
  lessons: CourseLesson[];
};

/** Resolve [year] and [month] text tokens in UTC, matching lib/current-text.mjs. */
export function resolveCurrentText(text: string, now = new Date()): string {
  return text.replace(/\[(year|month)\]/g, (_, token) =>
    token === "year"
      ? String(now.getUTCFullYear()).padStart(4, "0")
      : new Intl.DateTimeFormat("en-US", { month: "long", timeZone: "UTC" }).format(now),
  );
}

/** Normalize legacy DB author spelling ("Raviteja KNTS") to canonical "Ravi Teja KNTS". */
export function normalizeCourseAuthorName(name: string): string {
  const trimmed = name.trim();
  if (/^raviteja\s+knts$/i.test(trimmed)) return "Ravi Teja KNTS";
  return trimmed;
}

/** Strip <mark> tags for plain-text titles, breadcrumbs, and structured data. */
export function stripTitleMarks(title: string): string {
  return title.replace(/<\/?mark>/g, "");
}

/** Public path for a course lesson. */
export function courseLessonHref(
  course: Pick<CourseDefinition, "basePath">,
  lesson: Pick<CourseLesson, "slug">,
): string {
  return lesson.slug ? `${course.basePath}/${lesson.slug}` : course.basePath;
}

/** Previous and next published lessons around `slug`, plus 1-based position in the published list. */
export function courseLessonNeighbors(course: Pick<CourseDefinition, "lessons">, slug: string) {
  const published = course.lessons.filter((lesson) => lesson.published);
  const currentIndex = published.findIndex((lesson) => lesson.slug === slug);

  return {
    previous: currentIndex > 0 ? published[currentIndex - 1] : null,
    next:
      currentIndex >= 0 && currentIndex < published.length - 1 ? published[currentIndex + 1] : null,
    position: currentIndex >= 0 ? currentIndex + 1 : 1,
    total: published.length,
  };
}

/** Infer a concise title for unlabeled course code snippets. */
export function inferCourseCodeTitle(code: string): string {
  const trimmed = code.trim();
  if (/^services:\s*$/m.test(trimmed)) return "docker-compose.yml";
  if (/^ *[a-z_]+:[ \t]*\n +(?:- |[a-z_]+:)/m.test(trimmed)) return "docker-compose.yml";
  if (/^UUID=/.test(trimmed)) return "/etc/fstab";
  if (/^\d+\s+\d+\s+\*\s+\*\s+\*/.test(trimmed)) return "crontab";
  if (/^https?:\/\/\S+$/.test(trimmed)) return "Browser URL";
  return "Command";
}

/**
 * Group lessons into course phases in display order. Any lesson not listed in
 * `phases` is appended under "More lessons" so newly added DB lessons stay visible.
 */
export function groupCourseLessons(
  lessons: readonly CourseLesson[],
  phases: readonly CoursePhaseDefinition[],
): CoursePhaseGroup[] {
  const slugToPhase = new Map<string, string>();
  for (const phase of phases) {
    for (const slug of phase.slugs) slugToPhase.set(slug, phase.id);
  }

  const buckets = new Map<string, CourseLesson[]>();
  for (const phase of phases) buckets.set(phase.id, []);
  const overflow: CourseLesson[] = [];

  for (const lesson of lessons) {
    const phaseId = lesson.slug !== null ? slugToPhase.get(lesson.slug) : undefined;
    const bucket = phaseId ? buckets.get(phaseId) : undefined;
    if (bucket) bucket.push(lesson);
    else overflow.push(lesson);
  }

  const groups: CoursePhaseGroup[] = phases
    .map((phase) => ({ id: phase.id, title: phase.title, lessons: buckets.get(phase.id) ?? [] }))
    .filter((group) => group.lessons.length > 0);

  if (overflow.length > 0) {
    groups.push({ id: "more", title: "More lessons", lessons: overflow });
  }
  return groups;
}
