#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { ahrefsStateFile } from '../stack127/ahrefs-dr.mjs';
import { defaultLocalDatabasePath } from './local-db.mjs';
import { jobAlert, safeError } from './alerts.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
// One runner per check tier, so no tier can starve another.
export const tierJobs = ['verification-new', 'verification-hot', 'verification-warm', 'verification-cold', 'verification-frozen'];
// These only write SQLite. The hourly `sync` job publishes their results, so
// several frequent runners never queue up behind the production sync lock.
export const collectOnlyJobs = ['discovery-sellers', ...tierJobs];
export const refreshJobs = ['sync', 'snapshot', 'verification', ...tierJobs, 'discovery', 'discovery-sellers', 'catalog', 'backup',
  'platform', 'publisher-names', 'traffic', 'domain-age', 'domain-rating', 'ads-txt-summary', 'niche-export', 'rdap-import'];

export function refreshArgs(argv) {
  const { values } = parseArgs({ args: argv, options: {
    job: { type: 'string' }, apply: { type: 'boolean', default: false },
    environment: { type: 'string', default: 'development' }, confirm: { type: 'string' }, site: { type: 'string' },
    'local-database': { type: 'string', default: defaultLocalDatabasePath },
    'state-directory': { type: 'string', default: join(homedir(), '.local/state/stack127/ad-networks') },
    concurrency: { type: 'string', default: '4' }, limit: { type: 'string', default: '500' },
    'time-budget-minutes': { type: 'string', default: '10' }, 'source-sqlite': { type: 'string' },
    'pace-ms': { type: 'string', default: '3000' },
    'sync-only': { type: 'boolean', default: false }, full: { type: 'boolean', default: false },
  } });
  if (!refreshJobs.includes(values.job)) throw new Error(`Choose --job ${refreshJobs.join('|')}`);
  if (!['development', 'production'].includes(values.environment)) throw new Error('Invalid environment');
  if (values.apply && values.environment === 'production' && values.confirm !== 'stack127-production') throw new Error('Production writes require --confirm stack127-production');
  for (const [key, max] of [['concurrency', 8], ['limit', 5000], ['time-budget-minutes', 45]]) {
    if (!/^[1-9]\d*$/.test(values[key]) || Number(values[key]) > max) throw new Error(`${key} must be 1 to ${max}`);
  }
  if (!/^\d+$/.test(values['pace-ms']) || +values['pace-ms'] < 3000 || +values['pace-ms'] > 60000) throw new Error('pace-ms must be 3000 to 60000');
  if (values.job === 'rdap-import' && !values['source-sqlite']) throw new Error('rdap-import needs --source-sqlite');
  return { ...values, 'local-database': resolve(values['local-database']), 'state-directory': resolve(values['state-directory']) };
}

const targetArgs = options => ['--environment', options.environment,
  ...(options.environment === 'production' ? ['--confirm', 'stack127-production'] : [])];

export function refreshCommand(options) {
  const state = options['state-directory'], local = ['--local-database', options['local-database']];
  if (options.job === 'sync') return { script: 'sync', args: ['--sqlite', options['local-database'],
    '--state-file', join(state, 'sync-state.sqlite'), ...targetArgs(options), '--apply', ...(options.full ? ['--full'] : [])] };
  if (options.job === 'snapshot') return { script: 'snapshot', args: [...targetArgs(options), '--apply'] };
  if (options.job === 'catalog') return { script: 'catalog', args: [...local, '--apply'] };
  if (options.job === 'backup') return { script: 'backup-local', args: [...local, '--backup-directory', join(state, 'backups'), '--keep', '7'] };
  if (options.job === 'rdap-import') return { script: 'merge-rdap', args: [...local, '--source-sqlite', options['source-sqlite'], '--apply'] };
  if (options.job === 'verification' || tierJobs.includes(options.job)) return { script: 'verify', args: [...local, '--store', 'local', '--apply',
    ...(options.job === 'verification' ? [] : ['--tier', options.job.slice('verification-'.length)]),
    '--concurrency', options.concurrency, '--limit', options.limit, '--time-budget-minutes', options['time-budget-minutes'],
    '--lease-minutes', '70', '--summary-file', join(state, `${options.job}.json`)] };
  // Seller files are read hourly by discovery-sellers; weekly discovery reads the rest.
  if (options.job === 'discovery') return { script: 'discover', args: [...local, '--apply', '--store', 'local',
    '--exclude-kind', 'sellers-json', '--state-file', join(state, 'discovery.json')] };
  if (options.job === 'discovery-sellers') return { script: 'discover', args: [...local, '--apply', '--store', 'local',
    '--kind', 'sellers-json', '--time-budget-minutes', options['time-budget-minutes'], '--failure-grace-hours', '24',
    '--state-file', join(state, 'discovery-sellers.json')],
    // A stuck download must not push the new-site checks that follow it into the checkout update window.
    deadlineMinutes: Number(options['time-budget-minutes']) + 5 };
  if (options.job === 'niche-export') return { script: 'niche-export', args: [...local, '--incremental', '--flush',
    '--run-directory', join(state, 'niche/input'), '--progress-file', join(state, 'niche-export.json')] };
  return { script: options.job, args: [...local, '--concurrency', options.concurrency, '--limit', options.limit,
    '--time-budget-minutes', options['time-budget-minutes'], '--progress-file', join(state, `${options.job}.json`),
    ...(options.job === 'domain-rating' ? ['--pace-ms', options['pace-ms'], '--ahrefs-state-file', ahrefsStateFile(options.environment)] : []),
    ...(options.job === 'traffic' ? ['--cache-directory', join(state, 'crux')] : []),
    ...(options.job === 'publisher-names' ? ['--refresh'] : [])] };
}

