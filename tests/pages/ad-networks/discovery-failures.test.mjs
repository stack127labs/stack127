import assert from 'node:assert/strict';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { createLocalDiscoveryStore } from '../../../scripts/ad-networks/local-discovery-store.mjs';
import { runDiscoverySources } from '../../../scripts/ad-networks/discovery-run.mjs';
import { isStorageError } from '../../../scripts/ad-networks/storage-errors.mjs';
import { downloadToFile } from '../../../scripts/ad-networks/discovery-download.mjs';
import { fetchWithRetry, checkRobots, sellerDomainsStream } from '../../../scripts/ad-networks/lib.mjs';
import { sharedHostSlot, closeSharedFetchSlots } from '../../../scripts/ad-networks/shared-fetch-slots.mjs';
import { EventEmitter } from 'node:events';
import { PassThrough, Readable } from 'node:stream';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const sources = ['one', 'two'].map(key => ({ key, url: `https://${key}.example/sellers.json` }));
function fixture(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(`create table source_state(source_key text primary key, source_url text, etag text, last_modified text,
    candidate_count integer, completed_at text, healthy_at text, attempted_at text, last_status text, last_error text);
    create table publishers(id integer primary key, normalized_domain text unique, display_domain text,
    first_seen_at text,last_discovered_at text,next_check_at text,verification_priority integer,created_at text,updated_at text,
    check_tier text not null default 'new',tier_reason text,tier_updated_at text,tier_queue_version integer not null default 0);
    create table publisher_sources(publisher_id integer,source_key text,source_url text,domain_as_supplied text,
    license_attribution text,first_seen_at text,last_seen_at text,removed_at text,primary key(publisher_id,source_key));`);
  const store = createLocalDiscoveryStore(db);
  const warnings = [];
  const run = (failed, { unchanged = false, storageError = false } = {}) => {
    const state = store.readState(); // Reload as a separate cron invocation would.
    return runDiscoverySources({ sources, state,
      async processSource(source) {
        if (failed.includes(source.key)) throw Object.assign(new Error('HTTP 406'), { discoveryStorage: storageError });
        if (!unchanged) state[source.key] = { url: source.url, candidates: 12, completedAt: '2026-11-14T00:00:00Z', etag: 'one' };
        return { source: source.key, status: unchanged ? 'unchanged' : 'applied' };
      },
      saveSuccess: (source, entry) => store.saveSourceState(source.key, entry),
      saveFailure: (source, error) => store.saveSourceFailure(source, error),
      log() {}, warn: line => warnings.push(line),
    });
  };
  return { run, store, warnings };
}

test('one upstream failure warns; a second failure of that source on the next run fails', async t => {
  const f = fixture(t);
  assert.equal(await f.run(['one']), 0);
  assert.match(f.warnings.join('\n'), /WARNING: discovery source one failed once/);
  assert.equal(await f.run(['one']), 1);
  assert.match(f.warnings.join('\n'), /ERROR: discovery source one failed on consecutive runs/);
});

test('every source failing fails even on the first run', async t => {
  assert.equal(await fixture(t).run(['one', 'two']), 1);
});

test('successful 304 clears failure state without losing feed metadata', async t => {
  const f = fixture(t);
  assert.equal(await f.run([]), 0);
  assert.equal(await f.run(['one']), 0);
  assert.equal(await f.run([], { unchanged: true }), 0);
  assert.equal(f.store.readState().one.etag, 'one');
  assert.equal(f.store.readState().one.candidates, 12);
  assert.equal(f.store.readState().one.lastStatus, 'complete');
  assert.equal(await f.run(['one']), 0);
});

test('failure history belongs to each source, not the overall job', async t => {
  const f = fixture(t);
  assert.equal(await f.run(['one']), 0);
  assert.equal(await f.run(['two']), 0);
  assert.equal(await f.run(['one']), 0);
});

