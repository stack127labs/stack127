export const LEGACY_LABS_SLUG = "labs";
export const PRODUCTS_SLUG = "products";

/** Permanent legacy route redirects served via Next.js redirects and static `_redirects`. */
export const LEGACY_REDIRECTS = new Map([[`/${LEGACY_LABS_SLUG}`, `/${PRODUCTS_SLUG}`]]);

/**
 * Apply the `/labs` -> `/products` route migration to published export pages:
 * - `/labs` is served via a permanent 308 redirect, so it is never exported as HTML.
 * - While `public.stack127_pages` has no `products` row yet and `labs` is published,
 *   `/products` inherits publication from `labs` as `noindex` with `labs`'s revision.
 * - Once a `products` row exists (whether published or unpublished), it owns `/products`
 *   exclusively and never falls back to `labs`.
 *
 * @template {{ slug: string, is_indexable?: boolean }} T
 * @param {readonly T[]} publishedPages
 * @param {readonly { slug: string }[]} [allRegistryPages]
 * @returns {T[]}
 */
export function normalizeExportPages(publishedPages, allRegistryPages = publishedPages) {
  const hasProductsRow = allRegistryPages.some((page) => page.slug === PRODUCTS_SLUG);
  const result = [];
  for (const page of publishedPages) {
    if (page.slug === LEGACY_LABS_SLUG) {
      if (!hasProductsRow) {
        result.push({ ...page, slug: PRODUCTS_SLUG, is_indexable: false });
      }
      continue;
    }
    result.push(page);
  }
  return result;
}

/**
 * Apply the `/labs` -> `/products` route migration to registry rows verified against
 * `sitemap.xml`:
 * - `/labs` is a permanent redirect and must never appear in `sitemap.xml`.
 * - While `products` inherits publication from `labs` (no `products` row yet),
 *   `/products` is `noindex` and must not appear in `sitemap.xml`.
 * - Once `products` has its own registry row, its own `is_published` and `is_indexable`
 *   flags control sitemap inclusion.
 *
 * @template {{ slug: string, is_published: boolean, is_indexable: boolean }} T
 * @param {readonly T[]} registryPages
 * @returns {Array<{ slug: string, is_published: boolean, is_indexable: boolean }>}
 */
export function normalizeSitemapPages(registryPages) {
  const hasProductsRow = registryPages.some((page) => page.slug === PRODUCTS_SLUG);
  let labsPublished = false;
  const normalized = registryPages.map((page) => {
    if (page.slug === LEGACY_LABS_SLUG) {
      labsPublished = Boolean(page.is_published);
      return { ...page, is_indexable: false };
    }
    return page;
  });
  if (!hasProductsRow && labsPublished) {
    normalized.push({ slug: PRODUCTS_SLUG, is_published: true, is_indexable: false });
  }
  return normalized;
}
