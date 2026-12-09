import type { Metadata } from "next";

/**
 * Metadata for one page: title, description and canonical address. Every
 * page.tsx exports `metadata = pageMetadata({...})` so none is missed.
 */
export function pageMetadata({
  title,
  description,
  path,
}: {
  /** Page name only; the layout adds " · stack127". Omit for the home page. */
  title?: string;
  description: string;
  /** The page's address, e.g. "/tools". */
  path: string;
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path },
  };
}
