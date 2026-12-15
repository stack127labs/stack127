begin;
set local lock_timeout = '10s';
set local statement_timeout = '120s';

-- Daily closed-issues and merged-PR snapshots on github_project_star_history (0 extra API calls).
alter table public.github_project_star_history
  add column if not exists closed_issues integer,
  add column if not exists merged_prs integer;

do $$ begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.github_project_star_history'::regclass
      and conname = 'github_project_star_history_closed_issues_check'
  ) then
    alter table public.github_project_star_history
      add constraint github_project_star_history_closed_issues_check check (closed_issues >= 0) not valid;
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.github_project_star_history'::regclass
      and conname = 'github_project_star_history_merged_prs_check'
  ) then
    alter table public.github_project_star_history
      add constraint github_project_star_history_merged_prs_check check (merged_prs >= 0) not valid;
  end if;
end $$;

-- Seed same-day baseline counts where checked_at matches recorded_on.
update public.github_project_star_history h
set
  closed_issues = coalesce(h.closed_issues, gp.closed_issues_count),
  merged_prs = coalesce(h.merged_prs, gp.merged_prs_count)
from public.github_projects gp
where gp.id = h.github_project_id
  and gp.checked_at is not null
  and (gp.checked_at at time zone 'UTC')::date = h.recorded_on
  and (
    (h.closed_issues is null and gp.closed_issues_count is not null)
    or (h.merged_prs is null and gp.merged_prs_count is not null)
  );

commit;

begin;
set local lock_timeout = '10s';
set local statement_timeout = '120s';
do $$
declare
  rec record;
begin
  for rec in
    select conrelid::regclass as tbl, conname
    from pg_constraint
    where conrelid = 'public.github_project_star_history'::regclass
      and conname in (
        'github_project_star_history_closed_issues_check',
        'github_project_star_history_merged_prs_check'
      )
      and not convalidated
  loop
    execute format('alter table %s validate constraint %I', rec.tbl, rec.conname);
  end loop;
end $$;
commit;
