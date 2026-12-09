import { HOMEPAGE_CONFIRMATION_METHODS, relationshipAfterMiss, homepageConfirmationExpired } from "./verifier-store.mjs";
import { FOLLOWUP_SHARE, RUNNER_TIERS, adsTxtUnchanged, tierAfterCheck, tierNextCheckAt } from "./check-tiers.mjs";

const SUCCESSFUL_OUTCOMES = new Set(["matched", "no_match", "no_ads_txt", "not_modified"]);

function parsePublisher(row, database) {
  if (!row) return row;
  return {
    ...row,
    review_relationships: database.prepare("select * from relationships where publisher_id=? and status='needs_review' and verification_method='discovery_hint_and_ads_txt_system'")
      .all(row.id).map(relationship=>({...relationship,evidence:JSON.parse(relationship.evidence)})),
    last_check_evidence: JSON.parse(row.last_check_evidence || "{}"),
    discovery_sources: database.prepare(`
      select source_key, source_url, domain_as_supplied, license_attribution,
        first_seen_at, last_seen_at
      from publisher_sources where publisher_id = ? order by first_seen_at, source_key
    `).all(row.id),
  };
}

function placeholders(length) {
  return Array.from({ length }, () => "?").join(", ");
}

function runnerTiers(tier) {
  if (!tier) return null;
  if (!RUNNER_TIERS[tier]) throw new Error(`Unknown check tier runner: ${tier}`);
  return RUNNER_TIERS[tier];
}

// Spreads `extra` evenly through `main`, so workers that take rows in order
// reach both lists before a time budget ends.
function interleave(main, extra) {
  const total = main.length + extra.length, rows = [];
  let taken = 0;
  for (let index = 0; index < total; index++) {
    const extraDue = Math.floor((index + 1) * extra.length / total) > taken;
    rows.push(extraDue ? extra[taken++] : main[index - taken]);
  }
  return rows;
}

// Due rows for one runner. Each tier runner only sees its own tier, ordered by
// how overdue it is. The new runner takes new sites by discovery priority but
// always keeps half of its batch for miss follow-ups, spread through the batch
// so a run that stops early still reaches them. Either list takes the other's
// unused half.
function selectDue(database, { now, limit, domains, uncheckedOnly, tier, leased }) {
  const tiers = runnerTiers(tier);
  const due = domains.length ? "1 = 1" : "(next_check_at is null or next_check_at <= ?)";
  const lease = leased ? "(lease_until is null or lease_until < ?)" : "1 = 1";
  const query = (size, onlyTier, onlyNew, order) => size > 0 ? database.prepare(`
      select id from publishers where ${lease} and ${due}
        ${domains.length ? `and normalized_domain in (${placeholders(domains.length)})` : ""}
        ${onlyTier ? "and check_tier = ?" : ""}
        ${onlyNew ? "and last_check_outcome is null" : ""}
      order by ${order} limit ?
    `).all(...(leased ? [now] : []), ...(domains.length ? domains : [now]), ...(onlyTier ? [onlyTier] : []), size) : [];
  if (!tiers) {
    const order = "verification_priority desc, next_check_at asc, id";
    // Reserve a quarter for new sites so recurring high-priority rechecks cannot starve them.
    const rows = query(uncheckedOnly || domains.length ? limit : Math.max(1, Math.ceil(limit / 4)), null, uncheckedOnly || !domains.length, order);
    if (!uncheckedOnly && !domains.length && rows.length < limit) {
      const taken = new Set(rows.map(row => row.id));
      rows.push(...query(limit - rows.length + taken.size, null, false, order).filter(row => !taken.has(row.id)).slice(0, limit - rows.length));
    }
    return rows;
  }
  if (tier !== "new") return query(limit, tiers[0], uncheckedOnly, "next_check_at asc, id");
  const followups = uncheckedOnly ? [] : query(Math.max(1, Math.ceil(limit * FOLLOWUP_SHARE)), "followup", false, "next_check_at asc, id");
  const fresh = query(limit - followups.length, "new", uncheckedOnly, "verification_priority desc, next_check_at asc, id");
  if (!uncheckedOnly && fresh.length + followups.length < limit) {
    const taken = new Set(followups.map(row => row.id));
    followups.push(...query(limit - fresh.length, "followup", false, "next_check_at asc, id").filter(row => !taken.has(row.id))
      .slice(0, limit - fresh.length - followups.length));
  }
  return interleave(fresh, followups);
}

