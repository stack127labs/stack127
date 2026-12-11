import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { type PageCopy, registryPageMetadata } from "@/lib/pages/copy";
import { getPublicationState } from "@/lib/pages/registry";
import { getCourse, getRequiredCourse } from "./data";
import { type CourseLesson, type CoursePhaseDefinition, courseLessonHref } from "./types";

export const SELF_HOSTING_COURSE_SLUG = "self-hosting-for-beginners";
export const SELF_HOSTING_BASE_PATH = "/self-hosting-for-beginners" as const;

export const SELF_HOSTING_PHASES: readonly CoursePhaseDefinition[] = [
  {
    id: "getting-started",
    title: "Getting started",
    slugs: [
      "",
      "what-you-can-host",
      "basic-setup",
      "pick-your-first-server",
      "pick-your-operating-system",
    ],
  },
  {
    id: "build-the-server",
    title: "Build the server",
    slugs: [
      "install-your-os",
      "linux-ssh-basics",
      "install-docker",
      "install-your-first-app",
      "understand-docker-compose",
      "storage-and-volumes",
    ],
  },
  {
    id: "living-with-it",
    title: "Living with it",
    slugs: [
      "best-first-apps",
      "backups-before-serious-apps",
      "access-apps-safely-at-home",
      "access-apps-remotely-with-tailscale",
      "full-walkthrough",
    ],
  },
];

/** All 16 registry slugs for sitemap generation. */
export const SELF_HOSTING_REGISTRY_SLUGS: readonly string[] = SELF_HOSTING_PHASES.flatMap((phase) =>
  phase.slugs.map((slug) =>
    slug ? `${SELF_HOSTING_COURSE_SLUG}/${slug}` : SELF_HOSTING_COURSE_SLUG,
  ),
);

export function getSelfHostingCourse() {
  return getRequiredCourse(SELF_HOSTING_COURSE_SLUG);
}

export async function getSelfHostingLesson(slug: string): Promise<CourseLesson & { slug: string }> {
  const course = await getSelfHostingCourse();
  const lesson = course.lessons.find((entry) => entry.slug === slug);
  if (!lesson?.published || lesson.slug === null) notFound();
  return { ...lesson, slug: lesson.slug };
}

export function selfHostingLessonCopy(lesson: CourseLesson): PageCopy {
  const isLanding = lesson.slug === "";
  return {
    title: lesson.metaTitle,
    h1: lesson.title,
    description: lesson.metaDescription,
    type: isLanding ? "Course" : "Article",
  };
}

export async function getSelfHostingLessonMetadata(slug: string): Promise<Metadata> {
  const course = await getCourse(SELF_HOSTING_COURSE_SLUG);
  const lesson = course?.lessons.find((entry) => entry.slug === slug);
  if (!course || !lesson?.published || lesson.slug === null) {
    return { title: "Not found", robots: { index: false } };
  }
  const pathname = courseLessonHref(course, lesson);
  const state = await getPublicationState(pathname);
  return registryPageMetadata(state, selfHostingLessonCopy(lesson));
}
