// Site-wide settings: name, address, and whether search engines may index it.

export const siteName = "stack127";

export const siteDescription = "Tools, directories and guides for building and running software.";

export const siteUrl = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://stack127.com");

/**
 * Off until this app replaces the live stack127 site, so the preview is never
 * indexed. Turn on with SITE_INDEXING=true.
 */
export const siteIndexing = process.env.SITE_INDEXING === "true";

export function absoluteUrl(path: string) {
  return new URL(path, siteUrl).toString();
}
