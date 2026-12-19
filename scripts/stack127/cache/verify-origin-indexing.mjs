import { inspectIndexingHtml, inspectSitemap } from '../publishing/verify.mjs';
import { normalizeSitemapPages } from '../legacy-routes.mjs';

// Use inside the signed origin refresh endpoint, with the origin response body.
/**
 * @param {string} html
 * @param {{path: string, page?: {is_indexable: boolean}, published?: boolean,
 *   sitemapPages?: Array<{slug: string, is_published: boolean, is_indexable: boolean}>, canonicalOrigin: string}} context
 */
export function inspectOriginIndexing(html, {path, page, published, sitemapPages, canonicalOrigin}) {
  if (path.endsWith('.xml')) {
    if (!Array.isArray(sitemapPages)) throw new Error('Origin sitemap verification needs registry pages');
    inspectSitemap(html,normalizeSitemapPages(sitemapPages),canonicalOrigin);
  } else if (!path.startsWith('/api/') && published) {
    if (!page || typeof page.is_indexable !== 'boolean') throw new Error('Origin page verification needs its indexing flag');
    inspectIndexingHtml(html,{slug:path.replace(/^\//,''),is_indexable:page.is_indexable},canonicalOrigin);
  }
}

/**
 * Verify `<meta name="stack127-content-revision">` when rendered in origin HTML.
 * Returns the ISO revision string only when the page emits that meta tag (so the
 * cache worker never rejects a warm response for a page that omits it), and throws
 * when the meta tag is present with a stale revision.
 * @param {string} html
 * @param {string} path
 * @param {Date | string} rowUpdatedAt
 * @returns {string | null}
 */
export function verifyOriginContentRevision(html, path, rowUpdatedAt) {
  if (!html.includes('name="stack127-content-revision"')) return null;
  const revision = new Date(rowUpdatedAt).toISOString();
  if (!html.includes(`name="stack127-content-revision" content="${revision}"`)) {
    throw new Error(`${path}: rebuilt content is stale`);
  }
  return revision;
}
