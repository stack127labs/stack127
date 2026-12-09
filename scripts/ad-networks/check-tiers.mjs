// Check tiers decide how often a publisher site is re-checked. Each tier has
// its own runner and limit, so one tier can never starve another.
//
// new       never checked, or newly added to or removed from a seller file
// followup  a previously found network was missing; recheck in 2 days
// hot       listed; ads.txt changed at the last check (or first listed check)
// warm      listed; ads.txt unchanged once
// cold      listed; ads.txt unchanged twice or more
// frozen    never listed with any network
//
// Site size, traffic and Domain Rating never choose a tier.

const DAY = 86_400_000;
const HOUR = 3_600_000;

export const CHECK_TIERS = ['new', 'followup', 'hot', 'warm', 'cold', 'frozen'];
// Each runner owns these tiers. The new runner also owns miss follow-ups.
export const RUNNER_TIERS = { new: ['new', 'followup'], hot: ['hot'], warm: ['warm'], cold: ['cold'], frozen: ['frozen'] };
export const TIER_INTERVAL_DAYS = { followup: 2, hot: 7, warm: 14, cold: 30, frozen: 90 };
// A listed site never waits longer than this for its next check attempt.
export const LISTED_MAX_DAYS = 30;
const LISTED_TIERS = new Set(['followup', 'hot', 'warm', 'cold']);
const COLDER = { hot: 'warm', warm: 'cold', cold: 'cold' };
const RETRY_HOURS = [6, 24, 72, 168];
// Answers about the site itself, not passing network or server trouble.
const FIXED_RETRY_DAYS = { robots_blocked: 7, invalid_ads_txt: 14, invalid_domain: 365 };
const DEFINITIVE = new Set(['invalid_ads_txt', 'invalid_domain']);

// The ads.txt state is unchanged when the server said 304, when the file hash
// matches the previous check, or when there was still no file.
export function adsTxtUnchanged(previous, result) {
  if (result.outcome === 'not_modified') return true;
  if (result.sha256 && previous.ads_txt_hash) return result.sha256 === previous.ads_txt_hash;
  return result.outcome === 'no_ads_txt' && previous.last_check_outcome === 'no_ads_txt';
}

// The tier after one saved check. `conclusive` is a successful check with no
// inconclusive network. `everListed` and `followupPending` describe the
// relationships after this check was saved, so a partial check that saved a
// new confirmation or a miss still moves the site. `homepageBound` means a
// confirmed network needs homepage evidence at least every 30 days; such a
// site stops at WARM so a single failed homepage fetch cannot let that
// confirmation expire.
export function tierAfterCheck({ previousTier, outcome, conclusive, changed, everListed, followupPending, homepageBound = false }) {
  const previous = CHECK_TIERS.includes(previousTier) ? previousTier : 'new';
  if (followupPending) return { tier: 'followup', reason: 'network_missing' };
  if (!conclusive) {
    if (DEFINITIVE.has(outcome) && !everListed) return { tier: 'frozen', reason: `never_listed:${outcome}` };
    if (everListed && previous === 'frozen') return { tier: 'hot', reason: 'newly_listed' };
    return { tier: previous, reason: `retry:${outcome}` };
  }
  if (!everListed) return { tier: 'frozen', reason: 'never_listed' };
  if (previous === 'new') return { tier: 'hot', reason: 'first_listed_check' };
  if (previous === 'frozen') return { tier: 'hot', reason: 'newly_listed' };
  if (previous === 'followup') return { tier: 'hot', reason: 'followup_resolved' };
  if (changed) return { tier: 'hot', reason: 'ads_txt_changed' };
  if (homepageBound && previous !== 'hot') return { tier: 'warm', reason: 'ads_txt_unchanged_homepage_evidence' };
  return { tier: COLDER[previous], reason: 'ads_txt_unchanged' };
}

// When the site is due again. Temporary errors keep the 6h/24h/72h/7d backoff,
// then fall back to the tier's normal interval. A site that was ever listed
// never waits longer than 30 days, whatever its tier, and a pending follow-up
// never waits longer than 2 days.
export function tierNextCheckAt({ tier, outcome, conclusive, failures = 0, checkedAt, everListed = LISTED_TIERS.has(tier) }) {
  const at = new Date(checkedAt).getTime();
  let delay;
  if (conclusive) delay = TIER_INTERVAL_DAYS[tier] * DAY;
  else if (FIXED_RETRY_DAYS[outcome]) delay = Math.max(FIXED_RETRY_DAYS[outcome], tier === 'frozen' ? TIER_INTERVAL_DAYS.frozen : 0) * DAY;
  else {
    const step = Math.max(0, failures - 1);
    delay = step < RETRY_HOURS.length || tier === 'new'
      ? RETRY_HOURS[Math.min(step, RETRY_HOURS.length - 1)] * HOUR
      : Math.max(RETRY_HOURS.at(-1) * HOUR, TIER_INTERVAL_DAYS[tier] * DAY);
  }
  if (tier === 'followup') delay = Math.min(delay, TIER_INTERVAL_DAYS.followup * DAY);
  if (everListed || LISTED_TIERS.has(tier)) delay = Math.min(delay, LISTED_MAX_DAYS * DAY);
  return new Date(at + delay);
}