export function run(script, args, env, signal, deadlineMinutes = script === 'sync' ? 120 : 50) {
  return new Promise((resolveRun, reject) => {
    if (signal?.aborted) { reject(new Error('Heavy-job lock was lost')); return; }
    const child = spawn(process.execPath, ['--experimental-strip-types', join(root, 'scripts/ad-networks', `${script}.mjs`), ...args],
      { cwd: root, env, stdio: ['ignore', 'pipe', 'inherit'] });
    let output = '';
    child.stdout.on('data', chunk => { process.stdout.write(chunk); output = (output + chunk).slice(-262144); });
    let killTimer;
    const stop = () => { child.kill('SIGTERM'); killTimer ??= setTimeout(() => child.kill('SIGKILL'), 120000); };
    // A broken feed or child must not hold all later schedules forever.
    const deadline = setTimeout(stop, deadlineMinutes * 60000);
    signal?.addEventListener('abort', stop, { once: true });
    process.once('SIGINT', stop); process.once('SIGTERM', stop);
    const clean = () => { clearTimeout(deadline); clearTimeout(killTimer); signal?.removeEventListener('abort', stop); process.off('SIGINT', stop); process.off('SIGTERM', stop); };
    child.once('error', error => { clean(); reject(error); });
    child.once('close', (code, signal) => {
      clean();
      if (code === 0) resolveRun(lastJobResult(output));
      else if (script === 'sync' && code === 75) resolveRun({ ...lastJobResult(output), skipped: true });
      else reject(Object.assign(new Error(`${script} stopped: ${signal ?? code}`), { result: lastJobResult(output) }));
    });
  });
}

export function lastJobResult(output) {
  const lines = output.trim().split('\n'), result = {};
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].trim().startsWith('{')) continue;
    for (let j = i; j < lines.length; j++) {
      try { const value = JSON.parse(lines.slice(i, j + 1).join('\n')); Object.assign(result, value); i = j; break; }
      catch { /* A pretty-printed object may span several lines. */ }
    }
  }
  return result;
}

export function jobCounts(value) {
  const result = Object.fromEntries(Object.entries(value ?? {}).filter(([key, item]) => typeof item === 'number' || typeof item === 'boolean'
    || ['status', 'kind', 'scope'].includes(key) && typeof item === 'string'));
  if (value?.outcomes && typeof value.outcomes === 'object') result.outcomes = Object.fromEntries(Object.entries(value.outcomes).filter(([, count]) => typeof count === 'number'));
  return result;
}

export async function refresh(options, dependencies = {}) {
  const command = refreshCommand(options);
  const sync = refreshCommand({ ...options, job: 'sync' });
  const revalidation = { script: 'revalidate', args: [...targetArgs(options), '--apply', ...(options.site ? ['--site', options.site] : [])] };
  const collectOnly = collectOnlyJobs.includes(options.job);
  if (!options.apply) return { applied: false, environment: options.environment, collector: command,
    final_steps: collectOnly ? [] : [...(options.job === 'sync' ? [] : [sync]), revalidation], ...command };
  if (options.environment === 'production' && options.confirm !== 'stack127-production') throw new Error('Production confirmation missing');
  await mkdir(options['state-directory'], { recursive: true, mode: 0o700 });
  const execute = dependencies.run ?? run;
  const env = { ...process.env, UV_THREADPOOL_SIZE: '8', AD_NETWORK_DB_PATH: options['local-database'],
    AD_NETWORK_FETCH_THROTTLE_DB: join(options['state-directory'], 'fetch-throttle.sqlite') };
  const publication = { synced: false, revalidated: false, counts: {} };
  const publish = async () => {
    const synced = await execute(sync.script, sync.args, env);
    if (synced?.skipped) return synced;
    publication.synced = true; publication.counts.sync = jobCounts(synced);
    // sync.mjs has closed its session before the cache credential is read.
    const revalidated = await execute(revalidation.script, revalidation.args, env);
    publication.revalidated = true; publication.counts.revalidation = jobCounts(revalidated);
    return { sync: jobCounts(synced), revalidation: jobCounts(revalidated) };
  };
  try {
    let collectorError, collector;
    // The sync already captures daily counts. All remaining collectors use
    // only SQLite and HTTP, with no production session or advisory lock held.
    if (!options['sync-only'] && !['sync', 'snapshot'].includes(options.job)) {
      try { collector = await execute(command.script, command.args, env, undefined, command.deadlineMinutes); }
      catch (error) { collectorError = error; collector = error.result; }
      publication.counts.collector = jobCounts(collector);
    }
    if (collectOnly) {
      if (collectorError) throw collectorError;
      await (dependencies.alert ?? jobAlert)(options, false);
      return { applied: true, environment: options.environment, job: options.job, synced: false,
        publishedBy: 'hourly sync job', counts: { collector: jobCounts(collector) } };
    }
    const published = await publish();
    if (collectorError) throw collectorError;
    if (published.skipped) return { ...published, job: options.job, ...publication };
    await (dependencies.alert ?? jobAlert)(options, false);
    return { applied: true, environment: options.environment, job: options.job, synced: true, revalidated: true,
      counts: { collector: jobCounts(collector), ...published } };
  } catch (error) {
    error.jobResult = { job: options.job, ...publication };
    try { await (dependencies.alert ?? jobAlert)(options, true); } catch (alertError) { console.error(`Alert failed: ${safeError(alertError)}`); }
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { const result = await refresh(refreshArgs(process.argv.slice(2))); console.log(JSON.stringify(result)); if (result.skipped) process.exitCode = 75; }
  catch (error) { console.error(safeError(error)); process.exitCode = 1; }
}
