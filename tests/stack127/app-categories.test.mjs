import test from 'node:test';
import assert from 'node:assert/strict';
import { countAppCategories, publishedAppCategories, appCategoryStaticParams } from '../../lib/app-category-model.ts';
import { targetsForEvents } from '../../scripts/stack127/cache/targets.mjs';

test('multi-category counts count each app once, preserve zeroes, and include all records', () => {
  const apps = Array.from({ length: 16 }, (_, i) => ({ categories: i ? ['large'] : ['large', 'small', 'small'] }));
  assert.deepEqual(countAppCategories(apps, [{ slug: 'large', name: 'Large' }, { slug: 'small', name: 'Small' }, { slug: 'empty', name: 'Empty' }], app => app.categories), [
    { slug: 'large', name: 'Large', count: 16 }, { slug: 'small', name: 'Small', count: 1 }, { slug: 'empty', name: 'Empty', count: 0 },
  ]);
});

test('only exact published directory children at the 15-app threshold get links and static params, including noindex previews', () => {
  const categories = ['draft','small','ready','noindex','wrong-family','inherited'].map(slug => ({ slug, name: slug, count: slug === 'small' ? 14 : 15 }));
  const pages = ['draft','small','ready','noindex','wrong-family'].map(slug => ({ slug: `self-host-apps/categories/${slug}`, is_published: slug !== 'draft', is_indexable: slug !== 'noindex', page_family: slug === 'wrong-family' ? 'tool' : 'directory' }));
  pages.push({ slug: 'self-host-apps', is_published: true, page_family: 'directory' });
  const links = publishedAppCategories('self-host-apps', categories, pages);
  assert.deepEqual(links.map(entry => entry.href), ['/self-host-apps/categories/ready','/self-host-apps/categories/noindex']);
  assert.deepEqual(appCategoryStaticParams(links), [{ category: 'ready' }, { category: 'noindex' }]);
});

test('category publication changes refresh hub links, registry, sitemap, and family purge tags', () => {
  const result = targetsForEvents([{ entity_type: 'page', slug: 'self-host-apps/categories/example' }]);
  for (const path of ['/self-host-apps','/self-host-apps/categories/example','/sitemap.xml']) assert.ok(result.paths.includes(path), path);
  assert.ok(result.edgeTags.includes('self-host-catalog'));
  assert.ok(result.nextTags.includes('stack127-home-pages'));
});

test('single-category publication smoke uses the rendered heading without title markup or sibling navigation', async () => {
  const { categorySmokeCheck } = await import('../../scripts/stack127/app-categories/categories.mjs');
  const check = categorySmokeCheck('self-host-apps', 'development', 'Tools for <mark>development</mark>');
  assert.equal(check.path, '/self-host-apps/categories/development');
  assert.equal(check.text, 'Tools for development');
  const { htmlText } = await import('../../scripts/stack127/publishing/verify.mjs');
  const punctuated = '100+ <mark>Tools</mark>: runtimes and editors';
  assert.equal(categorySmokeCheck('self-host-apps', 'development', punctuated).text, htmlText(`<h1>${punctuated}</h1>`));
  assert.throws(() => categorySmokeCheck('self-host-apps', 'development', '<mark></mark>'), /Missing category heading/);
});
