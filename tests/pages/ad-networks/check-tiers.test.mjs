import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { openLocalDatabase } from '../../../scripts/ad-networks/local-db.mjs';
import { claimLocalPublishers, saveLocalVerification } from '../../../scripts/ad-networks/local-verifier-store.mjs';
import { createLocalDiscoveryStore } from '../../../scripts/ad-networks/local-discovery-store.mjs';
import { FOLLOWUP_FAILURE_LIMIT, migrateCheckTiers, reconcileCheckSchedules, tierAfterCheck, tierCounts, tierNextCheckAt } from '../../../scripts/ad-networks/check-tiers.mjs';

const DAY = 86_400_000;
const days = (from, to) => (Date.parse(to) - Date.parse(from)) / DAY;

function store(t) {
  const directory = mkdtempSync(join(tmpdir(), 'ad-tiers-'));
  const db = openLocalDatabase(join(directory, 'store.sqlite'));
  t.after(() => { db.close(); rmSync(directory, { recursive: true, force: true }); });
  const [network, other] = db.prepare('select id from ad_networks order by id limit 2').all().map(row => row.id);
  let next = 1;
  const add = (fields = {}) => {
    const id = next++, at = '2026-12-01T00:00:00.000Z';
    db.prepare(`insert into publishers(id,normalized_domain,display_domain,first_seen_at,last_discovered_at,created_at,updated_at)
      values(?,?,?,?,?,?,?)`).run(id, `site${id}.example`, `site${id}.example`, at, at, at, at);
    const columns = Object.keys(fields);
    if (columns.length) db.prepare(`update publishers set ${columns.map(column => `${column}=?`).join(',')} where id=?`)
      .run(...Object.values(fields), id);
    return id;
  };
  const row = id => db.prepare('select * from publishers where id=?').get(id);
  const match = { networkId: network, status: 'confirmed', relationshipType: 'active_network_use',
    verificationMethod: 'ads_txt_manager_domain', evidence: { matched_signal: 'x' } };
  const check = (id, checkedAt, fields = {}) => saveLocalVerification(db, { id, consecutive_failures: row(id).consecutive_failures },
    { outcome: 'matched', checkedAt, evidence: {}, sha256: 'a', matches: { confirmed: [match], review: [] }, ...fields });
  return { db, add, row, check, network, other };
}

test('tier rules: unchanged moves colder, changed or first listed check goes HOT, never listed is FROZEN', () => {
  const base = { conclusive: true, outcome: 'matched', everListed: true, followupPending: false, changed: false };
  assert.equal(tierAfterCheck({ ...base, previousTier: 'hot' }).tier, 'warm');
  assert.equal(tierAfterCheck({ ...base, previousTier: 'warm' }).tier, 'cold');
  assert.equal(tierAfterCheck({ ...base, previousTier: 'cold' }).tier, 'cold');
  // A homepage-confirmed network needs fresh page evidence every 30 days, so it stops at WARM.
  assert.equal(tierAfterCheck({ ...base, previousTier: 'warm', homepageBound: true }).tier, 'warm');
  assert.equal(tierAfterCheck({ ...base, previousTier: 'cold', homepageBound: true }).tier, 'warm');
  assert.equal(tierAfterCheck({ ...base, previousTier: 'hot', homepageBound: true }).tier, 'warm');
  for (const previousTier of ['warm', 'cold']) assert.equal(tierAfterCheck({ ...base, previousTier, changed: true }).tier, 'hot');
  for (const previousTier of ['new', 'frozen', 'followup', null]) assert.equal(tierAfterCheck({ ...base, previousTier }).tier, 'hot');
  assert.equal(tierAfterCheck({ ...base, previousTier: 'new', everListed: false }).tier, 'frozen');
  assert.equal(tierAfterCheck({ ...base, previousTier: 'hot', followupPending: true }).tier, 'followup');
  // Definitive answers about a never-listed site freeze it; passing errors keep the tier.
  assert.equal(tierAfterCheck({ ...base, conclusive: false, outcome: 'invalid_ads_txt', previousTier: 'new', everListed: false }).tier, 'frozen');
  assert.equal(tierAfterCheck({ ...base, conclusive: false, outcome: 'temporary_error', previousTier: 'cold' }).tier, 'cold');
});

