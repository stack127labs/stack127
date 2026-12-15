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
