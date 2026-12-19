import type { Metadata } from "next";
import { getPublishedPage, requirePublishedPage, slugFromPath } from "./pages/registry.ts";

type PageMetadataInput = {
  /** Page name only; the layout adds " · stack127". Omit for the home page. */
  title?: string;
  /** The whole title, used as is (no " · stack127"), for titles that already name the site. */
  fullTitle?: string;
  description: string;
  /** The page's address, e.g. "/ad-networks". */
  path: string;
  /** Database row_updated_at ISO timestamp for cache/export freshness checks. */
  revision?: string;
  /** Set false to mark this page noindex regardless of the site-wide switch. */
  indexable?: boolean;
};

/**
 * Metadata for one page: title, description, canonical address, and optional
 * content-revision tag. Every page.tsx uses `pageMetadata` or `sitePageMetadata`
 * or `registryPageMetadata` so none is missed.
 */
export function pageMetadata({
  title,
  fullTitle,
  description,
  path,
  revision,
  indexable = true,
}: PageMetadataInput): Metadata {
  return {
    title: fullTitle ? { absolute: fullTitle } : title,
    description,
    alternates: { canonical: path },
    openGraph: { title: fullTitle ?? title, description, url: path },
    ...(revision ? { other: { "stack127-content-revision": revision } } : {}),
    ...(indexable ? {} : { robots: { index: false, follow: true } }),
  };
}

/**
 * Metadata for the top-level site pages (`/`, `/about`, `/products`, `/privacy`, `/terms`),
 * reading `row_updated_at` and `is_indexable` from `public.stack127_pages`.
 */
export async function sitePageMetadata(
  input: Omit<PageMetadataInput, "revision" | "indexable">,
): Promise<Metadata> {
  const row = await getPublishedPage(slugFromPath(input.path));
  if (!row) return { title: "Not found", robots: { index: false } };
  return pageMetadata({
    ...input,
    revision: row.row_updated_at,
    indexable: row.is_indexable,
  });
}

/** Require the site page's registry row to be published, or render a 404. */
export function requireSitePage(path: string) {
  return requirePublishedPage(slugFromPath(path));
}