test('a listed site never waits more than 30 days; errors back off, then fall back to the tier interval', () => {
  const at = '2026-12-01T00:00:00.000Z';
  const wait = fields => days(at, tierNextCheckAt({ checkedAt: at, conclusive: false, ...fields }).toISOString());
  assert.deepEqual([1, 2, 3, 4].map(failures => wait({ tier: 'hot', outcome: 'temporary_error', failures })), [0.25, 1, 3, 7]);
  assert.equal(wait({ tier: 'cold', outcome: 'temporary_error', failures: 6 }), 30);
  assert.equal(wait({ tier: 'warm', outcome: 'temporary_error', failures: 6 }), 14);
  assert.equal(wait({ tier: 'frozen', outcome: 'temporary_error', failures: 6 }), 90);
  assert.equal(wait({ tier: 'followup', outcome: 'temporary_error', failures: 3 }), 2);
  for (const tier of ['hot', 'warm', 'cold', 'followup']) assert.ok(wait({ tier, outcome: 'invalid_domain', failures: 1 }) <= 30);
  assert.equal(wait({ tier: 'frozen', outcome: 'invalid_ads_txt', failures: 1 }), 90);
  assert.equal(days(at, tierNextCheckAt({ checkedAt: at, conclusive: true, tier: 'cold' }).toISOString()), 30);
});

test('saved checks walk HOT to WARM to COLD while ads.txt is unchanged and return to HOT when it changes', t => {
  const { add, row, check, network } = store(t);
  const id = add();
  const steps = [['2026-12-01T00:00:00.000Z', 'a', 'hot', 7], ['2026-12-08T00:00:00.000Z', 'a', 'warm', 14],
    ['2026-12-22T00:00:00.000Z', 'a', 'cold', 30], ['2027-01-21T00:00:00.000Z', 'a', 'cold', 30],
    ['2027-02-20T00:00:00.000Z', 'b', 'hot', 7]];
  for (const [checkedAt, sha256, tier, interval] of steps) {
    check(id, checkedAt, { sha256 });
    assert.equal(row(id).check_tier, tier, checkedAt);
    assert.equal(days(checkedAt, row(id).next_check_at), interval);
  }
  // A 304 counts as unchanged.
  check(id, '2027-02-27T00:00:00.000Z', { outcome: 'not_modified', sha256: undefined, matches: undefined, unchangedNetworkIds: [network] });
  assert.equal(row(id).check_tier, 'warm');
});

test('a never-listed site is FROZEN for 90 days; a listed site hitting invalid_domain still returns within 30 days', t => {
  const { add, row, check } = store(t);
  const never = add();
  check(never, '2026-12-01T00:00:00.000Z', { outcome: 'no_match', matches: { confirmed: [], review: [] } });
  assert.equal(row(never).check_tier, 'frozen');
  assert.equal(days('2026-12-01T00:00:00.000Z', row(never).next_check_at), 90);
  const listed = add();
  check(listed, '2026-12-01T00:00:00.000Z');
  check(listed, '2026-12-08T00:00:00.000Z');
  check(listed, '2026-12-22T00:00:00.000Z', { outcome: 'invalid_domain', matches: undefined, sha256: undefined });
  assert.equal(row(listed).check_tier, 'warm');
  assert.ok(days('2026-12-22T00:00:00.000Z', row(listed).next_check_at) <= 30);
});

test('a missing network is rechecked every 2 days until it returns or ends, then the site is HOT', t => {
  const { db, add, row, check } = store(t);
  const id = add();
  check(id, '2026-12-01T00:00:00.000Z');
  const miss = { outcome: 'no_match', sha256: 'b', matches: { confirmed: [], review: [] } };
  let at = '2026-12-08T00:00:00.000Z';
  const statuses = [];
  for (;;) {
    check(id, at, miss);
    const relationship = db.prepare('select * from relationships where publisher_id=?').get(id);
    statuses.push(relationship.status);
    if (relationship.status === 'ended') break;
    assert.equal(row(id).check_tier, 'followup');
    assert.equal(days(at, row(id).next_check_at), 2);
    at = row(id).next_check_at;
    assert.ok(statuses.length < 10);
  }
  assert.deepEqual(statuses, ['confirmed', 'stale', 'stale', 'stale', 'ended']);
  assert.equal(row(id).check_tier, 'hot');
  // A network that comes back during follow-up also ends the follow-up.
  const back = add();
  check(back, '2026-12-01T00:00:00.000Z');
  check(back, '2026-12-08T00:00:00.000Z', miss);
  check(back, '2026-12-10T00:00:00.000Z');
  assert.equal(row(back).check_tier, 'hot');
});

