begin;
set local lock_timeout = '10s';
set local statement_timeout = '120s';

-- 1. Extended GitHub telemetry columns on github_projects.
alter table public.github_projects
  add column if not exists recent_releases jsonb,
  add column if not exists commit_activity jsonb,
  add column if not exists commit_activity_checked_at timestamptz,
  add column if not exists closed_issues_count integer,
  add column if not exists merged_prs_count integer,
  add column if not exists contributors_count integer,
  add column if not exists contributors_checked_at timestamptz,
  add column if not exists funding_links jsonb;

do $$ begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.github_projects'::regclass and conname = 'github_projects_closed_issues_count_check') then
    alter table public.github_projects add constraint github_projects_closed_issues_count_check check (closed_issues_count >= 0) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.github_projects'::regclass and conname = 'github_projects_merged_prs_count_check') then
    alter table public.github_projects add constraint github_projects_merged_prs_count_check check (merged_prs_count >= 0) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.github_projects'::regclass and conname = 'github_projects_contributors_count_check') then
    alter table public.github_projects add constraint github_projects_contributors_count_check check (contributors_count >= 0) not valid;
  end if;
end $$;

create index if not exists github_projects_activity_checked_idx
  on public.github_projects (commit_activity_checked_at nulls first);

comment on column public.github_projects.recent_releases is
  'Last up to 10 GitHub releases ({tag, name, published_at, url, is_prerelease}), captured in the GraphQL fact refresh.';
comment on column public.github_projects.commit_activity is
  '52-week GitHub commit activity summary ({total_52w, active_weeks_52w, weeks:[{week, total, days}]}).';
comment on column public.github_projects.funding_links is
  'Public sponsor and funding links ({platform, url}) reported by GitHub GraphQL.';

-- 2. Additional daily counters on github_project_star_history (0 extra API calls).
alter table public.github_project_star_history
  add column if not exists forks integer,
  add column if not exists open_issues integer,
  add column if not exists watchers integer;

do $$ begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.github_project_star_history'::regclass and conname = 'github_project_star_history_forks_check') then
    alter table public.github_project_star_history add constraint github_project_star_history_forks_check check (forks >= 0) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.github_project_star_history'::regclass and conname = 'github_project_star_history_open_issues_check') then
    alter table public.github_project_star_history add constraint github_project_star_history_open_issues_check check (open_issues >= 0) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.github_project_star_history'::regclass and conname = 'github_project_star_history_watchers_check') then
    alter table public.github_project_star_history add constraint github_project_star_history_watchers_check check (watchers >= 0) not valid;
  end if;
end $$;

-- Seed same-day baseline counts where checked_at matches recorded_on.
update public.github_project_star_history h
set
  forks = coalesce(h.forks, gp.forks),
  open_issues = coalesce(h.open_issues, gp.open_issues),
  watchers = coalesce(h.watchers, gp.watchers)
from public.github_projects gp
where gp.id = h.github_project_id
  and gp.checked_at is not null
  and h.recorded_on = (gp.checked_at at time zone 'UTC')::date
  and (
    (h.forks is null and gp.forks is not null and gp.forks >= 0) or
    (h.open_issues is null and gp.open_issues is not null and gp.open_issues >= 0) or
    (h.watchers is null and gp.watchers is not null and gp.watchers >= 0)
  );

-- 3. Container registry, homelab specs, non-GitHub telemetry, and catalog signals on self_host_apps.
alter table public.self_host_apps
  add column if not exists docker_registry text,
  add column if not exists docker_pull_count bigint,
  add column if not exists docker_pull_gain_30d bigint,
  add column if not exists docker_star_count integer,
  add column if not exists docker_arches text[] not null default '{}',
  add column if not exists docker_image_size_mb integer,
  add column if not exists docker_image_updated_at timestamptz,
  add column if not exists docker_checked_at timestamptz,
  add column if not exists docker_last_attempt_at timestamptz,
  add column if not exists docker_consecutive_failures integer not null default 0,
  add column if not exists default_port text,
  add column if not exists gpu_support text,
  add column if not exists auth_methods text[] not null default '{}',
  add column if not exists source_recent_releases jsonb,
  add column if not exists source_commit_activity jsonb,
  add column if not exists unraid_downloads bigint,
  add column if not exists catalog_versions jsonb;

