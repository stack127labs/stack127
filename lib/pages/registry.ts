// stack127's page registry, read-only. It says only whether a page is published and indexable,
// and when it was published and updated. Each page's words (title, h1, description) are in code
// next to the page; see copy.ts.
//
// - A page is shown only when its row is published. A path with no row of its own belongs to the
//   nearest parent row ("child"), is never indexed, and points its canonical at that parent.
// - Indexable (published and is_indexable) decides search engines, structured data and the sitemap.

import { notFound } from "next/navigation";
import { query } from "../db.ts";
import { memo } from "../memo.ts";
import { absoluteUrl, siteName } from "../site.ts";

export type RegistryPage = {
  slug: string;
  is_published: boolean;
  is_indexable: boolean;
  published_at: string;
  updated_at: string;
  row_updated_at: string;
  cover_image_url: string | null;
};

export type PublicationState =
  | { kind: "exact"; index: boolean; page: RegistryPage; slug: string }
  | { kind: "child"; index: false; page: RegistryPage; parentSlug: string; slug: string }
  | { kind: "missing"; slug: string };

type Row = Omit<RegistryPage, "published_at" | "updated_at" | "row_updated_at"> & {
  published_at: Date | string;
  updated_at: Date | string;
  row_updated_at: Date | string;
};

const iso = (value: Date | string) => new Date(value).toISOString();

const select = `
  select slug, is_published, is_indexable, published_at, updated_at, row_updated_at, cover_image_url
  from public.stack127_pages`;

const toPage = (row: Row): RegistryPage => ({
  ...row,
  published_at: iso(row.published_at),
  updated_at: iso(row.updated_at),
  row_updated_at: iso(row.row_updated_at),
});

/** One registry row by slug, published or not. */
export const getRegistryPage = memo(async (slug: string): Promise<RegistryPage | null> => {
  const result = await query<Row>(`${select} where slug = $1 limit 1`, [slug]);
  return result.rows[0] ? toPage(result.rows[0]) : null;
});

const readPage = getRegistryPage;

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

/** Published, indexable pages among these slugs, for the sitemap. */
export const getSitemapPages = memo(async (slugs: string[]) => {
  const result = await query<{ slug: string; updated_at: Date | string }>(
    `select slug, updated_at from public.stack127_pages
    where slug = any($1::text[]) and is_published and is_indexable order by slug`,
    [slugs],
  );
  return result.rows.map((row) => ({ slug: row.slug, updated_at: iso(row.updated_at) }));
});

/** The publication state of a page that has its own published row, or a 404. */
export async function requirePageState(pathname: string) {
  const state = await getPublicationState(pathname);
  if (state.kind !== "exact") notFound();
  return state;
}

/** The short names (the registry's `label`) of these pages, in the order given, published only.
 * Used for related-page links. Pages with no label are left out. */
export const getPageLabels = memo(
  async (slugs: string[]): Promise<{ slug: string; label: string }[]> => {
    const result = await query<{ slug: string; label: string }>(
      `select slug, label from public.stack127_pages
      where slug = any($1::text[]) and is_published and coalesce(trim(label), '') <> ''`,
      [slugs],
    );
    const labels = new Map(result.rows.map((row) => [row.slug, row.label.trim()]));
    return slugs.flatMap((slug) => {
      const label = labels.get(slug);
      return label ? [{ slug, label }] : [];
    });
  },
);
