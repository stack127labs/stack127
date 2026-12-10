// The "How fresh is this data?" line on the directory page: how many live sites we checked this
// week, how many are confirmed, and how many new sites we found last week.
import { query } from "../db.ts";
import { memo } from "../memo.ts";
import { PUBLIC_EVENTS, PUBLIC_RELATIONSHIPS, share } from "./sql.ts";

export const getFreshness = memo(async () => {
  const result = await query<{
    live: number;
    confirmed: number;
    checked: number;
    new_last_week: number;
  }>(
    `with live as materialized (
      select p.id,p.last_successful_check_at as checked_at,
        bool_or(r.status='confirmed') as confirmed
      from public.ad_network_publishers p join ${PUBLIC_RELATIONSHIPS} r on r.publisher_id=p.id
      where r.status in ('confirmed','stale') group by p.id,p.last_successful_check_at
    ), first_listed as (
      select publisher_id,min(observed_at) as first_seen_at from ${PUBLIC_EVENTS}
      where event='newly_found' group by publisher_id
    )
    select count(*)::int as live,count(*) filter (where confirmed)::int as confirmed,
      count(*) filter (where checked_at>=now()-interval '7 days')::int as checked,
      (select count(*)::int from first_listed
        where first_seen_at>=date_trunc('week',now() at time zone 'UTC')-interval '7 days'
          and first_seen_at<date_trunc('week',now() at time zone 'UTC')) as new_last_week
    from live`,
  );
  const row = result.rows[0];
  return {
    checkedShare: row.live ? share(row.checked, row.live) : null,
    confirmedShare: row.live ? share(row.confirmed, row.live) : null,
    // data-gate: real new-site observations only; a week with none shows no number.
    newLastWeek: row.new_last_week || null,
  };
});
