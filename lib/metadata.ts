import type { Metadata } from "next";

/**
 * Metadata for one page: title, description and canonical address. Every
 * page.tsx exports `metadata = pageMetadata({...})` so none is missed.
 */
export function pageMetadata({
  title,
  fullTitle,
  description,
  path,
}: {
  /** Page name only; the layout adds " · stack127". Omit for the home page. */
  title?: string;
  /** The whole title, used as is (no " · stack127"), for titles that already name the site. */
  fullTitle?: string;
  description: string;
  /** The page's address, e.g. "/ad-networks". */
  path: string;
}): Metadata {
  return {
    title: fullTitle ? { absolute: fullTitle } : title,
    description,
    alternates: { canonical: path },
    openGraph: { title: fullTitle ?? title, description, url: path },
  };
}