do $$ begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.self_host_apps'::regclass and conname = 'self_host_apps_docker_registry_check') then
    alter table public.self_host_apps add constraint self_host_apps_docker_registry_check
      check (docker_registry in ('docker_hub', 'ghcr', 'lscr', 'quay', 'gitlab', 'codeberg', 'other')) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.self_host_apps'::regclass and conname = 'self_host_apps_docker_pull_count_check') then
    alter table public.self_host_apps add constraint self_host_apps_docker_pull_count_check check (docker_pull_count >= 0) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.self_host_apps'::regclass and conname = 'self_host_apps_docker_star_count_check') then
    alter table public.self_host_apps add constraint self_host_apps_docker_star_count_check check (docker_star_count >= 0) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.self_host_apps'::regclass and conname = 'self_host_apps_docker_image_size_mb_check') then
    alter table public.self_host_apps add constraint self_host_apps_docker_image_size_mb_check check (docker_image_size_mb >= 0) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.self_host_apps'::regclass and conname = 'self_host_apps_docker_consecutive_failures_check') then
    alter table public.self_host_apps add constraint self_host_apps_docker_consecutive_failures_check check (docker_consecutive_failures >= 0) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.self_host_apps'::regclass and conname = 'self_host_apps_gpu_support_check') then
    alter table public.self_host_apps add constraint self_host_apps_gpu_support_check
      check (gpu_support in ('none', 'optional', 'required', 'unknown')) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.self_host_apps'::regclass and conname = 'self_host_apps_unraid_downloads_check') then
    alter table public.self_host_apps add constraint self_host_apps_unraid_downloads_check check (unraid_downloads >= 0) not valid;
  end if;
end $$;

create index if not exists self_host_apps_docker_queue_idx
  on public.self_host_apps ((greatest(docker_last_attempt_at, docker_checked_at)) nulls first)
  where published = true and self_hosting_status = 'self_hostable';

create index if not exists self_host_apps_docker_arches_gin_idx
  on public.self_host_apps using gin (docker_arches);

create index if not exists self_host_apps_auth_methods_gin_idx
  on public.self_host_apps using gin (auth_methods);

-- 4. Unified daily metrics table for Docker pulls, Unraid downloads, and non-GitHub repo counters.
create table if not exists public.self_host_app_daily_metrics (
  app_id uuid not null references public.self_host_apps (id) on delete cascade,
  recorded_on date not null,
  docker_pulls bigint check (docker_pulls >= 0),
  docker_stars integer check (docker_stars >= 0),
  unraid_downloads bigint check (unraid_downloads >= 0),
  source_stars integer check (source_stars >= 0),
  source_forks integer check (source_forks >= 0),
  source_open_issues integer check (source_open_issues >= 0),
  recorded_at timestamptz not null default now(),
  primary key (app_id, recorded_on)
);

create index if not exists self_host_app_daily_metrics_recorded_on_idx
  on public.self_host_app_daily_metrics (recorded_on desc);

comment on table public.self_host_app_daily_metrics is
  'One UTC daily telemetry snapshot per self-host app (Docker pulls/stars, Unraid downloads, and non-GitHub source counters).';

alter table public.self_host_app_daily_metrics enable row level security;
revoke all on public.self_host_app_daily_metrics from public, anon, authenticated;
grant select, insert, update on public.self_host_app_daily_metrics to service_role;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'stack127_app') then
    grant select, insert, update on public.self_host_app_daily_metrics to stack127_app;
    if not exists (
      select 1 from pg_policies
      where schemaname = 'public' and tablename = 'self_host_app_daily_metrics'
        and policyname = 'stack127_backend_access'
    ) then
      create policy stack127_backend_access on public.self_host_app_daily_metrics
        for all to stack127_app using (true) with check (true);
    end if;
  end if;
end;
$$;

-- Seed baseline daily rows for non-GitHub apps that already have source metrics.
insert into public.self_host_app_daily_metrics (
  app_id, recorded_on, source_stars, source_forks, source_open_issues, recorded_at
)
select
  id,
  (source_checked_at at time zone 'UTC')::date,
  case when source_stars >= 0 then source_stars else null end,
  case when source_forks >= 0 then source_forks else null end,
  case when source_open_issues >= 0 then source_open_issues else null end,
  source_checked_at
from public.self_host_apps
where source_code_host in ('gitlab', 'codeberg', 'gitea', 'forgejo', 'framagit')
  and source_checked_at is not null
  and (source_stars is not null or source_forks is not null or source_open_issues is not null)
on conflict (app_id, recorded_on) do nothing;

