// stack127's page registry, read-only: each page's title, description, dates, published and
// indexable state live in `stack127_pages`; directory pages add their h1 and card icon in
// `stack127_directory_pages`. Ported from stack127's lib/page-registry.ts, lib/directory-pages.ts
// and lib/breadcrumbs.ts with the same queries and publication rules.
//
// - A page is shown only when its row is published. A path with no row of its own belongs to the
//   nearest parent row ("child"), is never indexed, and points its canonical at that parent.
// - Indexable (published and is_indexable) decides search engines, structured data and the sitemap.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { query } from "../db.ts";
import { memo } from "../memo.ts";
import { absoluteUrl, siteName } from "../site.ts";
import { resolvePageText } from "./text.ts";

export type RegistryPage = {
  id: string;
  slug: string;
  page_family: "tool" | "catalog" | "course" | "directory" | "site";
  /** Short name for navigation and breadcrumbs. */
  label: string;
  meta_title: string;
  meta_description: string;
  is_published: boolean;
  is_indexable: boolean;
  published_at: string;
  updated_at: string;
  cover_image_url: string | null;
  /** The schema.org type, like "CollectionPage". */
  page_type: string;
};

export type PublicationState =
  | { kind: "exact"; index: boolean; page: RegistryPage; slug: string }
  | { kind: "child"; index: false; page: RegistryPage; parentSlug: string; slug: string }
  | { kind: "missing"; slug: string };

type Row = Omit<RegistryPage, "published_at" | "updated_at"> & {
  published_at: Date | string;
  updated_at: Date | string;
};

const iso = (value: Date | string) => new Date(value).toISOString();

const select = `
  select id::text, slug, page_family, label, meta_title, meta_description, is_published,
    is_indexable, published_at, updated_at, cover_image_url, page_type
  from public.stack127_pages`;

const toPage = (row: Row): RegistryPage => ({
  ...row,
  published_at: iso(row.published_at),
  updated_at: iso(row.updated_at),
});

/** One registry row by slug, published or not. Text is filled in later, at render. */
const readRow = memo(async (slug: string): Promise<RegistryPage | null> => {
  const result = await query<Row>(`${select} where slug = $1 limit 1`, [slug]);
  return result.rows[0] ? toPage(result.rows[0]) : null;
});

async function readPage(slug: string) {
  const row = await readRow(slug);
  return row ? resolvePageText(row) : null;
}

export const pathFromSlug = (slug: string) => (slug ? `/${slug}` : "/");

