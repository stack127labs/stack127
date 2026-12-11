import Link from "next/link";
import { ChevronRight } from "@/components/icons";

export function CourseTopBar({
  courseTitle,
  basePath,
  currentLabel,
  isLanding,
  position,
  total,
}: {
  courseTitle: string;
  basePath: `/${string}`;
  currentLabel: string;
  isLanding: boolean;
  position: number;
  total: number;
}) {
  const pct = total > 0 ? Math.round((position / total) * 100) : 0;

  return (
    <div className="mb-8">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 pb-3 text-[0.8125rem] text-muted">
        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex flex-wrap items-center gap-1">
            <li className="flex items-center gap-1">
              {isLanding ? (
                <span aria-current="page" className="font-medium text-fg">
                  {courseTitle}
                </span>
              ) : (
                <Link className="transition-colors hover:text-fg" href={basePath}>
                  {courseTitle}
                </Link>
              )}
            </li>
            {!isLanding ? (
              <li className="flex items-center gap-1">
                <ChevronRight aria-hidden className="size-3.5 text-faint" />
                <span aria-current="page" className="font-medium text-fg">
                  {currentLabel}
                </span>
              </li>
            ) : null}
          </ol>
        </nav>

        <p className="tabular shrink-0 font-mono text-xs text-muted">
          Lesson {String(position).padStart(2, "0")} / {total} ·{" "}
          <span className="text-accent-text">{pct}%</span>
        </p>
      </div>

      <div
        aria-label={`Lesson ${position} of ${total}`}
        aria-valuemax={total}
        aria-valuemin={1}
        aria-valuenow={position}
        className="h-0.5 w-full overflow-hidden bg-line"
        role="progressbar"
      >
        <div className="h-full bg-accent-text transition-[width]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
