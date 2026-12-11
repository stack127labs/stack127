import type { ReactNode } from "react";
import { siteSpotCourseArt } from "@/art/site--spot-course";
import {
  CourseCallout,
  CourseCodeBlock,
  CourseFaq,
  CourseMediaFigure,
} from "@/components/courses/course-blocks";
import { CourseLessonLink, CourseLessonPage } from "@/components/courses/course-page";
import { MarkerArt as SharedMarkerArt } from "@/components/ui/art";
import { ProseTable } from "@/components/ui/content";
import {
  getSelfHostingCourse,
  getSelfHostingLesson,
  SELF_HOSTING_BASE_PATH,
  SELF_HOSTING_PHASES,
  selfHostingLessonCopy,
} from "@/lib/courses/self-hosting";
import { getPublicationState } from "@/lib/pages/registry";

export async function LessonPage({
  children,
  currentSlug,
  title,
}: {
  children: ReactNode;
  currentSlug: string;
  title: string;
}) {
  const [course, lesson] = await Promise.all([
    getSelfHostingCourse(),
    getSelfHostingLesson(currentSlug),
  ]);
  return (
    <CourseLessonPage
      copy={selfHostingLessonCopy(lesson)}
      course={course}
      currentSlug={currentSlug}
      entryHeroArt={currentSlug === "" ? siteSpotCourseArt : undefined}
      phases={SELF_HOSTING_PHASES}
      title={title}
    >
      {children}
    </CourseLessonPage>
  );
}

export async function LessonLink({ slug, children }: { slug: string; children: ReactNode }) {
  return (
    <CourseLessonLink course={await getSelfHostingCourse()} slug={slug}>
      {children}
    </CourseLessonLink>
  );
}

export function MarkerArt({
  svg,
  caption,
  className,
}: {
  svg: string;
  caption?: ReactNode;
  className?: string;
}) {
  return (
    <SharedMarkerArt
      caption={caption}
      className={["my-6", className].filter(Boolean).join(" ")}
      svg={svg}
    />
  );
}

export async function Faq({
  items,
  slug,
}: {
  items: { q: string; a: ReactNode }[];
  /** Lesson slug ("", "pick-your-first-server", etc.) so FAQ JSON-LD is omitted on noindex lessons. */
  slug: string;
}) {
  const pathname = slug ? `${SELF_HOSTING_BASE_PATH}/${slug}` : SELF_HOSTING_BASE_PATH;
  const state = await getPublicationState(pathname);
  const includeSchema = state.kind === "exact" && state.index;
  return <CourseFaq includeSchema={includeSchema} items={items} />;
}

export {
  CourseCallout as Callout,
  CourseCodeBlock as CodeBlock,
  CourseMediaFigure as MediaFigure,
  ProseTable,
};