export function slugFromPath(pathname: string) {
  const path = pathname.split(/[?#]/)[0] ?? "/";
  const cleaned = `/${path}`.replace(/\/{2,}/g, "/").replace(/\/$/, "");
  return cleaned ? decodeURIComponent(cleaned.slice(1)) : "";
}

/** The page's own published row, or null. */
export async function getPublishedPage(slug: string) {
  const page = await readPage(slug);
  return page?.is_published ? page : null;
}

/** The page's own published row, or a 404. */
export async function requirePublishedPage(slug: string) {
  const page = await getPublishedPage(slug);
  if (!page) notFound();
  return page;
}

/** Of these slugs, the ones whose pages are published. One query. */
export const getPublishedSlugs = memo(async (slugs: string[]): Promise<Set<string>> => {
  const result = await query<{ slug: string }>(
    "select slug from public.stack127_pages where slug = any($1::text[]) and is_published",
    [slugs],
  );
  return new Set(result.rows.map((row) => row.slug));
});

/** Whether a path may be shown, and which row speaks for it. */
export async function getPublicationState(pathname: string): Promise<PublicationState> {
  const slug = slugFromPath(pathname);
  const missing = { kind: "missing" as const, slug };
  const exact = await readPage(slug);
  if (exact) {
    return exact.is_published
      ? { kind: "exact", index: exact.is_indexable, page: exact, slug }
      : missing;
  }
  const parts = slug.split("/").filter(Boolean);
  for (let index = parts.length - 1; index > 0; index -= 1) {
    const parentSlug = parts.slice(0, index).join("/");
    const parent = await readPage(parentSlug);
    if (parent) {
      return parent.is_published
        ? { kind: "child", index: false, page: parent, parentSlug, slug }
        : missing;
    }
  }
  return missing;
}

/** Title, description, canonical, Open Graph and robots for a registry page. */
export function registryMetadata(state: PublicationState): Metadata {
  if (state.kind === "missing") return { title: "Not found", robots: { index: false } };
  const { page } = state;
  const canonical = pathFromSlug(state.kind === "child" ? state.parentSlug : page.slug);
  const image = page.cover_image_url ?? "/android-chrome-512x512.png";
  return {
    // stack127's titles are written whole, so the site name is not added.
    title: { absolute: page.meta_title },
    description: page.meta_description,
    alternates: { canonical },
    openGraph: {
      title: page.meta_title,
      description: page.meta_description,
      url: canonical,
      siteName,
      type: "website",
      images: [{ url: image, alt: page.meta_title }],
    },
    twitter: {
      card: page.cover_image_url ? "summary_large_image" : "summary",
      title: page.meta_title,
      description: page.meta_description,
      images: [image],
    },
    // Only a page the registry marks not indexable says so; the site-wide switch is in the layout.
    ...(state.index ? {} : { robots: { index: false, follow: true } }),
  };
}

/** Metadata for the page at `path`, straight from the registry. */
export async function getRegistryMetadata(path: string) {
  return registryMetadata(await getPublicationState(path));
}

export type Breadcrumb = { label: string; href: string };

/**
 * stack127, each published parent, then the page. The registry label names each step, unless
 * the page passes a shorter name for itself. The home page has no trail. (stack127's tool, course
 * and shortcut pages build theirs differently; port that with those pages.)
 */
export async function getBreadcrumbs(slug: string, current?: string): Promise<Breadcrumb[]> {
  if (!slug) return [];
  const parts = slug.split("/");
  const trail: Breadcrumb[] = [{ label: siteName, href: "/" }];
  for (let depth = 1; depth < parts.length; depth += 1) {
    const parentSlug = parts.slice(0, depth).join("/");
    const parent = await getPublishedPage(parentSlug);
    if (parent) trail.push({ label: parent.label, href: pathFromSlug(parentSlug) });
  }
  const page = await getPublishedPage(slug);
  trail.push({ label: current ?? page?.label ?? parts.at(-1) ?? slug, href: pathFromSlug(slug) });
  return trail;
}

/** The site-wide WebSite and Organization data stack127 adds to every indexable registry page. */
export const siteStructuredData = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    description:
      "Free tools, calculators, directories, and reference data for indie hackers, solo developers, and digital creators who build and run projects online.",
    name: siteName,
    publisher: { "@type": "Organization", name: siteName, url: absoluteUrl("/") },
    url: absoluteUrl("/"),
  },
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    email: "stack127@proton.me",
    founder: {
      "@type": "Person",
      name: "Ravi Teja KNTS",
      sameAs: ["https://x.com/RaviTejaKNTS", "https://github.com/RaviTejaKNTS"],
      url: absoluteUrl("/about"),
    },
    logo: absoluteUrl("/android-chrome-512x512.png"),
    name: siteName,
    sameAs: ["https://github.com/stack127labs"],
    url: absoluteUrl("/"),
  },
];

/**
 * Everything stack127 puts in a registry page's JSON-LD: the site, the page itself (its
 * `page_type`, dates and name), and its breadcrumb trail. Empty unless the path is the page's
 * own row and indexable. `extra` adds fields to the page entity, like a `mainEntity` list.
 */
export async function getRegistryStructuredData(
  state: PublicationState,
  extra: Record<string, unknown> = {},
): Promise<Record<string, unknown>[]> {
  if (state.kind !== "exact" || !state.index) return [];
  const { page } = state;
  const trail = await getBreadcrumbs(page.slug);
  return [
    ...siteStructuredData,
    {
      "@context": "https://schema.org",
      "@type": page.page_type,
      dateModified: page.updated_at,
      datePublished: page.published_at,
      description: page.meta_description,
      isPartOf: { "@type": "WebSite", name: siteName, url: absoluteUrl("/") },
      name: page.meta_title,
      url: absoluteUrl(pathFromSlug(page.slug)),
      ...extra,
    },
    ...(trail.length
      ? [
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: trail.map((crumb, index) => ({
              "@type": "ListItem",
              item: absoluteUrl(crumb.href),
              name: crumb.label,
              position: index + 1,
            })),
          },
        ]
      : []),
  ];
}

