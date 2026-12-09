import { isStorageError } from './storage-errors.mjs';

const lastHealthyAt = entry => Date.parse(entry?.healthyAt ?? entry?.completedAt ?? '') || 0;
const lastAttemptAt = entry => Date.parse(entry?.attemptedAt ?? '') || lastHealthyAt(entry);

// Sources with the oldest read attempt first; never-attempted sources lead.
// Ties keep the given order. A run that hits its time budget then continues
// where the last one stopped, so every source is attempted within about
// (sources / sources per run) runs, however slow any one source is. The
// attempt is saved before the read starts, so a read that hangs until the
// run is killed still moves that source to the back.
export function sourcesByOldestAttempt(sources, state) {
  return sources.map((source, index) => ({ source, index, at: lastAttemptAt(state[source.key]) }))
    .sort((a, b) => a.at - b.at || a.index - b.index).map(row => row.source);
}

// One isolated upstream failure is a warning. A persistent failure must stay red.
// Storage failures are never downgraded to upstream warnings.
// With graceMs, a source turns red once it has gone that long without a
// healthy read (a full read or a 304), whether it failed or was not reached in
// this run, so an hourly run rides out a short outage but never hides a stale feed.
// With a deadline, sources are taken oldest attempt first, and sources not
// started in time wait for the next run.
export async function runDiscoverySources({ sources, state, processSource, saveSuccess, saveFailure,
  saveAttempt = async () => {}, deadline = null, graceMs = 0, now = Date.now, log = console.log, warn = console.error }) {
  let failures = 0, attempted = 0, repeated = false;
  const stale = entry => graceMs > 0 && now() - lastHealthyAt(entry) > graceMs;
  for (const source of deadline == null ? sources : sourcesByOldestAttempt(sources, state)) {
    if (deadline != null && now() >= deadline) {
      const overdue = stale(state[source.key]);
      repeated ||= overdue;
      log(JSON.stringify({ source: source.key, status: 'deferred', reason: 'time_budget', overdue }));
      if (overdue) warn(`ERROR: discovery source ${source.key} has had no healthy read for over ${Math.round(graceMs / 3_600_000)} hours and was not reached in this run's time budget`);
      continue;
    }
    attempted++;
    const previous = state[source.key];
    const attemptedAt = new Date(now()).toISOString();
    state[source.key] = { ...previous, attemptedAt };
    await saveAttempt(source, state[source.key]);
    let result;
    try {
      result = await processSource(source);
    } catch (error) {
      if (isStorageError(error)) throw error;
      failures++;
      const consecutive = graceMs ? stale(previous) : previous?.lastStatus === 'failed';
      repeated ||= consecutive;
      state[source.key] = { ...previous, url: source.url, lastStatus: 'failed', lastError: error.message, attemptedAt };
      await saveFailure(source, error, state[source.key]);
      warn(JSON.stringify({ source: source.key, status: 'failed', error: error.message, consecutiveFailure: consecutive }));
      warn(`${consecutive ? 'ERROR' : 'WARNING'}: discovery source ${source.key} failed${consecutive ? (graceMs ? ` with no healthy read for over ${Math.round(graceMs / 3_600_000)} hours` : ' on consecutive runs') : ' once; retry next run'}: ${error.message}`);
      continue;
    }
    state[source.key] = { ...state[source.key], lastStatus: 'complete', lastError: null, healthyAt: new Date(now()).toISOString(), attemptedAt };
    await saveSuccess(source, state[source.key]);
    log(JSON.stringify(result));
  }
  const allFailed = attempted > 0 && failures === attempted;
  if (allFailed) warn(`${graceMs ? 'WARNING' : 'ERROR'}: every discovery source failed; no source completed`);
  return (allFailed && !graceMs) || repeated ? 1 : 0;
}
