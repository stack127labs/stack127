-- Remove four discontinued directories: /epp-status-codes, /tld-directory,
-- /keyboard-shortcuts and /cli-apps, with the CLI app tables behind the last one.
-- The shortcut and TLD datasets stay in the repository for the live tools.

-- Shared functions lose their CLI app branches. Everything else in them is the
-- live production definition from 15 December 2026, unchanged. Replacing a
-- function keeps its grants.
CREATE OR REPLACE FUNCTION public.stack127_app_category_count(p_slug text)
 RETURNS bigint
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog'
AS $function$
  select case when p_slug like 'self-host-apps/categories/%' then (
    select count(*) from public.self_host_apps app where app.published and app.self_hosting_status='self_hostable' and exists(
      select 1 from public.self_host_app_category_links link join public.self_host_app_categories category on category.id=link.category_id
      where link.app_id=app.id and category.slug=split_part(p_slug,'/',3))
  ) else 0 end
$function$;

CREATE OR REPLACE FUNCTION public.stack127_cache_source_revisions(p_types text[] DEFAULT NULL::text[], p_slugs text[] DEFAULT NULL::text[])
 RETURNS TABLE(entity_type text, slug text, fingerprint text)
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'public'
AS $function$
  select 'page', page.slug,
    md5(to_jsonb(page)::text || coalesce(to_jsonb(tool)::text, '') ||
      coalesce((select to_jsonb(course)::text from public.stack127_course_pages course where course.page_id=page.id), '') ||
      coalesce((select to_jsonb(lesson)::text from public.stack127_course_lessons lesson where lesson.page_id=page.id), '') ||
      coalesce((select string_agg((to_jsonb(lesson)-'row_updated_at')::text || registry.is_published::text, '' order by lesson.display_order) from public.stack127_course_lessons lesson join public.stack127_pages registry on registry.id=lesson.page_id where lesson.course_page_id=page.id), '') ||
      coalesce((select to_jsonb(directory)::text from public.stack127_directory_pages directory where directory.page_id=page.id), '') ||
      coalesce((select to_jsonb(catalog)::text from public.stack127_catalog_pages catalog
        where catalog.page_id = page.id), '') ||
      coalesce((select string_agg(to_jsonb(member)::text, '' order by member.tool_page_id)
        from public.stack127_tool_catalog_memberships member where member.catalog_page_id = page.id), ''))
  from public.stack127_pages page
  left join public.stack127_tool_pages tool on tool.page_id = page.id
  where (p_types is null or 'page' = any(p_types)) and (p_slugs is null or page.slug = any(p_slugs))
  union all
  select 'self_host_app', app.slug, md5(to_jsonb(app)::text ||
    coalesce((select string_agg(to_jsonb(resource)::text, '' order by to_jsonb(resource)::text)
      from public.self_host_app_resource_estimates resource where resource.app_id = app.id), '') ||
    coalesce((select string_agg(to_jsonb(inst)::text, '' order by to_jsonb(inst)::text)
      from public.self_host_app_install_options inst where inst.app_id = app.id), '') ||
    coalesce((select string_agg(to_jsonb(link)::text, '' order by link.category_id)
      from public.self_host_app_category_links link where link.app_id = app.id), ''))
  from public.self_host_apps app where app.published
    and (p_types is null or 'self_host_app' = any(p_types)) and (p_slugs is null or app.slug = any(p_slugs))
  union all
  select 'self_host_catalog', 'all', md5(
    coalesce((select string_agg(md5(to_jsonb(g)::text), '' order by g.id) from public.github_projects g), '') ||
    coalesce((select string_agg(md5(to_jsonb(c)::text), '' order by c.id) from public.self_host_app_categories c), ''))
  where (p_types is null or 'self_host_catalog' = any(p_types)) and (p_slugs is null or 'all' = any(p_slugs))
  union all
  select 'platform_fees', section.id, md5(to_jsonb(section)::text ||
    coalesce((select string_agg(to_jsonb(entry)::text, '' order by entry.id)
      from public.platform_fee_entries entry where entry.section_id = section.id), ''))
  from public.platform_fee_sections section
  where (p_types is null or 'platform_fees' = any(p_types)) and (p_slugs is null or section.id = any(p_slugs))
  union all
  -- Shared report inputs can affect any network's rankings or comparisons.
  -- Reading one maintained token avoids reserializing the publisher dataset.
  select 'ad_networks', network.slug, md5(state.revision::text || ':' || network.id::text)
  from public.ad_networks network
  cross join public.stack127_ad_network_source_revision state
  where (p_types is null or 'ad_networks'=any(p_types)) and (p_slugs is null or network.slug=any(p_slugs))
  union all
  select 'ad_networks', 'all', md5(state.revision::text)
  from public.stack127_ad_network_source_revision state
  where (p_types is null or 'ad_networks'=any(p_types)) and (p_slugs is null or 'all'=any(p_slugs))
  union all
  select 'launch_directories', 'launch-directories', md5(coalesce(string_agg(to_jsonb(directory)::text, '' order by directory.slug), ''))
  from public.launch_directories directory
  having (p_types is null or 'launch_directories' = any(p_types)) and (p_slugs is null or 'launch-directories' = any(p_slugs))
  union all
  select 'indie_hacker_apps', directory.slug, md5(directory.category || '|' || array_to_string(directory.jobs, ',') || '|' ||
    array_to_string(directory.sets, ',') || '|' ||
    coalesce((select string_agg(app.slug || ':' || array_to_string(app.jobs, ' ') || ':' || extract(epoch from app.updated_at)::text, ',' order by app.slug)
      from public.indie_hacker_apps app where app.category = directory.category and app.jobs && directory.jobs), ''))
  from public.indie_hacker_app_directories directory
  join public.stack127_pages page on page.slug = directory.slug and page.is_published
  where (p_types is null or 'indie_hacker_apps' = any(p_types)) and (p_slugs is null or directory.slug = any(p_slugs))