export function claimLocalPublishers(database, { limit, leaseMinutes, domains = [], uncheckedOnly = false, tier = null }) {
  const now = new Date().toISOString();
  const leaseUntil = new Date(Date.now() + leaseMinutes * 60_000).toISOString();
  database.exec("begin immediate");
  try {
    const rows = selectDue(database, { now, limit, domains, uncheckedOnly, tier, leased: true });
    if (rows.length) database.prepare(`update publishers set lease_until = ?, updated_at = ?
      where id in (${placeholders(rows.length)})`).run(leaseUntil, now, ...rows.map(row => row.id));
    database.exec("commit");
    return rows.map(row => parsePublisher(database.prepare("select * from publishers where id = ?").get(row.id), database));
  } catch (error) { database.exec("rollback"); throw error; }
}

export function selectLocalPublishers(database, { limit, domains = [], uncheckedOnly = false, tier = null }) {
  const now = new Date().toISOString();
  return selectDue(database, { now, limit, domains, uncheckedOnly, tier, leased: false })
    .map(row => parsePublisher(database.prepare("select * from publishers where id = ?").get(row.id), database));
}

function publisherStatus(outcome) {
  if (SUCCESSFUL_OUTCOMES.has(outcome)) return "checked";
  if (outcome === "invalid_domain" || outcome === "invalid_ads_txt") return "invalid";
  return "unreachable";
}

function upsertMatches(database, publisherId, matches, checkedAt) {
  const statement = database.prepare(`
    insert into relationships (
      ad_network_id, publisher_id, status, relationship_type,
      verification_method, evidence, first_confirmed_at, last_confirmed_at,
      ended_at, consecutive_misses, first_missed_at, last_missed_at,
      created_at, updated_at
    ) values (?, ?, ?, ?, ?, ?, ?, ?, null, 0, null, null, ?, ?)
    on conflict(ad_network_id, publisher_id) do update set
      status = case
        when excluded.status = 'needs_review' and relationships.status <> 'needs_review' then relationships.status
        else excluded.status
      end,
      relationship_type = case
        when excluded.status = 'needs_review' and relationships.status <> 'needs_review' then relationships.relationship_type
        else excluded.relationship_type
      end,
      verification_method = case
        when excluded.status = 'needs_review' and relationships.status <> 'needs_review' then relationships.verification_method
        else excluded.verification_method
      end,
      evidence = case
        when excluded.status = 'needs_review' and relationships.status <> 'needs_review' then relationships.evidence
        when excluded.status = 'needs_review' and relationships.verification_method = 'discovery_hint_and_ads_txt_system'
          then json_set(excluded.evidence, '$.matched_signal', json_extract(relationships.evidence, '$.matched_signal'))
        else case when json_type(relationships.evidence,'$.homepage_miss_correction')='object'
          then json_set(excluded.evidence,'$.homepage_miss_correction',json_extract(relationships.evidence,'$.homepage_miss_correction'))
          else excluded.evidence end
      end,
      first_confirmed_at = case
        when excluded.status = 'confirmed' then coalesce(relationships.first_confirmed_at, excluded.first_confirmed_at)
        else relationships.first_confirmed_at
      end,
      last_confirmed_at = case
        when excluded.status = 'confirmed' then excluded.last_confirmed_at
        else relationships.last_confirmed_at
      end,
      ended_at = case when excluded.status = 'confirmed' then null else relationships.ended_at end,
      consecutive_misses = case when excluded.status = 'confirmed' then 0 else relationships.consecutive_misses end,
      first_missed_at = case when excluded.status = 'confirmed' then null else relationships.first_missed_at end,
      last_missed_at = case when excluded.status = 'confirmed' then null else relationships.last_missed_at end,
      updated_at = excluded.updated_at
  `);
  for (const match of matches) {
    const confirmedAt = match.status === "confirmed" ? checkedAt : null;
    statement.run(
      match.networkId,
      publisherId,
      match.status,
      match.status === "needs_review" ? "unknown" : match.relationshipType,
      match.verificationMethod,
      JSON.stringify(match.evidence),
      confirmedAt,
      confirmedAt,
      checkedAt,
      checkedAt,
    );
  }
}