test('each runner claims only its own tier, so a large overdue tier cannot starve another', t => {
  const { db, add } = store(t);
  const old = '2026-01-01T00:00:00.000Z', recent = new Date(Date.now() - 60_000).toISOString();
  for (let index = 0; index < 20; index++) add({ check_tier: 'warm', next_check_at: old, verification_priority: 100, last_check_outcome: 'matched' });
  const hot = add({ check_tier: 'hot', next_check_at: recent, verification_priority: 10, last_check_outcome: 'matched' });
  const frozen = add({ check_tier: 'frozen', next_check_at: recent, last_check_outcome: 'no_match' });
  add({ check_tier: 'cold', next_check_at: new Date(Date.now() + DAY).toISOString(), last_check_outcome: 'matched' });
  assert.deepEqual(claimLocalPublishers(db, { limit: 5, leaseMinutes: 10, tier: 'hot' }).map(row => row.id), [hot]);
  assert.deepEqual(claimLocalPublishers(db, { limit: 5, leaseMinutes: 10, tier: 'frozen' }).map(row => row.id), [frozen]);
  assert.equal(claimLocalPublishers(db, { limit: 5, leaseMinutes: 10, tier: 'cold' }).length, 0);
  const warm = claimLocalPublishers(db, { limit: 50, leaseMinutes: 10, tier: 'warm' });
  assert.equal(warm.length, 20);
  assert.ok(warm.every(row => row.check_tier === 'warm'));
});

test('the new runner takes new sites first but keeps half of each batch for follow-ups', t => {
  const { db, add } = store(t);
  const due = new Date(Date.now() - 60_000).toISOString();
  const fresh = Array.from({ length: 10 }, () => add({ check_tier: 'new', next_check_at: due }));
  const followups = Array.from({ length: 3 }, () => add({ check_tier: 'followup', next_check_at: due, last_check_outcome: 'no_match' }));
  add({ check_tier: 'hot', next_check_at: due, last_check_outcome: 'matched' });
  const first = claimLocalPublishers(db, { limit: 4, leaseMinutes: 10, tier: 'new' }).map(row => row.id);
  assert.deepEqual(first, [fresh[0], followups[0], fresh[1], followups[1]]);
  const rest = claimLocalPublishers(db, { limit: 20, leaseMinutes: 10, tier: 'new' }).map(row => row.id);
  assert.deepEqual(rest.sort((a, b) => a - b), [...fresh.slice(2), ...followups.slice(2)]);
});

test('a domain added to or removed from a seller file goes to NEW; unchanged entries are not touched', t => {
  const { db, add, row } = store(t);
  const discovery = createLocalDiscoveryStore(db);
  const source = { key: 'sellers-json:dokira', kind: 'sellers-json', url: 'https://dokira.example/sellers.json', verificationPriority: 80 };
  const stays = add({ check_tier: 'cold', next_check_at: '2027-01-01T00:00:00.000Z', last_check_outcome: 'matched' });
  const leaves = add({ check_tier: 'warm', next_check_at: '2027-01-01T00:00:00.000Z', last_check_outcome: 'matched' });
  const frozen = add({ check_tier: 'frozen', next_check_at: '2027-02-01T00:00:00.000Z', last_check_outcome: 'no_match' });
  const domains = ids => new Map(ids.map(id => [`site${id}.example`, `site${id}.example`]));
  assert.deepEqual(discovery.applySellerSnapshot(source, domains([stays, leaves]), '2026-12-01T00:00:00.000Z'),
    { added: 2, removed: 0, newDomains: 0, newSightings: 2 });
  for (const id of [stays, leaves]) db.prepare("update publishers set check_tier='cold', next_check_at='2027-01-01T00:00:00.000Z' where id=?").run(id);
  const before = row(stays);
  const changes = domains([stays, frozen]);
  changes.set('brand-new.example', 'Brand-New.example');
  const stats = discovery.applySellerSnapshot(source, changes, '2026-12-09T10:00:00.000Z');
  assert.deepEqual(stats, { added: 2, removed: 1, newDomains: 1, newSightings: 1 });
  assert.deepEqual(row(stays), before);
  const leaving = row(leaves), joining = row(frozen);
  assert.equal(leaving.check_tier, 'new'); assert.equal(leaving.tier_reason, 'seller_removed:dokira');
  assert.equal(leaving.next_check_at, '2026-12-09T10:00:00.000Z');
  assert.equal(joining.check_tier, 'new'); assert.equal(joining.tier_reason, 'source_added:dokira');
  const created = db.prepare("select * from publishers where normalized_domain='brand-new.example'").get();
  assert.equal(created.check_tier, 'new');
  assert.equal(db.prepare('select removed_at from publisher_sources where publisher_id=?').get(leaves).removed_at, '2026-12-09T10:00:00.000Z');
  // Returning to the file clears the removal and counts as a new addition.
  db.prepare("update publishers set check_tier='hot' where id=?").run(leaves);
  const back = discovery.applySellerSnapshot(source, domains([stays, frozen, leaves]).set('brand-new.example', 'x'), '2026-12-09T11:00:00.000Z');
  assert.deepEqual(back, { added: 1, removed: 0, newDomains: 0, newSightings: 1 });
  assert.equal(row(leaves).check_tier, 'new');
  assert.equal(db.prepare('select removed_at from publisher_sources where publisher_id=?').get(leaves).removed_at, null);
});