export type DirectoryPage = RegistryPage & {
  /** The h1, which may mark words: "Top <mark>Ad Networks</mark>". */
  title: string;
  card_name: string;
  card_description: string;
  card_icon_key: string | null;
};

const readDirectoryRow = memo(async (slug: string) => {
  const result = await query<
    Row & Pick<DirectoryPage, "title" | "card_name" | "card_description" | "card_icon_key">
  >(
    `select page.id::text, page.slug, page.page_family, page.label, page.meta_title,
      page.meta_description, page.is_published, page.is_indexable, page.published_at,
      page.updated_at, page.cover_image_url, page.page_type,
      content.title, content.card_name, content.card_description, content.card_icon_key
    from public.stack127_directory_pages content
    join public.stack127_pages page on page.id = content.page_id
    where page.slug = $1 and page.page_family = 'directory' and page.is_published
    limit 1`,
    [slug],
  );
  const row = result.rows[0];
  return row ? { ...row, ...toPage(row) } : null;
});

/** A published directory page with its h1 and card icon, or a 404. */
export async function requireDirectoryPage(slug: string): Promise<DirectoryPage> {
  const row = await readDirectoryRow(slug);
  if (!row) notFound();
  return resolvePageText(row);
}

/** Of these slugs, the published directory pages, with their labels. One query. */
export const getPublishedDirectoryLabels = memo(
  async (slugs: string[]): Promise<Map<string, string>> => {
    const result = await query<{ slug: string; label: string }>(
      `select page.slug, page.label from public.stack127_directory_pages content
      join public.stack127_pages page on page.id = content.page_id
      where page.slug = any($1::text[]) and page.page_family = 'directory' and page.is_published`,
      [slugs],
    );
    return new Map(result.rows.map((row) => [row.slug, resolvePageText(row).label]));
  },
);

/** Of these slugs, the published directory pages, with their card names ("Food ad networks"). */
export const getPublishedDirectoryCardNames = memo(
  async (slugs: string[]): Promise<Map<string, string>> => {
    const result = await query<{ slug: string; card_name: string }>(
      `select page.slug, content.card_name from public.stack127_directory_pages content
      join public.stack127_pages page on page.id = content.page_id
      where page.slug = any($1::text[]) and page.page_family = 'directory' and page.is_published`,
      [slugs],
    );
    return new Map(result.rows.map((row) => [row.slug, resolvePageText(row).card_name]));
  },
);

/** Published, indexable pages among these slugs, for the sitemap. */
export const getSitemapPages = memo(async (slugs: string[]) => {
  const result = await query<{ slug: string; updated_at: Date | string }>(
    `select slug, updated_at from public.stack127_pages
    where slug = any($1::text[]) and is_published and is_indexable order by slug`,
    [slugs],
  );
  return result.rows.map((row) => ({ slug: row.slug, updated_at: iso(row.updated_at) }));
});

export type ToolPage = RegistryPage & {
  /** The h1, which may mark words like directory titles do. */
  title: string;
  card_name: string;
  card_description: string;
};

const readToolRow = memo(async (slug: string) => {
  const result = await query<Row & Pick<ToolPage, "title" | "card_name" | "card_description">>(
    `select page.id::text, page.slug, page.page_family, page.label, page.meta_title,
      page.meta_description, page.is_published, page.is_indexable, page.published_at,
      page.updated_at, page.cover_image_url, page.page_type,
      tool.title, tool.card_name, tool.card_description
    from public.stack127_tool_pages tool
    join public.stack127_pages page on page.id = tool.page_id
    where page.slug = $1 and page.page_family = 'tool' and page.is_published
    limit 1`,
    [slug],
  );
  const row = result.rows[0];
  return row ? { ...row, ...toPage(row) } : null;
});

/** A published tool page with its h1, or a 404. */
export async function requireToolPage(slug: string): Promise<ToolPage> {
  const row = await readToolRow(slug);
  if (!row) notFound();
  return resolvePageText(row);
}