// Shared by the one-time migration, its read-only preview and the schedule
// reconciliation. They match the relationship checks in saveLocalVerification.
const everListedSql = `exists (select 1 from relationships r where r.publisher_id = p.id
  and (r.status in ('confirmed','stale') or r.first_confirmed_at is not null))`;
const followupSql = `exists (select 1 from relationships r where r.publisher_id = p.id
  and r.status in ('confirmed','stale') and r.consecutive_misses > 0)`;
export const migrationTierSql = `case
  when p.last_check_outcome is null then 'new'
  when ${followupSql} then 'followup'
  when not ${everListedSql} then 'frozen'
  when p.last_successful_check_at >= :hotSince then 'hot'
  else 'warm' end`;

export function migrationParameters(now = new Date()) {
  return { hotSince: new Date(now.getTime() - 7 * DAY).toISOString() };
}

// The latest allowed next check: this many days after the last check attempt.
// An overdue row keeps its past date, so it stays due now and keeps its place.
const capAfterLastAttempt = days => `strftime('%Y-%m-%dT%H:%M:%fZ', p.last_checked_at, '+${days} days')`;
const scheduleCaps = [
  { name: 'followup', days: TIER_INTERVAL_DAYS.followup, scope: followupSql },
  { name: 'listed', days: LISTED_MAX_DAYS, scope: everListedSql },
];

// next_check_at as the caps below would leave it; used by the read-only preview.
export const cappedNextCheckSql = `case
  when p.next_check_at is not null and p.last_checked_at is not null
    and p.next_check_at > ${capAfterLastAttempt(TIER_INTERVAL_DAYS.followup)} and ${followupSql}
    then ${capAfterLastAttempt(TIER_INTERVAL_DAYS.followup)}
  when p.next_check_at is not null and p.last_checked_at is not null
    and p.next_check_at > ${capAfterLastAttempt(LISTED_MAX_DAYS)} and ${everListedSql}
    then ${capAfterLastAttempt(LISTED_MAX_DAYS)}
  else p.next_check_at end`;

// Re-applies the timing promises to every stored row: a pending follow-up is
// due within 2 days of its last check attempt, and a site that was ever listed
// within 30 days, whatever its tier. A null (due now) or earlier date is kept.
// Rows written by this code already meet both caps, so a normal open only
// reads. It repairs dates written by older code, for example during a rollback,
// and is safe to run any number of times.
export function reconcileCheckSchedules(database) {
  const fixed = {};
  for (const { name, days, scope } of scheduleCaps) {
    const where = `p.next_check_at is not null and p.last_checked_at is not null
      and p.next_check_at > ${capAfterLastAttempt(days)} and ${scope}`;
    if (!database.prepare(`select 1 from publishers p where ${where} limit 1`).get()) { fixed[name] = 0; continue; }
    fixed[name] = Number(database.prepare(`update publishers as p set next_check_at = ${capAfterLastAttempt(days)}
      where ${where}`).run().changes);
  }
  return fixed;
}

// One transaction: classify every publisher, cap listed waits at 30 days and
// follow-ups at 2 days from the last check attempt, and mark seller entries
// that were already missing at their source's last complete read. Repeat runs
// do nothing.
export function migrateCheckTiers(database, now = new Date()) {
  if (database.prepare("select value from schema_meta where key = 'check_tiers_version'").get()?.value === '1') return null;
  const at = now.toISOString();
  database.exec('begin immediate');
  try {
    if (database.prepare("select value from schema_meta where key = 'check_tiers_version'").get()?.value === '1') {
      database.exec('commit');
      return null;
    }
    database.prepare(`update publishers as p set check_tier = ${migrationTierSql},
      tier_updated_at = :at`).run({ ...migrationParameters(now), at });
    database.prepare("update publishers set tier_reason = 'migration:' || check_tier").run();
    reconcileCheckSchedules(database);
    // Only entries absent from a seller file's last complete read are already
    // gone. Live entries in that read share its exact completed_at timestamp,
    // which a later failed read keeps.
    const removed = database.prepare(`update publisher_sources as s set removed_at = s.last_seen_at
      where s.removed_at is null and s.source_key like 'sellers-json:%'
        and s.last_seen_at < (select st.completed_at from source_state st where st.source_key = s.source_key)`).run().changes;
    database.prepare("insert or replace into schema_meta (key, value) values ('check_tiers_version', '1')").run();
    database.prepare("insert or replace into schema_meta (key, value) values ('check_tiers_migrated_at', ?)").run(at);
    database.exec('commit');
    return { migratedAt: at, sellerEntriesAlreadyRemoved: Number(removed) };
  } catch (error) {
    database.exec('rollback');
    throw error;
  }
}

// Totals, due now, and overdue by more than a week, for each tier.
export function tierCounts(database, now = new Date()) {
  const at = now.toISOString(), week = new Date(now.getTime() - 7 * DAY).toISOString();
  return Object.fromEntries(CHECK_TIERS.map(tier => [tier, database.prepare(`select count(*) total,
      coalesce(sum(next_check_at is null or next_check_at <= ?), 0) due,
      coalesce(sum(next_check_at < ?), 0) overdue_week
    from publishers where check_tier = ?`).get(at, week, tier)]).map(([tier, row]) =>
    [tier, { total: Number(row.total), due: Number(row.due), overdueWeek: Number(row.overdue_week) }]));
}