$function$;

CREATE OR REPLACE FUNCTION public.stack127_check_app_category_publication()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog'
AS $function$
begin
  if new.is_published and new.slug like 'self-host-apps/categories/%'
    and public.stack127_app_category_count(new.slug) < 15 then
    raise exception 'Category needs at least 15 published apps: %',new.slug;
  end if;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.stack127_directory_record_value(p_table text, p_row jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'pg_catalog'
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.stack127_queue_catalog_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$
begin
  perform public.stack127_enqueue_revalidation('self_host_catalog', 'all', tg_table_name);
  return null;
end;
$function$;

CREATE OR REPLACE FUNCTION public.stack127_touch_directory_records()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog'
AS $function$
declare
  changed jsonb[];
  value jsonb;
  owner_slug text;
  section_id text;
  slugs text[] := '{}';
  entities text[] := '{}';
  entity_slugs text[] := '{}';
  idx integer;
begin
  if tg_op = 'INSERT' then
    execute format('select array_agg(value) from (select public.stack127_directory_record_value(%L,to_jsonb(r)) value from new_rows r) records where value is not null',tg_table_name) into changed;
  elsif tg_op = 'DELETE' then
    execute format('select array_agg(value) from (select public.stack127_directory_record_value(%L,to_jsonb(r)) value from old_rows r) records where value is not null',tg_table_name) into changed;
  else
    execute format('with before as (select public.stack127_directory_record_value(%L,to_jsonb(r)) value from old_rows r),
      after as (select public.stack127_directory_record_value(%L,to_jsonb(r)) value from new_rows r),
      changes as ((select value from before except select value from after) union (select value from after except select value from before))
      select array_agg(value) from changes where value is not null',tg_table_name,tg_table_name) into changed;
  end if;
  if changed is null then return null; end if;
  foreach value in array changed loop
    case tg_table_name
      when 'platform_fee_sections','platform_fee_entries' then
        section_id := case when tg_table_name='platform_fee_sections' then value->>'id' else value->>'section_id' end;
        if tg_table_name='platform_fee_sections' then
          owner_slug := public.stack127_platform_fee_group_slug(value->>'group_name');
        else
          select public.stack127_platform_fee_group_slug(group_name) into owner_slug from public.platform_fee_sections where id=section_id;
        end if;
        slugs := slugs || array['platform-fees','platform-fees/' || owner_slug];
        entities := array_append(entities,'platform_fees'); entity_slugs := array_append(entity_slugs,section_id);
      when 'ad_networks','ad_network_publisher_relationships','ad_network_publishers' then
        if tg_table_name <> 'ad_network_publishers' or exists (
          select 1 from public.ad_network_publisher_relationships rel where rel.publisher_id=(value->>'id')::bigint and rel.status='confirmed'
        ) then slugs := array_append(slugs,'ad-networks'); end if;
        if tg_table_name='ad_networks' then
          owner_slug := value->>'slug';
          slugs := array_append(slugs,'ad-networks/' || owner_slug);
          entities := array_append(entities,'ad_networks'); entity_slugs := array_append(entity_slugs,owner_slug);
        else
          for owner_slug in
            select network.slug from public.ad_networks network where
              (tg_table_name='ad_network_publisher_relationships' and network.id=(value->>'ad_network_id')::bigint) or
              (tg_table_name='ad_network_publishers' and exists(select 1 from public.ad_network_publisher_relationships rel
                where rel.ad_network_id=network.id and rel.publisher_id=(value->>'id')::bigint and rel.status='confirmed'))
          loop
            slugs := array_append(slugs,'ad-networks/' || owner_slug);
            entities := array_append(entities,'ad_networks'); entity_slugs := array_append(entity_slugs,owner_slug);
          end loop;
        end if;
      when 'launch_directories' then
        slugs := array_append(slugs,'launch-directories');
        entities := array_append(entities,'launch_directories'); entity_slugs := array_append(entity_slugs,'launch-directories');
      when 'github_projects' then
        if exists(select 1 from public.self_host_apps app where app.github_project_id=(value->>'id')::uuid and app.published and app.self_hosting_status='self_hostable') then
          slugs := array_append(slugs,'self-host-apps');
          slugs := slugs || coalesce((select array_agg('self-host-apps/' || app.slug) from public.self_host_apps app
            where app.published and app.self_hosting_status='self_hostable' and (
              (tg_table_name='github_projects' and app.github_project_id=(value->>'id')::uuid) or
              (tg_table_name='self_host_app_categories' and exists(select 1 from public.self_host_app_category_links link
                where link.app_id=app.id and link.category_id=(value->>'id')::uuid))
            )), '{}'::text[]);
          entities := array_append(entities,'self_host_catalog'); entity_slugs := array_append(entity_slugs,'all');
        end if;
      when 'self_host_app_categories' then
        if exists(select 1 from public.self_host_app_category_links link join public.self_host_apps app on app.id=link.app_id
          where link.category_id=(value->>'id')::uuid and app.published and app.self_hosting_status='self_hostable') then
          slugs := array_append(slugs,'self-host-apps');
          slugs := slugs || coalesce((select array_agg('self-host-apps/' || app.slug) from public.self_host_apps app
            where app.published and app.self_hosting_status='self_hostable' and (
              (tg_table_name='github_projects' and app.github_project_id=(value->>'id')::uuid) or
              (tg_table_name='self_host_app_categories' and exists(select 1 from public.self_host_app_category_links link
                where link.app_id=app.id and link.category_id=(value->>'id')::uuid))
            )), '{}'::text[]);
          entities := array_append(entities,'self_host_catalog'); entity_slugs := array_append(entity_slugs,'all');
        end if;
      else
        if tg_table_name='self_host_apps' then owner_slug := value->>'slug';
        else
          select app.slug into owner_slug from public.self_host_apps app where app.id=(value->>'app_id')::uuid
            and app.published and app.self_hosting_status='self_hostable';
        end if;
        if owner_slug is not null then
          slugs := slugs || array['self-host-apps','self-host-apps/' || owner_slug];
          entities := array_append(entities,'self_host_app'); entity_slugs := array_append(entity_slugs,owner_slug);
        end if;
    end case;

    -- Both transition snapshots preserve removed memberships and old category slugs.
    if tg_table_name = 'self_host_app_categories' then
      slugs := array_append(slugs, 'self-host-apps/categories/' || (value->>'slug'));
    elsif tg_table_name = 'self_host_app_category_links' then
      slugs := slugs || coalesce((select array_agg('self-host-apps/categories/' || category.slug)
        from public.self_host_app_categories category where category.id=(value->>'category_id')::uuid
        and exists(select 1 from public.self_host_apps app where app.id=(value->>'app_id')::uuid
          and app.published and app.self_hosting_status='self_hostable')), '{}'::text[]);
    elsif tg_table_name in ('self_host_apps','self_host_app_resource_estimates','self_host_app_install_options','github_projects') then
      slugs := slugs || coalesce((select array_agg(distinct 'self-host-apps/categories/' || category.slug)
        from public.self_host_app_categories category join public.self_host_app_category_links link on link.category_id=category.id
        where (tg_table_name='self_host_apps' and link.app_id=(value->>'id')::uuid)
           or (tg_table_name in ('self_host_app_resource_estimates','self_host_app_install_options') and link.app_id=(value->>'app_id')::uuid
             and exists(select 1 from public.self_host_apps app where app.id=link.app_id and app.published and app.self_hosting_status='self_hostable'))
           or (tg_table_name='github_projects' and exists(select 1 from public.self_host_apps app where app.id=link.app_id
             and app.published and app.self_hosting_status='self_hostable' and app.github_project_id=(value->>'id')::uuid))), '{}'::text[]);
    end if;
  end loop;
  for owner_slug in select distinct unnest(slugs) order by 1 loop
    if owner_slug like 'self-host-apps/categories/%' then
      -- Drafts and absent rows need neither retirement counts nor page touches.
      if not exists(select 1 from public.stack127_pages where slug=owner_slug and is_published) then
        continue;
      end if;
      if public.stack127_app_category_count(owner_slug) < 15 then
        -- Falling below the threshold retires a page; growth never auto-publishes it.
        update public.stack127_pages set is_published=false,published_at=null,updated_at=null where slug=owner_slug and is_published;
      end if;
    end if;
    perform public.stack127_touch_page(owner_slug,tg_table_name);
  end loop;
  for idx in select distinct on (entities[n],entity_slugs[n]) n from generate_subscripts(entities,1) n loop
    perform public.stack127_enqueue_revalidation(entities[idx],entity_slugs[idx],tg_table_name);
  end loop;
  return null;
end;
$function$;

-- Registry and family rows. The deletion events stay queued so the cache worker
-- confirms each URL is gone.
delete from public.stack127_directory_record_state
where page_id in (select id from public.stack127_pages where slug in ('epp-status-codes', 'tld-directory', 'keyboard-shortcuts', 'cli-apps')
  or slug like 'keyboard-shortcuts/%' or slug like 'cli-apps/%');
delete from public.stack127_directory_pages
where page_id in (select id from public.stack127_pages where slug in ('epp-status-codes', 'tld-directory', 'keyboard-shortcuts', 'cli-apps')
  or slug like 'keyboard-shortcuts/%' or slug like 'cli-apps/%');
delete from public.stack127_pages where slug in ('epp-status-codes', 'tld-directory', 'keyboard-shortcuts', 'cli-apps')
  or slug like 'keyboard-shortcuts/%' or slug like 'cli-apps/%';

-- The released cache worker no longer knows this event type.
delete from public.stack127_revalidation_events where entity_type = 'cli_apps';
delete from public.stack127_cache_processed where entity_type = 'cli_apps';

drop function if exists public.stack127_queue_cli_change();
drop table if exists public.terminal_app_field_sources, public.terminal_app_candidates,
  public.terminal_app_import_runs, public.terminal_apps;
drop type if exists public.terminal_app_candidate_status, public.terminal_app_maintenance_status,
  public.terminal_app_pricing_model, public.terminal_app_source_model;

-- GitHub projects that no self-host app uses. Their star history cascades.
delete from public.github_projects project
where not exists (select 1 from public.self_host_apps app where app.github_project_id = project.id);