function ageMissingRelationships(database, existing, positiveIds, checkedAt, evidence) {
  const statement = database.prepare(`
    update relationships set status = ?, ended_at = ?, consecutive_misses = ?,
      first_missed_at = coalesce(first_missed_at, ?), last_missed_at = ?, updated_at = ?,
      evidence = json_set(evidence, '$.last_absence', json(?))
    where ad_network_id = ? and publisher_id = ?
  `);
  for (const relationship of existing) {
    if (!new Set(["confirmed", "stale"]).has(relationship.status) || positiveIds.has(String(relationship.ad_network_id))) continue;
    const { misses, status, endedAt } = relationshipAfterMiss(relationship, checkedAt);
    statement.run(
      status,
      endedAt ? endedAt.toISOString() : null,
      misses,
      checkedAt,
      checkedAt,
      checkedAt,
      JSON.stringify({ checked_at: checkedAt, homepage: evidence?.homepage ?? null, ads_txt_sha256: evidence?.ads_txt_sha256 ?? null,
        matcher_version: evidence?.matcher_version ?? null }),
      relationship.ad_network_id,
      relationship.publisher_id,
    );
  }
}

export function saveLocalVerification(database, publisher, result) {
  database.exec("begin immediate");
  try {
    const existing = database.prepare("select * from relationships where publisher_id = ?").all(publisher.id);
    // Tier inputs come from the stored row, which also holds the previous ads.txt hash.
    const stored = database.prepare("select check_tier, ads_txt_hash, last_check_outcome, next_check_at, tier_reason, tier_queue_version from publishers where id = ?").get(publisher.id) ?? {};
    // A seller-file change or correction since this site was claimed moved it
    // to NEW; this older result must not take it back out.
    const requeued = publisher.tier_queue_version != null && stored.tier_queue_version != null
      && Number(stored.tier_queue_version) !== Number(publisher.tier_queue_version);
    const conclusive = SUCCESSFUL_OUTCOMES.has(result.outcome) && !result.inconclusiveNetworkIds?.length;
    const failures = conclusive ? 0 : (publisher.consecutive_failures ?? 0) + 1;
    const positive = result.matches?.confirmed ?? [];
    const review = result.matches?.review ?? [];
    const positiveIds = new Set([
      ...positive.map((match) => String(match.networkId)),
      ...(result.unchangedNetworkIds ?? []).map(String),
    ]);
    // Unknown evidence never adds misses; old confirmation expires below.
    const protectedIds = new Set([...positiveIds, ...(result.inconclusiveNetworkIds ?? []).map(String)]);
    const activeBefore = new Set(existing.filter(relationship => ["confirmed", "stale"].includes(relationship.status))
      .map(relationship => String(relationship.ad_network_id)));

    if (result.outcome === "not_modified") {
      if ((result.unchangedNetworkIds ?? []).length) {
        database.prepare(`
          update relationships set status = 'confirmed', ended_at = null,
            last_confirmed_at = ?, consecutive_misses = 0,
            first_missed_at = null, last_missed_at = null, updated_at = ?
          where publisher_id = ? and status in ('confirmed', 'stale')
            and ad_network_id in (${placeholders(result.unchangedNetworkIds.length)})
        `).run(result.checkedAt, result.checkedAt, publisher.id, ...result.unchangedNetworkIds);
      }
      ageMissingRelationships(database, existing, protectedIds, result.checkedAt, result.evidence);
    } else {
      upsertMatches(database, publisher.id, [...positive, ...review], result.checkedAt);
      if (SUCCESSFUL_OUTCOMES.has(result.outcome)) {
        ageMissingRelationships(database, existing, protectedIds, result.checkedAt, result.evidence);
      }
    }

    for (const relationship of existing) {
      // Every check without fresh page evidence can expire an old confirmation,
      // including a valid absence. The status guard keeps an ended relationship ended.
      if (!positiveIds.has(String(relationship.ad_network_id))
        && homepageConfirmationExpired(relationship, result.checkedAt)) {
        database.prepare("update relationships set status='stale',updated_at=? where ad_network_id=? and publisher_id=? and status='confirmed'")
          .run(result.checkedAt, relationship.ad_network_id, relationship.publisher_id);
      }
    }

    // Relationships as saved by this check decide follow-ups and never-listed sites.
    const after = database.prepare(`select
        coalesce(max(status in ('confirmed','stale') and consecutive_misses > 0), 0) followup,
        coalesce(max(status in ('confirmed','stale') or first_confirmed_at is not null), 0) listed,
        coalesce(max(status = 'confirmed' and verification_method in (${placeholders(HOMEPAGE_CONFIRMATION_METHODS.length)})), 0) homepage
      from relationships where publisher_id = ?`).get(...HOMEPAGE_CONFIRMATION_METHODS, publisher.id);
    const outcome = result.inconclusiveNetworkIds?.length ? "temporary_error" : result.outcome;
    const newlyConfirmed = positive.some(match => !activeBefore.has(String(match.networkId)));
    let { tier, reason } = tierAfterCheck({
      previousTier: stored.check_tier, previousReason: stored.tier_reason, outcome, conclusive,
      changed: !adsTxtUnchanged(stored, result) || newlyConfirmed,
      // Only what this check really read: a fetch error has no hash, so it is no change.
      knownChange: newlyConfirmed || Boolean(result.sha256 && result.sha256 !== stored.ads_txt_hash),
      everListed: Boolean(after.listed), followupPending: Boolean(after.followup), homepageBound: Boolean(after.homepage),
    });
    let next = tierNextCheckAt({ tier, outcome, conclusive, failures, checkedAt: result.checkedAt, everListed: Boolean(after.listed) });
    if (requeued) {
      // Stay in NEW and due when the move asked, never later than now.
      tier = "new"; reason = stored.tier_reason;
      const asked = Date.parse(stored.next_check_at ?? "");
      next = new Date(Number.isFinite(asked) ? Math.min(asked, Date.now()) : Date.now());
    }
    database.prepare(`
      update publishers set
        last_checked_at = ?, check_status = ?, check_attempt_count = check_attempt_count + 1,
        consecutive_failures = ?, last_check_outcome = ?, last_check_evidence = ?,
        last_successful_check_at = case when ? then ? else last_successful_check_at end,
        ads_txt_hash = coalesce(?, ads_txt_hash),
        ads_txt_etag = coalesce(?, ads_txt_etag),
        ads_txt_last_modified = coalesce(?, ads_txt_last_modified),
        next_check_at = ?, lease_until = null, updated_at = ?,
        tier_updated_at = case when check_tier = ? then tier_updated_at else ? end,
        check_tier = ?, tier_reason = ?
      where id = ?
    `).run(
      result.checkedAt,
      publisherStatus(result.inconclusiveNetworkIds?.length ? "temporary_error" : result.outcome),
      failures,
      result.outcome,
      JSON.stringify(result.evidence),
      conclusive ? 1 : 0,
      result.checkedAt,
      result.sha256 ?? null,
      result.etag ?? null,
      result.lastModified ?? null,
      next.toISOString(),
      result.checkedAt,
      tier, result.checkedAt, tier, reason,
      publisher.id,
    );
    if (result.homepageFacts) {
      database.prepare('update publishers set platform=?,favicon=? where id=?')
        .run(result.homepageFacts.platform,result.homepageFacts.favicon,publisher.id);
      database.prepare(`insert into enrichment_state(publisher_id,kind,status,checked_at,retry_at,data)
        values(?,'homepage','measured',?,null,?) on conflict(publisher_id,kind) do update set
        status=excluded.status,checked_at=excluded.checked_at,retry_at=null,data=excluded.data`)
        .run(publisher.id,result.checkedAt,JSON.stringify(result.homepageFacts));
    }
    if (result.adsTxtSummary) database.prepare('update publishers set ads_txt_summary = ? where id = ?')
      .run(JSON.stringify(result.adsTxtSummary), publisher.id);
    database.exec("commit");
  } catch (error) {
    database.exec("rollback");
    throw error;
  }
}

export function releaseLocalLease(database, publisherId) {
  database.prepare("update publishers set lease_until = null, updated_at = ? where id = ?")
    .run(new Date().toISOString(), publisherId);
}