test('hourly reads ride out a short outage and turn red after a day without a complete read', async () => {
  const hour = 3_600_000, start = Date.parse('2026-12-09T00:00:00Z');
  const state = { one: { url: sources[0].url, completedAt: new Date(start).toISOString(), lastStatus: 'complete' } };
  let clock = start + hour;
  const run = () => runDiscoverySources({ sources: [sources[0]], state, graceMs: 24 * hour, now: () => clock,
    processSource() { throw new Error('HTTP 503'); }, saveFailure() {}, saveSuccess() {}, log() {}, warn() {} });
  assert.equal(await run(), 0);
  clock = start + 2 * hour;
  assert.equal(await run(), 0);
  clock = start + 25 * hour;
  assert.equal(await run(), 1);
});

test('a healthy 304 restarts the outage grace without changing the last full read', async t => {
  const hour = 3_600_000, start = Date.parse('2026-12-09T00:00:00Z');
  const f = fixture(t);
  assert.equal(await f.run([]), 0);
  const read = f.store.readState().one.completedAt;
  // Days of 304s, then two failed hours: still inside the 24-hour grace.
  let clock = start + 72 * hour, fail = false;
  const run = () => {
    const state = f.store.readState();
    return runDiscoverySources({ sources: [sources[0]], state, graceMs: 24 * hour, now: () => clock,
      processSource(source) { if (fail) throw new Error('HTTP 503'); return { source: source.key, status: 'unchanged' }; },
      saveSuccess: (source, entry) => f.store.saveSourceState(source.key, entry),
      saveFailure: (source, error) => f.store.saveSourceFailure(source, error), log() {}, warn() {} });
  };
  assert.equal(await run(), 0);
  assert.equal(f.store.readState().one.completedAt, read);
  assert.equal(f.store.readState().one.healthyAt, new Date(clock).toISOString());
  fail = true;
  clock += hour;
  assert.equal(await run(), 0);
  clock += hour;
  assert.equal(await run(), 0);
  assert.equal(f.store.readState().one.healthyAt, new Date(start + 72 * hour).toISOString());
  clock = start + 97 * hour;
  assert.equal(await run(), 1);
});

test('a slow hourly run still reads every one of 28 feeds within 3 hours, and a stale deferred feed turns red', async () => {
  const minute = 60_000, hour = 60 * minute, start = Date.parse('2026-12-09T00:00:00Z');
  const feeds = Array.from({ length: 28 }, (_, index) => ({ key: `feed-${index}`, url: `https://feed${index}.example/sellers.json` }));
  // Every feed was last read 2 hours before the first run.
  const state = Object.fromEntries(feeds.map(feed => [feed.key, { url: feed.url, completedAt: new Date(start - 2 * hour).toISOString() }]));
  const reads = Object.fromEntries(feeds.map(feed => [feed.key, []]));
  let clock;
  const run = runStart => {
    clock = runStart;
    return runDiscoverySources({ sources: feeds, state, deadline: runStart + 10 * minute, graceMs: 24 * hour, now: () => clock,
      processSource(source) { reads[source.key].push(clock); clock += minute; return { source: source.key }; },
      saveSuccess() {}, saveFailure() {}, log() {}, warn() {} });
  };
  for (let index = 0; index < 24; index++) assert.equal(await run(start + index * hour), 0);
  // 10 feeds fit in each 10-minute run, so every feed is read in the first 3 runs and then at least every 3 hours.
  for (const feed of feeds) {
    const times = reads[feed.key];
    assert.ok(times[0] < start + 2 * hour + 10 * minute, `${feed.key} first read after ${(times[0] - start) / hour} hours`);
    const longest = Math.max(...times.slice(1).map((time, index) => time - times[index]));
    assert.ok(longest <= 3 * hour, `${feed.key} waited ${longest / hour} hours`);
  }
  // A feed that was not reached and has had no healthy read for over a day fails the run.
  const logged = [], warned = [];
  state['feed-27'] = { url: feeds[27].url, completedAt: new Date(start - 26 * hour).toISOString(),
    attemptedAt: new Date(start + 30 * hour).toISOString() };
  clock = start + 30 * hour;
  assert.equal(await runDiscoverySources({ sources: [feeds[0], feeds[27]], state, deadline: clock + minute, graceMs: 24 * hour,
    now: () => clock, processSource(source) { clock += minute; return { source: source.key }; }, saveSuccess() {}, saveFailure() {},
    log: line => logged.push(JSON.parse(line)), warn: line => warned.push(line) }), 1);
  assert.deepEqual(logged.at(-1), { source: 'feed-27', status: 'deferred', reason: 'time_budget', overdue: true });
  assert.match(warned.join('\n'), /ERROR: discovery source feed-27 has had no healthy read for over 24 hours/);
});