test('the one-time migration sorts every publisher, caps listed waits, baselines old seller removals, and runs once', t => {
  const directory = mkdtempSync(join(tmpdir(), 'ad-tiers-migrate-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const path = join(directory, 'store.sqlite');
  const db = openLocalDatabase(path);
  const network = db.prepare('select id from ad_networks order by id limit 1').get().id;
  const now = new Date('2026-12-09T00:00:00.000Z');
  const at = '2026-12-01T00:00:00.000Z', stale = '2026-11-01T00:00:00.000Z';
  const rows = [
    ['never-checked', null, null, null, '2026-12-01T00:00:00.000Z'],
    ['recent-listed', 'matched', '2026-12-05T00:00:00.000Z', 'confirmed', '2026-12-12T00:00:00.000Z'],
    ['old-listed', 'matched', stale, 'confirmed', '2027-12-01T00:00:00.000Z'],
    ['ended-only', 'no_match', stale, 'ended', '2027-01-01T00:00:00.000Z'],
    ['missing', 'no_match', '2026-12-05T00:00:00.000Z', 'stale-miss', '2027-01-01T00:00:00.000Z'],
    ['never-listed', 'no_match', stale, null, '2027-01-30T00:00:00.000Z'],
    ['listed-due-now', 'matched', stale, 'confirmed', null],
  ];
  rows.forEach(([name, outcome, checked, relationship, next], index) => {
    const id = index + 1;
    db.prepare(`insert into publishers(id,normalized_domain,display_domain,first_seen_at,last_discovered_at,created_at,updated_at,
      last_check_outcome,last_checked_at,last_successful_check_at,next_check_at) values(?,?,?,?,?,?,?,?,?,?,?)`)
      .run(id, `${name}.example`, `${name}.example`, at, at, at, at, outcome, checked, checked, next);
    if (relationship) db.prepare(`insert into relationships(ad_network_id,publisher_id,status,relationship_type,first_confirmed_at,
      consecutive_misses,created_at,updated_at) values(?,?,?,'active_network_use',?,?,?,?)`)
      .run(network, id, relationship === 'stale-miss' ? 'stale' : relationship, at, relationship === 'stale-miss' ? 2 : 0, at, at);
    db.prepare('insert into publisher_sources(publisher_id,source_key,first_seen_at,last_seen_at) values(?,?,?,?)')
      .run(id, 'sellers-json:dokira', at, index === 0 ? stale : at);
  });
  db.prepare(`insert into source_state(source_key,source_url,candidate_count,completed_at,last_status)
    values('sellers-json:dokira','https://dokira.example/sellers.json',5,?, 'complete')`).run(at);
  db.prepare("delete from schema_meta where key in ('check_tiers_version','check_tiers_migrated_at')").run();
  db.prepare("update publisher_sources set removed_at = null").run();
  assert.equal(migrateCheckTiers(db, now).sellerEntriesAlreadyRemoved, 1);
  const tiers = Object.fromEntries(db.prepare('select normalized_domain d, check_tier, next_check_at from publishers').all()
    .map(row => [row.d.replace('.example', ''), [row.check_tier, row.next_check_at]]));
  assert.deepEqual(tiers, {
    'never-checked': ['new', '2026-12-01T00:00:00.000Z'],
    'recent-listed': ['hot', '2026-12-12T00:00:00.000Z'],
    // Capped 30 days after the last attempt (Nov 1), not after the migration: due now.
    'old-listed': ['warm', '2026-12-01T00:00:00.000Z'],
    'ended-only': ['warm', '2026-12-01T00:00:00.000Z'],
    // Two days after the check that recorded the miss.
    missing: ['followup', '2026-12-07T00:00:00.000Z'],
    'never-listed': ['frozen', '2027-01-30T00:00:00.000Z'],
    // Null means due now and stays that way.
    'listed-due-now': ['warm', null],
  });
  db.prepare("update publishers set check_tier='cold' where id=2").run();
  assert.equal(migrateCheckTiers(db, now), null);
  db.close();
  const reopened = openLocalDatabase(path);
  assert.equal(reopened.prepare('select check_tier from publishers where id=2').get().check_tier, 'cold');
  reopened.close();
  // A store from before tiers gets the columns and the migration on first open.
  const legacy = new DatabaseSync(join(directory, 'legacy.sqlite'));
  legacy.exec(`create table publishers(id integer primary key, normalized_domain text not null unique, display_domain text not null,
    first_seen_at text not null, last_discovered_at text not null, last_checked_at text, check_status text not null default 'unverified',
    next_check_at text, lease_until text, verification_priority integer not null default 80, check_attempt_count integer not null default 0,
    consecutive_failures integer not null default 0, last_check_outcome text, last_check_evidence text not null default '{}',
    last_successful_check_at text, ads_txt_hash text, ads_txt_etag text, ads_txt_last_modified text, created_at text not null, updated_at text not null);
    insert into publishers(normalized_domain,display_domain,first_seen_at,last_discovered_at,created_at,updated_at,last_check_outcome)
    values('legacy.example','legacy.example','x','x','x','x','no_match');`);
  legacy.close();
  const upgraded = openLocalDatabase(join(directory, 'legacy.sqlite'));
  assert.equal(upgraded.prepare('select check_tier from publishers').get().check_tier, 'frozen');
  upgraded.close();
});

test('a partial check still applies relationship changes: newly listed leaves FROZEN, a miss gets its 2-day follow-up', t => {
  const { db, add, row, check, network, other } = store(t);
  const inconclusive = { inconclusiveNetworkIds: [other] };
  // Confirmed now, another network unknown, after many failures: HOT within 30 days, not FROZEN for 90.
  const frozen = add({ check_tier: 'frozen', last_check_outcome: 'no_match', consecutive_failures: 5 });
  check(frozen, '2026-12-01T00:00:00.000Z', inconclusive);
  assert.equal(row(frozen).check_tier, 'hot');
  assert.ok(days('2026-12-01T00:00:00.000Z', row(frozen).next_check_at) <= 30);
  // A recorded miss while another network is unknown: follow-up within 2 days, not COLD for 3.
  const cold = add();
  check(cold, '2026-11-01T00:00:00.000Z');
  db.prepare("update publishers set check_tier='cold', consecutive_failures=2 where id=?").run(cold);
  check(cold, '2026-12-01T00:00:00.000Z', { outcome: 'no_match', sha256: 'b', matches: { confirmed: [], review: [] }, ...inconclusive });
  assert.equal(db.prepare('select consecutive_misses from relationships where publisher_id=? and ad_network_id=?').get(cold, network).consecutive_misses, 1);
  assert.equal(row(cold).check_tier, 'followup');
  assert.ok(days('2026-12-01T00:00:00.000Z', row(cold).next_check_at) <= 2);
});

test('a listed site in NEW or FROZEN never waits more than 30 days, even after invalid_domain', t => {
  const { db, add, row, check } = store(t);
  const listed = add();
  check(listed, '2026-11-01T00:00:00.000Z');
  // A seller-file removal moved it to NEW; the domain then stops resolving.
  db.prepare("update publishers set check_tier='new' where id=?").run(listed);
  check(listed, '2026-12-01T00:00:00.000Z', { outcome: 'invalid_domain', matches: undefined, sha256: undefined });
  assert.ok(days('2026-12-01T00:00:00.000Z', row(listed).next_check_at) <= 30);
  assert.equal(days('2026-12-01T00:00:00.000Z', tierNextCheckAt({ tier: 'frozen', outcome: 'invalid_domain', conclusive: false,
    checkedAt: '2026-12-01T00:00:00.000Z', everListed: true }).toISOString()), 30);
});

test('a check claimed before a seller-file change leaves the site in NEW and due', t => {
  const { db, add, row } = store(t);
  const network = db.prepare('select id from ad_networks order by id limit 1').get().id;
  const id = add({ check_tier: 'warm', next_check_at: '2026-01-01T00:00:00.000Z', last_check_outcome: 'matched', ads_txt_hash: 'a' });
  const [claimed] = claimLocalPublishers(db, { limit: 1, leaseMinutes: 10, tier: 'warm' });
  const source = { key: 'sellers-json:dokira', kind: 'sellers-json', url: 'https://dokira.example/sellers.json', verificationPriority: 80 };
  const changedAt = new Date(Date.now() - 60_000).toISOString();
  createLocalDiscoveryStore(db).applySellerSnapshot(source, new Map([[`site${id}.example`, `site${id}.example`]]), changedAt);
  assert.equal(row(id).check_tier, 'new');
  saveLocalVerification(db, claimed, { outcome: 'matched', checkedAt: new Date().toISOString(), evidence: {}, sha256: 'b',
    matches: { confirmed: [{ networkId: network, status: 'confirmed', relationshipType: 'active_network_use',
      verificationMethod: 'ads_txt_manager_domain', evidence: {} }], review: [] } });
  assert.equal(row(id).check_tier, 'new');
  assert.equal(row(id).tier_reason, 'source_added:dokira');
  assert.ok(Date.parse(row(id).next_check_at) <= Date.now());
  assert.equal(row(id).last_check_outcome, 'matched');
  // The next claim, made after the change, moves it on normally.
  const [again] = claimLocalPublishers(db, { limit: 1, leaseMinutes: 10, tier: 'new' });
  saveLocalVerification(db, again, { outcome: 'matched', checkedAt: new Date().toISOString(), evidence: {}, sha256: 'b',
    matches: { confirmed: [], review: [] }, unchangedNetworkIds: [network] });
  assert.equal(row(id).check_tier, 'hot');
});

test('follow-ups are spread through the new batch, so a run that stops early still checks them', t => {
  const { db, add } = store(t);
  const due = new Date(Date.now() - 60_000).toISOString();
  for (let index = 0; index < 60; index++) add({ check_tier: 'new', next_check_at: due });
  const followups = new Set(Array.from({ length: 30 }, () => add({ check_tier: 'followup', next_check_at: due, last_check_outcome: 'no_match' })));
  const batch = claimLocalPublishers(db, { limit: 40, leaseMinutes: 10, tier: 'new' }).map(row => followups.has(row.id));
  assert.equal(batch.filter(Boolean).length, 20);
  // A run that gets through only the first 8 sites still reaches 4 follow-ups.
  assert.equal(batch.slice(0, 8).filter(Boolean).length, 4);
});

test('reopening the store repairs dates an older writer left past the 30-day and 2-day caps', t => {
  const directory = mkdtempSync(join(tmpdir(), 'ad-tiers-reconcile-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const path = join(directory, 'store.sqlite');
  const db = openLocalDatabase(path);
  const [network] = db.prepare('select id from ad_networks order by id limit 1').all().map(row => row.id);
  const at = '2026-12-01T00:00:00.000Z';
  const add = (id, next, relationship) => {
    db.prepare(`insert into publishers(id,normalized_domain,display_domain,first_seen_at,last_discovered_at,created_at,updated_at,
      last_check_outcome,last_checked_at,next_check_at,check_tier) values(?,?,?,?,?,?,?,'matched',?,?,'cold')`)
      .run(id, `site${id}.example`, `site${id}.example`, at, at, at, at, at, next);
    if (relationship) db.prepare(`insert into relationships(ad_network_id,publisher_id,status,relationship_type,first_confirmed_at,
      consecutive_misses,created_at,updated_at) values(?,?,?,'active_network_use',?,?,?,?)`)
      .run(network, id, 'confirmed', at, relationship === 'miss' ? 1 : 0, at, at);
  };
  // As the old hourly writer leaves them during a rollback.
  add(1, '2027-03-01T00:00:00.000Z', 'listed');
  add(2, '2026-12-08T00:00:00.000Z', 'miss');
  add(3, '2027-03-01T00:00:00.000Z', null);
  add(4, null, 'listed');
  add(5, '2026-12-05T00:00:00.000Z', 'listed');
  db.close();
  const reopened = openLocalDatabase(path);
  const next = id => reopened.prepare('select next_check_at from publishers where id=?').get(id).next_check_at;
  assert.equal(next(1), '2026-12-31T00:00:00.000Z');
  assert.equal(next(2), '2026-12-03T00:00:00.000Z');
  assert.equal(next(3), '2027-03-01T00:00:00.000Z');
  assert.equal(next(4), null);
  assert.equal(next(5), '2026-12-05T00:00:00.000Z');
  assert.deepEqual(reconcileCheckSchedules(reopened), { followup: 0, followupBackoff: 0, listed: 0, any: 0 });
  reopened.close();
});

test('a partial check that saves a change moves a COLD site to HOT and keeps it there for 7 days', t => {
  const { db, add, row, check, network, other } = store(t);
  const third = db.prepare('select id from ad_networks order by id limit 1 offset 2').get().id;
  const confirmed = id => ({ networkId: id, status: 'confirmed', relationshipType: 'active_network_use',
    verificationMethod: 'ads_txt_manager_domain', evidence: { matched_signal: 'x' } });
  const cold = () => {
    const id = add();
    check(id, '2026-11-01T00:00:00.000Z');
    db.prepare("update publishers set check_tier='cold', tier_reason='ads_txt_unchanged' where id=?").run(id);
    return id;
  };
  // The reviewer's case: another network confirmed while a third stays unknown.
  const gained = cold();
  check(gained, '2026-12-01T00:00:00.000Z', { matches: { confirmed: [confirmed(network), confirmed(other)], review: [] },
    inconclusiveNetworkIds: [third] });
  assert.equal(row(gained).check_tier, 'hot');
  assert.ok(days('2026-12-01T00:00:00.000Z', row(gained).next_check_at) < 1);
  // The retry sees the saved hash and confirmation as unchanged, but the change is not lost.
  check(gained, '2026-12-01T06:00:00.000Z', { matches: { confirmed: [confirmed(network), confirmed(other)], review: [] } });
  assert.equal(row(gained).check_tier, 'hot');
  assert.equal(days('2026-12-01T06:00:00.000Z', row(gained).next_check_at), 7);
  // From there, unchanged checks walk it colder as usual.
  check(gained, '2026-12-08T06:00:00.000Z', { matches: { confirmed: [confirmed(network), confirmed(other)], review: [] } });
  assert.equal(row(gained).check_tier, 'warm');
  // A new ads.txt read during a partial check counts too.
  const rehashed = cold();
  check(rehashed, '2026-12-01T00:00:00.000Z', { sha256: 'b', inconclusiveNetworkIds: [third] });
  assert.equal(row(rehashed).check_tier, 'hot');
  // A second partial check before a complete one keeps the change.
  check(rehashed, '2026-12-01T06:00:00.000Z', { sha256: 'b', inconclusiveNetworkIds: [third] });
  check(rehashed, '2026-12-02T06:00:00.000Z', { sha256: 'b' });
  assert.equal(row(rehashed).check_tier, 'hot');
  assert.equal(days('2026-12-02T06:00:00.000Z', row(rehashed).next_check_at), 7);
  // An ordinary fetch error read no ads.txt, so the site keeps its tier.
  const unreachable = cold();
  check(unreachable, '2026-12-01T00:00:00.000Z', { outcome: 'temporary_error', sha256: undefined, matches: undefined });
  assert.equal(row(unreachable).check_tier, 'cold');
  // A partial check that saw nothing new keeps the tier too.
  const same = cold();
  check(same, '2026-12-01T00:00:00.000Z', { inconclusiveNetworkIds: [third] });
  assert.equal(row(same).check_tier, 'cold');
});

test('no site waits more than 90 days: a never-listed invalid domain is FROZEN for 90, not 365', t => {
  const { add, row, check } = store(t);
  const at = '2026-12-01T00:00:00.000Z';
  const id = add();
  check(id, at, { outcome: 'invalid_domain', matches: undefined, sha256: undefined });
  assert.equal(row(id).check_tier, 'frozen');
  assert.equal(days(at, row(id).next_check_at), 90);
  for (const tier of ['new', 'frozen']) {
    assert.ok(days(at, tierNextCheckAt({ tier, outcome: 'invalid_domain', conclusive: false, failures: 9, checkedAt: at, everListed: false })
      .toISOString()) <= 90, tier);
  }
});

test('reopening the store caps a 365-day date from older code at 90 days after the last attempt', t => {
  const directory = mkdtempSync(join(tmpdir(), 'ad-tiers-frozen-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const path = join(directory, 'store.sqlite');
  const db = openLocalDatabase(path);
  const at = '2026-12-01T00:00:00.000Z';
  db.prepare(`insert into publishers(id,normalized_domain,display_domain,first_seen_at,last_discovered_at,created_at,updated_at,
    last_check_outcome,last_checked_at,next_check_at,check_tier) values(1,'gone.example','gone.example',?,?,?,?,'invalid_domain',?,?,'frozen')`)
    .run(at, at, at, at, at, '2027-12-01T00:00:00.000Z');
  db.close();
  const reopened = openLocalDatabase(path);
  assert.equal(reopened.prepare('select next_check_at from publishers where id=1').get().next_check_at, '2027-03-01T00:00:00.000Z');
  reopened.close();
});

test('a follow-up that keeps failing falls back to the normal backoff, within the 30-day cap, and shows in the counts', t => {
  const { db, add, row, check, network } = store(t);
  const id = add();
  check(id, '2026-11-01T00:00:00.000Z');
  check(id, '2026-11-08T00:00:00.000Z', { outcome: 'no_match', sha256: 'b', matches: { confirmed: [], review: [] } });
  assert.equal(row(id).check_tier, 'followup');
  const error = { outcome: 'temporary_error', sha256: undefined, matches: undefined };
  let at = '2026-11-10T00:00:00.000Z';
  const waits = [];
  for (let attempt = 0; attempt < FOLLOWUP_FAILURE_LIMIT + 2; attempt++) {
    check(id, at, error);
    assert.equal(row(id).check_tier, 'followup');
    waits.push(days(at, row(id).next_check_at));
    at = row(id).next_check_at;
  }
  // 6h, 1 day, then the 2-day follow-up cap until the limit, then the 7-day backoff.
  assert.deepEqual(waits, [0.25, 1, 2, 2, 7, 7]);
  assert.equal(db.prepare('select consecutive_misses from relationships where publisher_id=? and ad_network_id=?').get(id, network).consecutive_misses, 1);
  // Reopening must not pull it back to every 2 days.
  assert.deepEqual(reconcileCheckSchedules(db), { followup: 0, followupBackoff: 0, listed: 0, any: 0 });
  const counts = tierCounts(db, new Date(Date.parse(at) + 30 * 3_600_000));
  assert.equal(counts.followup.total, 1);
  assert.equal(counts.followup.pastFailureLimit, 1);
  assert.equal(counts.followup.oldestDueHours, 30);
  // A good check resumes the 2-day follow-ups.
  check(id, at, { outcome: 'no_match', sha256: 'b', matches: { confirmed: [], review: [] } });
  assert.equal(days(at, row(id).next_check_at), 2);
  assert.ok(waits.every(wait => wait <= 30));
});

test('a follow-up past the failure limit waits at most 7 days, whatever the failure, and reopening repairs longer dates', t => {
  const { db, add, row, check } = store(t);
  for (const outcome of ['temporary_error', 'invalid_ads_txt', 'invalid_domain']) {
    const id = add();
    check(id, '2026-11-01T00:00:00.000Z');
    check(id, '2026-11-08T00:00:00.000Z', { outcome: 'no_match', sha256: 'b', matches: { confirmed: [], review: [] } });
    let at = '2026-11-10T00:00:00.000Z';
    for (let attempt = 0; attempt <= FOLLOWUP_FAILURE_LIMIT; attempt++) {
      check(id, at, { outcome, sha256: undefined, matches: undefined });
      if (attempt < FOLLOWUP_FAILURE_LIMIT) at = row(id).next_check_at;
    }
    assert.equal(row(id).check_tier, 'followup', outcome);
    assert.ok(row(id).consecutive_failures > FOLLOWUP_FAILURE_LIMIT, outcome);
    assert.ok(days(at, row(id).next_check_at) <= 7, `${outcome} waited ${days(at, row(id).next_check_at)} days`);
    // A date an older writer left 30 days out is pulled back to 7 days.
    db.prepare('update publishers set next_check_at=? where id=?').run(new Date(Date.parse(at) + 30 * DAY).toISOString(), id);
    reconcileCheckSchedules(db);
    assert.equal(days(at, row(id).next_check_at), 7, outcome);
  }
});

test('a null due date counts its age from the last check attempt', t => {
  const { db, add } = store(t);
  add({ check_tier: 'warm', last_check_outcome: 'matched', last_checked_at: '2026-11-01T00:00:00.000Z', next_check_at: null });
  const counts = tierCounts(db, new Date('2026-12-09T00:00:00.000Z'));
  assert.equal(counts.warm.due, 1);
  assert.equal(counts.warm.overdueWeek, 1);
  assert.equal(counts.warm.oldestDueHours, 38 * 24);
});
