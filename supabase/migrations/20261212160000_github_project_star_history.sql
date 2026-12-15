begin;
set local lock_timeout = '10s';
set local statement_timeout = '120s';

create table if not exists public.github_project_star_history (
  github_project_id uuid not null references public.github_projects (id) on delete cascade,
  recorded_on date not null,
  stars integer not null check (stars >= 0),
  recorded_at timestamptz not null default now(),
  primary key (github_project_id, recorded_on)
);

create index if not exists github_project_star_history_recorded_on_idx
  on public.github_project_star_history (recorded_on desc);

comment on table public.github_project_star_history is
  'One GitHub star count per project per UTC day, written by the GitHub fact refresh.';

-- Backend-only data. github_projects already revalidates pages when stars change.
alter table public.github_project_star_history enable row level security;
revoke all on public.github_project_star_history from public, anon, authenticated;
grant select, insert, update on public.github_project_star_history to service_role;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'stack127_app') then
    grant select, insert, update on public.github_project_star_history to stack127_app;
    if not exists (
      select 1 from pg_policies
      where schemaname = 'public' and tablename = 'github_project_star_history'
        and policyname = 'stack127_backend_access'
    ) then
      create policy stack127_backend_access on public.github_project_star_history
        for all to stack127_app using (true) with check (true);
    end if;
  end if;
end;
$$;

-- Baseline from the last successful refresh of each project.
insert into public.github_project_star_history (github_project_id, recorded_on, stars, recorded_at)
select id, (checked_at at time zone 'UTC')::date, stars, checked_at
from public.github_projects
where stars is not null and stars >= 0 and checked_at is not null
on conflict (github_project_id, recorded_on) do nothing;

commit;