test('the read order follows the oldest attempt, saved with failures too', async t => {
  const f = fixture(t);
  const order = [];
  let clock = Date.parse('2026-12-09T00:00:00Z');
  const now = () => (clock += 1000);
  const run = failed => {
    const state = f.store.readState();
    return runDiscoverySources({ sources, state, deadline: clock + 60_000, now,
      processSource(source) { order.push(source.key); if (failed.includes(source.key)) throw new Error('HTTP 503'); return {}; },
      saveAttempt: (source, entry) => f.store.saveSourceAttempt(source, entry.attemptedAt),
      saveSuccess: (source, entry) => f.store.saveSourceState(source.key, { ...entry, url: source.url, candidates: 1, completedAt: entry.healthyAt }),
      saveFailure: (source, error, entry) => f.store.saveSourceFailure(source, error, entry), log() {}, warn() {} });
  };
  await run(['one']);
  assert.ok(f.store.readState().one.attemptedAt);
  assert.ok(f.store.readState().two.attemptedAt >= f.store.readState().one.attemptedAt);
  order.length = 0;
  await run([]);
  assert.deepEqual(order, ['one', 'two']);
  // A read that hangs until the run is killed still counts as attempted, so the
  // next run starts with the other source instead of hanging on it again.
  order.length = 0;
  void runDiscoverySources({ sources, state: f.store.readState(), deadline: clock + 60_000, now,
    processSource: source => { order.push(source.key); return new Promise(() => {}); },
    saveAttempt: (source, entry) => f.store.saveSourceAttempt(source, entry.attemptedAt),
    saveSuccess() {}, saveFailure() {}, log() {}, warn() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(order, ['one']);
  order.length = 0;
  await run([]);
  assert.deepEqual(order, ['two', 'one']);
});

test('sources not started before the time budget wait for the next run without failing', async () => {
  const started = [], logged = [];
  let clock = 0;
  assert.equal(await runDiscoverySources({ sources, state: {}, deadline: 10, now: () => clock,
    processSource(source) { started.push(source.key); clock = 20; return { source: source.key }; },
    saveFailure() {}, saveSuccess() {}, log: line => logged.push(JSON.parse(line)), warn() {} }), 0);
  assert.deepEqual(started, ['one']);
  assert.deepEqual(logged.at(-1), { source: 'two', status: 'deferred', reason: 'time_budget', overdue: false });
});

test('database writes and failure-state persistence errors always stop the run', async t => {
  await assert.rejects(fixture(t).run(['one'], { storageError: true }), /HTTP 406/);
  await assert.rejects(runDiscoverySources({ sources, state: {},
    processSource() { throw new Error('upstream'); },
    saveFailure() { throw new Error('disk full'); }, saveSuccess() {},
  }), /disk full/);
});

// A healthy second source must never hide a failure of local infrastructure.
async function runWithFailure(fail) {
  let healthySourceRan = false, savedFailure = false;
  const promise = runDiscoverySources({ sources, state: {},
    async processSource(source) {
      if (source.key === 'one') return fail();
      healthySourceRan = true;
      return { status: 'complete' };
    },
    saveSuccess() {}, saveFailure() { savedFailure = true; }, log() {}, warn() {},
  });
  await assert.rejects(promise, error => {
    assert.equal(healthySourceRan, false);
    assert.equal(savedFailure, false);
    return isStorageError(error);
  });
}

for (const code of ['ENOSPC', 'EDQUOT', 'EIO', 'EROFS', 'EACCES', 'EMFILE', 'ERR_SQLITE_ERROR']) {
  test(`local ${code} stays fatal through error wrappers`, async () => {
    await runWithFailure(() => {
      throw new Error('storage wrapper', { cause: Object.assign(new Error('disk failure'), { code }) });
    });
  });
}

test('fetch retry preserves ENOSPC and stops without network retries', async t => {
  let attempts = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    attempts++;
    throw new Error('fetch storage failure', { cause: Object.assign(new Error('disk full'), { code: 'ENOSPC' }) });
  });
  await runWithFailure(() => fetchWithRetry(sources[0].url));
  assert.equal(attempts, 1);
});