-- 5. Keep volatile/detail-only telemetry writes from enqueuing static Cloudflare directory rebuilds.
create or replace function public.stack127_directory_record_value(p_table text, p_row jsonb)
returns jsonb language plpgsql immutable security invoker set search_path = pg_catalog as $$
begin
  case p_table
    when 'ad_network_publishers' then
      return p_row - array['created_at','updated_at','next_check_at','lease_until','verification_priority','check_attempt_count','consecutive_failures','last_discovered_at','ads_txt_hash','ads_txt_etag','ads_txt_last_modified','domain_rating','domain_rating_checked_on'];
    when 'ad_network_publisher_relationships' then
      if p_row->>'status' not in ('confirmed','stale','ended') then return null; end if;
      -- Verification mix and retained manager evidence are public report inputs.
      return (p_row - array['created_at','updated_at','consecutive_misses','first_missed_at','last_missed_at','evidence'])
        || jsonb_build_object('manager_evidence',jsonb_build_object(
          'manager_domain',p_row->'evidence'->'manager_domain',
          'matched_signal',p_row->'evidence'->'matched_signal'));
    when 'ad_networks' then
      return jsonb_build_object('id',p_row->'id','slug',p_row->'slug','name',p_row->'name',
        'official_url',p_row->'official_url','summary',p_row->'summary',
        'manager_domains',p_row->'manager_domains','ad_system_domains',p_row->'ad_system_domains');
    when 'launch_directories' then
      if p_row->>'is_published' <> 'true' then return null; end if;
      return p_row - array['created_at','updated_at','research_notes'];
    when 'terminal_apps' then
      if p_row->>'published' <> 'true' then return null; end if;
      return p_row - array['created_at','updated_at','self_host_app_id'];
    when 'self_host_apps' then
      if p_row->>'published' <> 'true' or p_row->>'self_hosting_status' <> 'self_hostable' then return null; end if;
      return p_row - array['created_at','updated_at','data_checked_at','data_confidence','data_source_urls',
        'source_repo_id','github_repo_id','github_node_id','github_full_name','github_owner_type',
        'source_full_name','source_watchers','source_open_issues','source_languages','source_updated_at',
        'source_default_branch','source_repo_size_kb','source_disabled','source_is_fork','source_is_template',
        'github_watchers','github_open_issues','github_languages','github_updated_at','github_default_branch',
        'github_repo_size_kb','github_disabled','github_is_fork','github_is_template',
        'docker_registry','docker_pull_count','docker_pull_gain_30d','docker_star_count','docker_arches',
        'docker_image_size_mb','docker_image_updated_at','docker_checked_at','docker_last_attempt_at',
        'docker_consecutive_failures','default_port','gpu_support','auth_methods',
        'source_recent_releases','source_commit_activity','unraid_downloads','catalog_versions'];
    when 'github_projects' then
      return jsonb_build_object('id',p_row->'id','owner',p_row->'owner','repo',p_row->'repo',
        'stars',p_row->'stars','forks',p_row->'forks','primary_language',p_row->'primary_language','topics',p_row->'topics',
        'created_at',p_row->'created_at','pushed_at',p_row->'pushed_at','latest_release',p_row->'latest_release',
        'latest_release_at',p_row->'latest_release_at','last_commit_at',p_row->'last_commit_at',
        'checked_at',p_row->'checked_at','archived',p_row->'archived');
    when 'self_host_app_install_options' then
      return jsonb_build_object('app_id',p_row->'app_id','options',p_row->'options');
    else
      return p_row - array['created_at','updated_at','row_updated_at'];
  end case;
end;
$$;

revoke all on function public.stack127_directory_record_value(text, jsonb) from public, anon, authenticated;
grant execute on function public.stack127_directory_record_value(text, jsonb) to service_role;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'stack127_app') then
    grant execute on function public.stack127_directory_record_value(text, jsonb) to stack127_app;
  end if;
end $$;

commit;

-- Validate check constraints in a separate transaction under SHARE UPDATE EXCLUSIVE.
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
    where conname in (
      'github_projects_closed_issues_count_check',
      'github_projects_merged_prs_count_check',
      'github_projects_contributors_count_check',
      'github_project_star_history_forks_check',
      'github_project_star_history_open_issues_check',
      'github_project_star_history_watchers_check',
      'self_host_apps_docker_registry_check',
      'self_host_apps_docker_pull_count_check',
      'self_host_apps_docker_star_count_check',
      'self_host_apps_docker_image_size_mb_check',
      'self_host_apps_docker_consecutive_failures_check',
      'self_host_apps_gpu_support_check',
      'self_host_apps_unraid_downloads_check'
    )
      and not convalidated
  loop
    execute format('alter table %s validate constraint %I', rec.tbl, rec.conname);
  end loop;
end $$;
commit;
