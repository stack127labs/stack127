// Majestic is a broad seed list, not a network signal; its sightings never jump the queue.
const marksNewTier = source => source.kind !== "majestic-csv";
const sourceSlug = source => source.key.replace(/^[^:]+:/, "");

export function createLocalDiscoveryStore(database) {
  const insertPublisher = database.prepare(`
    insert into publishers (
      normalized_domain, display_domain, first_seen_at, last_discovered_at,
      next_check_at, verification_priority, created_at, updated_at,
      check_tier, tier_reason, tier_updated_at
    ) values (?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?)
    on conflict(normalized_domain) do nothing
  `);
  const findPublisher = database.prepare("select id from publishers where normalized_domain = ?");
  const findSource = database.prepare(`
    select 1 from publisher_sources where publisher_id = ? and source_key = ? and removed_at is null
  `);
  const insertSource = database.prepare(`
    insert into publisher_sources (
      publisher_id, source_key, source_url, domain_as_supplied,
      license_attribution, first_seen_at, last_seen_at
    ) values (?, ?, ?, ?, ?, ?, ?)
    on conflict(publisher_id, source_key) do update set
      source_url = excluded.source_url,
      domain_as_supplied = coalesce(excluded.domain_as_supplied, publisher_sources.domain_as_supplied),
      license_attribution = coalesce(excluded.license_attribution, publisher_sources.license_attribution),
      last_seen_at = excluded.last_seen_at,
      removed_at = null
  `);
  const markNewSource = database.prepare(`
    update publishers set
      last_discovered_at = ?,
      verification_priority = max(verification_priority, ?),
      next_check_at = case when next_check_at is null or next_check_at > ? then ? else next_check_at end,
      updated_at = ?
    where id = ?
  `);
  // A seller-file change sends the site to the new runner, checked within the hour.
  // The queue version tells a check claimed before this change to leave it in NEW.
  const markNewTier = database.prepare(`
    update publishers set
      tier_updated_at = case when check_tier = 'new' then tier_updated_at else ? end,
      check_tier = 'new', tier_reason = ?, tier_queue_version = tier_queue_version + 1,
      next_check_at = case when next_check_at is null or next_check_at > ? then ? else next_check_at end,
      updated_at = ?
    where id = ?
  `);
  const markSeen = database.prepare(`
    update publishers set last_discovered_at = ?, updated_at = ? where id = ?
  `);

  return {
    upsertBatch(source, batch, seenAt) {
      let inserted = 0;
      let newSightings = 0;
      const priority = source.verificationPriority ?? (source.kind === "majestic-csv" ? 10 : 80);
      database.exec("begin immediate");
      try {
        for (const candidate of batch) {
          const result = insertPublisher.run(
            candidate.domain,
            candidate.domain,
            seenAt,
            seenAt,
            seenAt,
            priority,
            seenAt,
            seenAt,
            `source_added:${sourceSlug(source)}`,
            seenAt,
          );
          inserted += Number(result.changes);
          const publisher = findPublisher.get(candidate.domain);
          const existed = Boolean(findSource.get(publisher.id, source.key));
          insertSource.run(
            publisher.id,
            source.key,
            source.url ?? null,
            candidate.supplied ?? candidate.domain,
            source.licenseAttribution ?? null,
            seenAt,
            seenAt,
          );
          if (!existed) {
            if (!result.changes) newSightings += 1;
            markNewSource.run(seenAt, priority, seenAt, seenAt, seenAt, publisher.id);
            if (!result.changes && marksNewTier(source)) {
              markNewTier.run(seenAt, `source_added:${sourceSlug(source)}`, seenAt, seenAt, seenAt, publisher.id);
            }
          } else {
            markSeen.run(seenAt, seenAt, publisher.id);
          }
        }
        database.exec("commit");
      } catch (error) {
        database.exec("rollback");
        throw error;
      }
      return { inserted, newSightings };
    },

    // Applies one complete seller file as a difference against the entries
    // still listed for this source. Only added, returned and removed domains are
    // written, in short transactions, so hourly reads leave unchanged sites and
    // their sync hashes alone. Every change moves the site to the new tier.
    applySellerSnapshot(source, domains, seenAt, { batchSize = 2000 } = {}) {
      const listed = new Map(database.prepare(`
        select publisher.normalized_domain domain, publisher.id
        from publisher_sources entry
        join publishers publisher on publisher.id = entry.publisher_id
        where entry.source_key = ? and entry.removed_at is null
      `).all(source.key).map(row => [row.domain, row.id]));
      const added = [];
      for (const [domain, supplied] of domains) if (!listed.has(domain)) added.push({ domain, supplied });
      const removed = [];
      for (const [domain, id] of listed) if (!domains.has(domain)) removed.push(id);
      const stats = { added: added.length, removed: removed.length, newDomains: 0, newSightings: 0 };
      for (let index = 0; index < added.length; index += batchSize) {
        const result = this.upsertBatch(source, added.slice(index, index + batchSize), seenAt);
        stats.newDomains += result.inserted;
        stats.newSightings += result.newSightings;
      }
      const markRemoved = database.prepare(`update publisher_sources set removed_at = ?
        where source_key = ? and publisher_id = ? and removed_at is null`);
      const reason = `seller_removed:${sourceSlug(source)}`;
      for (let index = 0; index < removed.length; index += batchSize) {
        database.exec("begin immediate");
        try {
          for (const id of removed.slice(index, index + batchSize)) {
            if (markRemoved.run(seenAt, source.key, id).changes) markNewTier.run(seenAt, reason, seenAt, seenAt, seenAt, id);
          }
          database.exec("commit");
        } catch (error) { database.exec("rollback"); throw error; }
      }
      return stats;
    },

    existingSourceDomains(sourceKey) {
      return new Set(database.prepare(`
        select publisher.normalized_domain
        from publisher_sources source
        join publishers publisher on publisher.id = source.publisher_id
        where source.source_key = ?
      `).all(sourceKey).map((row) => row.normalized_domain));
    },

    readState() {
      const state = {};
      for (const row of database.prepare("select * from source_state").all()) {
        state[row.source_key] = {
          url: row.source_url,
          etag: row.etag,
          lastModified: row.last_modified,
          candidates: row.candidate_count,
          completedAt: row.completed_at,
          healthyAt: row.healthy_at ?? row.completed_at,
          attemptedAt: row.attempted_at ?? null,
          lastStatus: row.last_status,
          lastError: row.last_error,
        };
      }
      return state;
    },

    saveSourceState(sourceKey, state) {
      database.prepare(`
        insert into source_state (
          source_key, source_url, etag, last_modified, candidate_count,
          completed_at, healthy_at, attempted_at, last_status, last_error
        ) values (?, ?, ?, ?, ?, ?, ?, ?, 'complete', null)
        on conflict(source_key) do update set
          source_url = excluded.source_url,
          etag = excluded.etag,
          last_modified = excluded.last_modified,
          candidate_count = excluded.candidate_count,
          completed_at = excluded.completed_at,
          healthy_at = excluded.healthy_at,
          attempted_at = excluded.attempted_at,
          last_status = 'complete',
          last_error = null
      `).run(
        sourceKey,
        state.url,
        state.etag ?? null,
        state.lastModified ?? null,
        state.candidates,
        state.completedAt,
        state.healthyAt ?? state.completedAt,
        state.attemptedAt ?? state.healthyAt ?? state.completedAt,
      );
    },

    // Records that a read started, before it runs. A source never read before
    // gets a row with no completed read, as a failure would.
    saveSourceAttempt(source, attemptedAt) {
      database.prepare(`
        insert into source_state (source_key, source_url, candidate_count, completed_at, attempted_at, last_status)
        values (?, ?, 0, ?, ?, 'failed')
        on conflict(source_key) do update set attempted_at = excluded.attempted_at
      `).run(source.key, source.url, new Date(0).toISOString(), attemptedAt);
    },

    saveSourceFailure(source, error, entry = {}) {
      const previous = database.prepare("select * from source_state where source_key = ?").get(source.key);
      database.prepare(`
        insert into source_state (
          source_key, source_url, etag, last_modified, candidate_count,
          completed_at, attempted_at, last_status, last_error
        ) values (?, ?, ?, ?, ?, ?, ?, 'failed', ?)
        on conflict(source_key) do update set
          source_url = excluded.source_url,
          attempted_at = excluded.attempted_at,
          last_status = 'failed',
          last_error = excluded.last_error
      `).run(
        source.key,
        source.url,
        previous?.etag ?? null,
        previous?.last_modified ?? null,
        previous?.candidate_count ?? 0,
        previous?.completed_at ?? new Date(0).toISOString(),
        entry.attemptedAt ?? new Date().toISOString(),
        String(error.message).slice(0, 2000),
      );
    },
  };
}
