import { notFound } from "next/navigation";
import { query } from "@/lib/db";
import { memo } from "@/lib/memo";
import {
  type CourseDefinition,
  normalizeCourseAuthorName,
  resolveCurrentText,
  stripTitleMarks,
} from "./types";

type CourseRow = {
  page_id: number | string;
  title: string;
  intro_markdown: string;
  content_markdown: string | null;
  card_name: string;
  card_description: string;
  author_name: string;
  author_avatar_url: string;
  navigation_label: string;
};

type LessonRow = {
  page_id: number | string;
  title: string;
  sidebar_label: string;
  display_order: number;
  page_slug: string | null;
  is_published: boolean | null;
  updated_at: Date | string | null;
  meta_title: string | null;
  meta_description: string | null;
};

const loadCourse = memo(async (registrySlug: string): Promise<CourseDefinition | null> => {
  const coursePage = await query<{ id: number | string }>(
    `select id from public.stack127_pages
     where slug = $1 and page_family = 'course' and is_published
     limit 1`,
    [registrySlug],
  );
  const pageId = coursePage.rows[0]?.id;
  if (pageId === undefined) return null;

  const [courseResult, lessonsResult] = await Promise.all([
    query<CourseRow>("select * from public.stack127_course_pages where page_id = $1 limit 1", [
      pageId,
    ]),
    query<LessonRow>(
      `select
         lesson.page_id,
         lesson.title,
         lesson.sidebar_label,
         lesson.display_order,
         page.slug as page_slug,
         page.is_published,
         page.updated_at,
         page.meta_title,
         page.meta_description
       from public.stack127_course_lessons lesson
       left join public.stack127_pages page
         on page.id = lesson.page_id and page.page_family = 'course'
       where lesson.course_page_id = $1
       order by lesson.display_order asc`,
      [pageId],
    ),
  ]);

  const content = courseResult.rows[0];
  if (!content) return null;

  const prefix = `${registrySlug}/`;
  return {
    registrySlug,
    basePath: `/${registrySlug}`,
    title: content.title,
    introMarkdown: content.intro_markdown,
    contentMarkdown: content.content_markdown,
    cardName: content.card_name,
    cardDescription: content.card_description,
    author: {
      name: normalizeCourseAuthorName(content.author_name),
      avatarUrl: content.author_avatar_url,
    },
    navigationLabel: content.navigation_label,
    lessons: lessonsResult.rows.map((lesson) => {
      const isLanding = String(lesson.page_id) === String(pageId);
      const published = lesson.is_published === true;
      const slug = isLanding
        ? ""
        : lesson.page_slug?.startsWith(prefix)
          ? lesson.page_slug.slice(prefix.length)
          : null;
      return {
        slug,
        registrySlug: lesson.page_slug,
        order: lesson.display_order,
        title: lesson.title,
        sidebarLabel: lesson.sidebar_label,
        metaTitle: lesson.meta_title?.trim() || stripTitleMarks(lesson.title),
        metaDescription: lesson.meta_description?.trim() || "",
        published,
        updatedAt: lesson.updated_at ? new Date(lesson.updated_at).toISOString() : null,
      };
    }),
  };
});

/** Load a course snapshot from Postgres and resolve any [year]/[month] copy tokens. */
export async function getCourse(registrySlug: string): Promise<CourseDefinition | null> {
  const raw = await loadCourse(registrySlug);
  if (!raw) return null;
  const now = new Date();
  return {
    ...raw,
    title: resolveCurrentText(raw.title, now),
    introMarkdown: resolveCurrentText(raw.introMarkdown, now),
    contentMarkdown: raw.contentMarkdown ? resolveCurrentText(raw.contentMarkdown, now) : null,
    cardName: resolveCurrentText(raw.cardName, now),
    cardDescription: resolveCurrentText(raw.cardDescription, now),
    navigationLabel: resolveCurrentText(raw.navigationLabel, now),
    lessons: raw.lessons.map((lesson) => ({
      ...lesson,
      title: resolveCurrentText(lesson.title, now),
      sidebarLabel: resolveCurrentText(lesson.sidebarLabel, now),
      metaTitle: resolveCurrentText(lesson.metaTitle, now),
      metaDescription: resolveCurrentText(lesson.metaDescription, now),
    })),
  };
}

/** Load a published course or render 404. */
export async function getRequiredCourse(registrySlug: string): Promise<CourseDefinition> {
  const course = await getCourse(registrySlug);
  if (!course) notFound();
  return course;
}