const downloadOptions = { maxTimeSeconds: 1, accept: 'application/json' };
function curlResult(code) {
  return () => {
    const child = new EventEmitter();
    child.stdout = new PassThrough(); child.stderr = new PassThrough();
    process.nextTick(() => {
      child.stdout.end('200 https://one.example/sellers.json');
      child.emit('close', code);
    });
    return child;
  };
}

test('temp creation, downloaded-header reads, and curl output writes stay fatal', async () => {
  const noSpace = () => { throw Object.assign(new Error('disk full'), { code: 'ENOSPC' }); };
  for (const dependencies of [
    { mkdtemp: noSpace },
    { spawn: curlResult(0), readFile: noSpace },
    { spawn: curlResult(23) },
  ]) {
    await runWithFailure(() => downloadToFile(sources[0], null, downloadOptions, dependencies));
  }
});

test('downloaded body read failures stay fatal through the seller parser', async () => {
  await runWithFailure(async () => {
    const response = await downloadToFile(sources[0], null, downloadOptions, {
      spawn: curlResult(0), readFile: async () => '',
    });
    try { for await (const candidate of sellerDomainsStream(response.body)) void candidate; }
    finally { await response.cleanup(); }
  });
  await runWithFailure(async () => {
    const body = Readable.from((async function* () {
      throw Object.assign(new Error('disk full'), { code: 'ENOSPC' });
    })());
    for await (const candidate of sellerDomainsStream(body)) void candidate;
  });
});

test('HTTP and curl connection errors remain isolated source failures', async () => {
  for (const fail of [
    () => downloadToFile(sources[0], null, downloadOptions, { spawn: curlResult(22) }),
    () => downloadToFile(sources[0], null, downloadOptions, { spawn: curlResult(7) }),
    () => { throw new Error('fetch failed', { cause: Object.assign(new Error('connection reset'), { code: 'ECONNRESET' }) }); },
  ]) {
    let healthySourceRan = false;
    assert.equal(await runDiscoverySources({ sources, state: {},
      processSource(source) { if (source.key === 'one') return fail(); healthySourceRan = true; return {}; },
      saveSuccess() {}, saveFailure() {}, log() {}, warn() {},
    }), 0);
    assert.equal(healthySourceRan, true);
  }
});

test('robots throttle database open, acquire and release failures stay fatal', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'discovery-throttle-'));
  t.after(() => { closeSharedFetchSlots(); rmSync(directory, { recursive: true, force: true }); });
  const dependencies = { lookup: async () => [{ address: '8.8.8.8', family: 4 }] };
  const throttleFailure = () => { throw new Error('throttle transaction failure'); };
  for (const sharedSlot of [
    host => sharedHostSlot(host, { databasePath: directory }), // Real SQLite open failure.
    throttleFailure,
    async () => throttleFailure,
  ]) {
    // Cover both a no-body response and release after streaming a robots body.
    for (const status of [404, 200]) {
      await runWithFailure(() => checkRobots(sources[0].url, {
        ...dependencies, sharedHostSlot: sharedSlot,
        fetch: async () => status === 404 ? new Response(null, { status }) : new Response('User-agent: *\nAllow: /'),
      }));
    }
  }
});
