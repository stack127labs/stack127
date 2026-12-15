import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../../', import.meta.url));
const script = 'scripts/keyboard-shortcuts/sync-pages.mjs';
const catalog = 'lib/shortcuts/catalog.generated.ts';
const loaders = 'lib/shortcuts/loaders.generated.ts';

const writeApp = (root, slug, record = { slug }) => writeFile(path.join(root, `lib/shortcuts/apps/${slug}.ts`),
  `export default ${JSON.stringify({ name: slug, category: 'Editor', platforms: ['linux'], groups: [], ...record })};\n`);

async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'stack127-shortcut-sync-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.dirname(path.join(root, script)), { recursive: true });
  await cp(path.join(repo, script), path.join(root, script));
  await mkdir(path.join(root, 'lib/shortcuts/apps'), { recursive: true });
  for (const slug of ['alpha', 'beta']) await writeApp(root, slug);
  return root;
}

function run(root, ...args) {
  const result = spawnSync(process.execPath, ['--experimental-strip-types', script, ...args],
    { cwd: root, encoding: 'utf8', timeout: 15000 });
  assert.ifError(result.error);
  return result;
}

const read = (root, file) => readFile(path.join(root, file), 'utf8');

test('generation writes only the catalog and lazy loaders, and repeated checks stay clean', async t => {
  const root = await fixture(t);
  const generated = run(root);
  assert.equal(generated.status, 0, generated.stderr);
  for (const slug of ['alpha', 'beta']) {
    assert.ok((await read(root, catalog)).includes(`"slug": "${slug}"`), slug);
    assert.ok((await read(root, loaders)).includes(`"${slug}": () => import("./apps/${slug}.ts")`), slug);
  }
  await assert.rejects(readFile(path.join(root, 'app')), { code: 'ENOENT' });
  const before = [await read(root, catalog), await read(root, loaders)];
  for (const args of [['--check'], []]) {
    const result = run(root, ...args);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual([await read(root, catalog), await read(root, loaders)], before);
  }
});

test('checks name every stale generated file without writing it', async t => {
  const root = await fixture(t);
  const missing = run(root, '--check');
  assert.equal(missing.status, 1, missing.stdout);
  for (const file of [catalog, loaders]) {
    assert.ok(missing.stderr.includes(file), file);
    await assert.rejects(read(root, file), { code: 'ENOENT' });
  }
  assert.equal(run(root).status, 0);
  const before = [await read(root, catalog), await read(root, loaders)];
  await writeApp(root, 'gamma');
  const stale = run(root, '--check');
  assert.equal(stale.status, 1, stale.stdout);
  for (const file of [catalog, loaders]) assert.ok(stale.stderr.includes(file), file);
  assert.deepEqual([await read(root, catalog), await read(root, loaders)], before);
});

test('mismatched app records and unsupported arguments stop before any file is written', async t => {
  const root = await fixture(t);
  const unsupported = run(root, '--apply', '--environment', 'development');
  assert.notEqual(unsupported.status, 0);
  assert.match(unsupported.stderr, /Unsupported arguments: --apply --environment development/);
  await writeApp(root, 'beta', { slug: 'other' });
  const mismatched = run(root);
  assert.notEqual(mismatched.status, 0);
  assert.match(mismatched.stderr, /beta\.ts must default-export its AppShortcuts record/);
  for (const file of [catalog, loaders]) await assert.rejects(read(root, file), { code: 'ENOENT' });
});
