"use client";

import Link from "next/link";
import { Check, ChevronDown } from "@/components/icons";
import { cx } from "@/components/ui/styles";
import { type CoursePhaseGroup, courseLessonHref } from "@/lib/courses/types";
import { useCourseProgress } from "./course-progress";

export function CourseTreeNav({
  courseSlug,
  basePath,
  navigationLabel,
  currentSlug,
  groups,
  position,
  total,
}: {
  courseSlug: string;
  basePath: `/${string}`;
  navigationLabel: string;
  currentSlug: string;
  groups: readonly CoursePhaseGroup[];
  position: number;
  total: number;
}) {
  const { isDone } = useCourseProgress(courseSlug);
  const allLessons = groups.flatMap((group) => group.lessons);
  const current = allLessons.find((lesson) => lesson.slug === currentSlug);

  // Count only currently published lessons so unpublished/renamed stored slugs never exceed `total`.
  const doneCount = allLessons.filter(
    (lesson) => lesson.published && lesson.slug !== null && isDone(lesson.slug),
  ).length;

  // Match header/topbar numbering: 1-based position among published lessons, falling back to `order` for drafts.
  const publishedNumber = new Map<string, number>();
  let nextPublishedNumber = 1;
  for (const lesson of allLessons) {
    if (lesson.published && lesson.slug !== null) {
      publishedNumber.set(lesson.slug, nextPublishedNumber++);
    }
  }

  const treeContent = (
    <div className="flex flex-col gap-5">
      <div className="flex items-baseline justify-between gap-3 border-b border-line pb-2">
        <span className="font-mono text-xs font-semibold tracking-wider text-muted uppercase">
          {navigationLabel}
        </span>
        <span className="tabular font-mono text-xs text-accent-text">
          {doneCount > 0 ? `${doneCount} / ${total} done` : `${position} / ${total}`}
        </span>
      </div>

      {groups.map((group) => {
        const phaseHasActive = group.lessons.some((lesson) => lesson.slug === currentSlug);
        return (
          <div className="flex flex-col" key={group.id}>
            <p
              className={cx(
                "mb-1 flex items-center gap-2 font-mono text-[0.6875rem] tracking-wide",
                phaseHasActive ? "font-medium text-fg" : "text-faint",
              )}
            >
              <span
                aria-hidden
                className={cx(
                  "size-1.5 shrink-0 rounded-full",
                  phaseHasActive ? "bg-accent-text" : "bg-line-strong",
                )}
              />
              <span>{group.title}</span>
            </p>

            <ol className="ml-[2.5px] flex flex-col">
              {group.lessons.map((lesson, index) => {
                const isLast = index === group.lessons.length - 1;
                const active = lesson.published && lesson.slug === currentSlug;
                const done = lesson.published && lesson.slug !== null && isDone(lesson.slug);
                const displayNumber =
                  lesson.published && lesson.slug !== null
                    ? (publishedNumber.get(lesson.slug) ?? lesson.order)
                    : lesson.order;
                const num = String(displayNumber).padStart(2, "0");

                const inner = (
                  <>
                    <span className="flex min-w-0 items-baseline gap-1.5">
                      <span
                        className={cx(
                          "tabular shrink-0 font-mono text-[0.75rem]",
                          active ? "text-accent-text" : "text-faint",
                        )}
                      >
                        {num}
                      </span>
                      <span className="min-w-0 break-words">{lesson.sidebarLabel}</span>
                    </span>
                    {done ? (
                      <Check
                        aria-label="Completed"
                        className={cx(
                          "mt-[3px] size-3 shrink-0",
                          active ? "text-accent-text" : "text-accent-text/80",
                        )}
                        role="img"
                      />
                    ) : active ? (
                      <span
                        aria-hidden
                        className="mt-[6px] size-1.5 shrink-0 rounded-full bg-accent-text"
                      />
                    ) : !lesson.published ? (
                      <span className="shrink-0 font-mono text-[0.6875rem] text-faint">soon</span>
                    ) : null}
                  </>
                );

                return (
                  <li className="relative pl-4" key={`${lesson.order}-${lesson.slug ?? "draft"}`}>
                    {!isLast ? (
                      <span
                        aria-hidden
                        className="pointer-events-none absolute top-0 bottom-0 left-0 w-px bg-line-strong"
                      />
                    ) : null}
                    <span
                      aria-hidden
                      className={cx(
                        "pointer-events-none absolute top-0 left-0 h-[15px] w-3 rounded-bl-[7px] border-b border-l transition-colors",
                        active ? "border-accent-text" : "border-line-strong",
                      )}
                    />
                    {lesson.published && lesson.slug !== null ? (
                      <Link
                        aria-current={active ? "page" : undefined}
                        className={cx(
                          "group flex min-h-7 items-start justify-between gap-2 py-1 text-[0.84375rem] leading-snug transition-colors",
                          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text",
                          active
                            ? "font-medium text-accent-text"
                            : done
                              ? "text-fg/80 hover:text-fg"
                              : "text-muted hover:text-fg",
                        )}
                        href={courseLessonHref({ basePath }, lesson)}
                        prefetch={false}
                      >
                        {inner}
                      </Link>
                    ) : (
                      <span className="flex min-h-7 items-start justify-between gap-2 py-1 text-[0.84375rem] leading-snug text-faint">
                        {inner}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        );
      })}
    </div>
  );

  return (
    <nav aria-label={`${navigationLabel} navigation`}>
      {/* Compact dropdown on tablets and phones */}
      <details className="group rounded-md border border-line bg-surface lg:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-2 text-sm [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 truncate">
            <span className="tabular font-mono text-xs text-muted">
              {String(position).padStart(2, "0")} / {total} ·{" "}
            </span>
            <span className="font-medium text-fg">{current?.sidebarLabel ?? navigationLabel}</span>
          </span>
          <span className="flex shrink-0 items-center gap-2">
            {doneCount > 0 ? (
              <span className="tabular font-mono text-xs text-accent-text">{doneCount} done</span>
            ) : null}
            <ChevronDown
              aria-hidden
              className="size-4 text-faint transition-transform group-open:rotate-180"
            />
          </span>
        </summary>
        <div className="border-t border-line px-4 py-4">{treeContent}</div>
      </details>

      {/* Quiet borderless curved tree on desktop */}
      <div className="max-lg:hidden">{treeContent}</div>
    </nav>
  );
}
