import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Page } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { Doodle } from "@/components/ui/art";
import { Prose } from "@/components/ui/content";
import { PageMeta } from "@/components/ui/page-parts";
import {
  type CourseDefinition,
  type CoursePhaseDefinition,
  courseLessonHref,
  courseLessonNeighbors,
  groupCourseLessons,
  stripTitleMarks,
} from "@/lib/courses/types";
import { type PageCopy, pageStructuredData, updatedDate } from "@/lib/pages/copy";
import { requirePageState } from "@/lib/pages/registry";
import { CourseFooterNav } from "./course-footer-nav";
import { CourseTopBar } from "./course-topbar";
import { CourseTreeNav } from "./course-tree-nav";

function markdownParagraphs(markdown: string | null | undefined): string[] {
  if (!markdown) return [];
  return markdown
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
}

export async function CourseLessonPage({
  course,
  phases,
  currentSlug,
  title,
  copy,
  entryHeroArt,
  children,
}: {
  course: CourseDefinition;
  phases: readonly CoursePhaseDefinition[];
  currentSlug: string;
  title: string;
  copy: PageCopy;
  entryHeroArt?: string;
  children: ReactNode;
}) {
  const lesson = course.lessons.find((entry) => entry.slug === currentSlug);
  if (!lesson?.published || lesson.slug === null) notFound();

  const isLanding = currentSlug === "";
  const pathname = courseLessonHref(course, lesson);
  const state = await requirePageState(pathname);
  const updated = updatedDate(state, lesson.updatedAt);

  const courseName = stripTitleMarks(course.title);
  const crumbs = isLanding
    ? [{ label: courseName, href: course.basePath }]
    : [
        { label: courseName, href: course.basePath },
        { label: lesson.sidebarLabel, href: pathname },
      ];

  const structuredData = pageStructuredData(state, copy, {
    updated,
    crumbs,
    extra: isLanding
      ? {
          provider: { "@type": "Organization", name: "stack127" },
          educationalLevel: "Beginner",
          inLanguage: "en",
        }
      : {
          author: { "@type": "Person", name: course.author.name },
          inLanguage: "en",
        },
  });

  const groups = groupCourseLessons(course.lessons, phases);
  const { previous, next, position, total } = courseLessonNeighbors(course, currentSlug);
  const introParagraphs = isLanding ? markdownParagraphs(course.introMarkdown) : [];
  const trailingParagraphs = isLanding ? markdownParagraphs(course.contentMarkdown) : [];

  return (
    <Page>
      <RegistryJsonLd data={structuredData} />

      <CourseTopBar
        basePath={course.basePath}
        courseTitle={courseName}
        currentLabel={lesson.sidebarLabel}
        isLanding={isLanding}
        position={position}
        total={total}
      />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[232px_minmax(0,1fr)] lg:gap-12">
        <div className="lg:sticky lg:top-8 lg:self-start">
          <CourseTreeNav
            basePath={course.basePath}
            courseSlug={course.registrySlug}
            currentSlug={currentSlug}
            groups={groups}
            navigationLabel={course.navigationLabel}
            position={position}
            total={total}
          />
        </div>

        <article className="min-w-0 max-w-prose">
          <header className={`relative mb-8 md:mb-9 ${entryHeroArt ? "xl:min-h-24 xl:pr-36" : ""}`}>
            <p className="tabular mb-2 font-mono text-xs tracking-wide text-faint uppercase">
              Lesson {String(position).padStart(2, "0")} of {total}
            </p>
            <h1 className="text-pretty text-[1.75rem] leading-tight md:text-[2rem] [&_mark]:bg-transparent [&_mark]:text-accent-text">
              <MarkedTitle title={title} />
            </h1>
            <PageMeta
              className="mt-3"
              items={[<span key="author">By {course.author.name}</span>]}
              updated={updated}
            />
            {entryHeroArt ? (
              <Doodle className="-top-1" placement="corner" size={116} svg={entryHeroArt} />
            ) : null}
          </header>

          <Prose className="[&_.lesson-lede]:text-[1.0625rem] [&_.lesson-lede]:leading-relaxed [&_.lesson-lede]:text-muted [&_tbody_th]:font-medium [&_th]:text-left">
            {introParagraphs.map((paragraph, index) => (
              <p key={`intro-${index}`}>{paragraph}</p>
            ))}
            {children}
            {trailingParagraphs.map((paragraph, index) => (
              <p key={`outro-${index}`}>{paragraph}</p>
            ))}
          </Prose>

          <CourseFooterNav
            courseSlug={course.registrySlug}
            currentSlug={currentSlug}
            next={
              next
                ? {
                    href: courseLessonHref(course, next),
                    order: position + 1,
                    label: next.sidebarLabel,
                  }
                : null
            }
            previous={
              previous
                ? {
                    href: courseLessonHref(course, previous),
                    order: position - 1,
                    label: previous.sidebarLabel,
                  }
                : null
            }
          />
        </article>
      </div>
    </Page>
  );
}

export function CourseLessonLink({
  course,
  slug,
  children,
}: {
  course: CourseDefinition;
  slug: string;
  children: ReactNode;
}) {
  const target = course.lessons.find((entry) => entry.slug === slug);
  if (target?.published && target.slug !== null) {
    return (
      <Link href={courseLessonHref(course, target)} prefetch={false}>
        {children}
      </Link>
    );
  }
  return (
    <span className="underline decoration-dotted decoration-muted underline-offset-3">
      {children}
    </span>
  );
}
