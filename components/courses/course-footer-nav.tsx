"use client";

import Link from "next/link";
import { Check } from "@/components/icons";
import { cx } from "@/components/ui/styles";
import { useCourseProgress } from "./course-progress";

type NavTarget = {
  href: string;
  order: number;
  label: string;
};

export function CourseFooterNav({
  courseSlug,
  currentSlug,
  previous,
  next,
}: {
  courseSlug: string;
  currentSlug: string;
  previous: NavTarget | null;
  next: NavTarget | null;
}) {
  const { isDone, toggleDone } = useCourseProgress(courseSlug);
  const done = isDone(currentSlug);

  return (
    <nav
      aria-label="Lesson navigation"
      className="mt-12 flex flex-col gap-4 border-t border-line pt-6 sm:grid sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center"
    >
      <div className="min-w-0">
        {previous ? (
          <Link
            className="inline-flex max-w-full items-baseline gap-1.5 text-sm text-muted transition-colors hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
            href={previous.href}
            prefetch={false}
          >
            <span aria-hidden className="shrink-0">
              ←
            </span>
            <span className="tabular shrink-0 font-mono text-xs text-faint">
              {String(previous.order).padStart(2, "0")} ·
            </span>
            <span className="truncate">{previous.label}</span>
          </Link>
        ) : null}
      </div>

      <div className="flex sm:justify-center">
        <button
          aria-pressed={done}
          className={cx(
            "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border px-3 font-mono text-xs transition-colors",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text",
            done
              ? "border-accent-text/45 bg-accent-text/10 text-accent-text"
              : "border-line text-muted hover:border-line-strong hover:text-fg",
          )}
          onClick={() => toggleDone(currentSlug)}
          type="button"
        >
          <Check aria-hidden className="size-3.5" />
          <span>{done ? "Marked done" : "Mark done"}</span>
        </button>
      </div>

      <div className="min-w-0 sm:text-right">
        {next ? (
          <Link
            className="inline-flex max-w-full items-baseline gap-1.5 text-sm font-medium text-accent-text transition-opacity hover:underline hover:underline-offset-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
            href={next.href}
            prefetch={false}
          >
            <span className="tabular shrink-0 font-mono text-xs opacity-80">
              {String(next.order).padStart(2, "0")} ·
            </span>
            <span className="truncate">{next.label}</span>
            <span aria-hidden className="shrink-0">
              →
            </span>
          </Link>
        ) : null}
      </div>
    </nav>
  );
}
