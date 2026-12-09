import { isStorageError } from './storage-errors.mjs';

// One isolated upstream failure is a warning. A persistent failure must stay red.
// Storage failures are never downgraded to upstream warnings.
// With graceMs, a source only turns red once it has gone that long without a
// healthy read (a full read or a 304), so an hourly run rides out a short outage.
// With a deadline, sources not started in time wait for the next run.
export async function runDiscoverySources({ sources, state, processSource, saveSuccess, saveFailure,
  deadline = null, graceMs = 0, now = Date.now, log = console.log, warn = console.error }) {
  let failures = 0, attempted = 0, repeated = false;
  for (const source of sources) {
    if (deadline != null && now() >= deadline) {
      log(JSON.stringify({ source: source.key, status: 'deferred', reason: 'time_budget' }));
      continue;
    }
    attempted++;
    const previous = state[source.key];
    let result;
    try {
      result = await processSource(source);
    } catch (error) {
      if (isStorageError(error)) throw error;
      failures++;
      const lastHealthy = Date.parse(previous?.healthyAt ?? previous?.completedAt ?? '') || 0;
      const consecutive = previous?.lastStatus === 'failed' && (!graceMs || now() - lastHealthy > graceMs);
      repeated ||= consecutive;
      state[source.key] = { ...previous, url: source.url, lastStatus: 'failed', lastError: error.message };
      await saveFailure(source, error, state[source.key]);
      warn(JSON.stringify({ source: source.key, status: 'failed', error: error.message, consecutiveFailure: consecutive }));
      warn(`${consecutive ? 'ERROR' : 'WARNING'}: discovery source ${source.key} failed${consecutive ? ' on consecutive runs' : ' once; retry next run'}: ${error.message}`);
      continue;
    }
    state[source.key] = { ...state[source.key], lastStatus: 'complete', lastError: null, healthyAt: new Date(now()).toISOString() };
    await saveSuccess(source, state[source.key]);
    log(JSON.stringify(result));
  }
  const allFailed = attempted > 0 && failures === attempted;
  if (allFailed) warn(`${graceMs ? 'WARNING' : 'ERROR'}: every discovery source failed; no source completed`);
  return (allFailed && !graceMs) || repeated ? 1 : 0;
}
