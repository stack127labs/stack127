-- The data API and MCP read only networks whose page ad-networks/<slug> is published,
-- matching the website. A new network (such as Dokira) stays out of every answer,
-- count and site membership until its page is published. Collectors keep reading
-- the public tables. Columns and their order are unchanged. Excluding the few hidden ids
-- ("<> all") keeps the planner's row estimates and join plans as before.
begin;
set local lock_timeout='10s';
set local statement_timeout='120s';

create or replace view stack127_data.ad_networks with (security_barrier=true) as
  select id,slug,name,official_url,summary from public.ad_networks n
  where exists(select 1 from public.stack127_pages page
    where page.slug='ad-networks/'||n.slug and page.is_published);

create or replace view stack127_data.ad_network_publisher_relationships with (security_barrier=true) as
  select ad_network_id,publisher_id,status,relationship_type,first_confirmed_at,last_confirmed_at,ended_at
  from public.ad_network_publisher_relationships
  where status in ('confirmed','stale','ended') and ad_network_id<>all(array(select hidden.id from public.ad_networks hidden where not exists(select 1 from public.stack127_pages page
    where page.slug='ad-networks/'||hidden.slug and page.is_published)));

create or replace view stack127_data.ad_network_publishers with (security_barrier=true) as
  select id,normalized_domain,niche,platform,domain_created_on,traffic_group,last_successful_check_at,
    case when ads_txt_summary is not null then jsonb_build_object(
      'lines',ads_txt_summary->'lines','direct',ads_txt_summary->'direct',
      'reseller',ads_txt_summary->'reseller','invalid',ads_txt_summary->'invalid',
      'top_sellers',ads_txt_summary->'top_sellers') end as ads_txt_summary,
    p.domain_rating,p.domain_rating_checked_on
  from public.ad_network_publishers p
  where exists(select 1 from stack127_data.ad_network_publisher_relationships r where r.publisher_id=p.id);

create or replace view stack127_data.ad_network_relationship_events with (security_barrier=true) as
  select ad_network_id,publisher_id,event,observed_at,relationship_type
  from public.ad_network_relationship_events
  where event in ('joined','left','newly_found') and ad_network_id<>all(array(select hidden.id from public.ad_networks hidden where not exists(select 1 from public.stack127_pages page
    where page.slug='ad-networks/'||hidden.slug and page.is_published)));

create or replace view stack127_data.ad_network_daily_counts with (security_barrier=true) as
  select ad_network_id,snapshot_on,listed_count,confirmed_count,stale_count,captured_at
  from public.ad_network_daily_counts where ad_network_id<>all(array(select hidden.id from public.ad_networks hidden where not exists(select 1 from public.stack127_pages page
    where page.slug='ad-networks/'||hidden.slug and page.is_published)));

-- The summary counts only sites the publishers view can return (at least one published
-- network) and dates only from published networks, so a hidden network moves no total or date.
-- One grouped pass over the relationships keeps it to a single hash join.
create or replace view stack127_data.dataset_summary with (security_barrier=true) as
  with visible as materialized (
    select publisher_id,bool_or(status in ('confirmed','stale')) as listed
    from public.ad_network_publisher_relationships
    where status in ('confirmed','stale','ended') and ad_network_id<>all(array(select hidden.id from public.ad_networks hidden where not exists(select 1 from public.stack127_pages page
      where page.slug='ad-networks/'||hidden.slug and page.is_published)))
    group by publisher_id
  ) select count(*) filter(where p.last_successful_check_at is not null)::int as sites_checked,
    min(p.last_successful_check_at) as oldest_site_check,max(p.last_successful_check_at) as newest_site_check,
    greatest(max(p.last_successful_check_at),(select max(observed_at) from public.ad_network_relationship_events
      where ad_network_id<>all(array(select hidden.id from public.ad_networks hidden where not exists(select 1 from public.stack127_pages page
        where page.slug='ad-networks/'||hidden.slug and page.is_published)))),
      (select max(captured_at) from stack127_data.ad_network_daily_counts)) as as_of,
    count(*) filter(where p.domain_rating is not null and v.listed)::int as domain_rating_base,
    count(*) filter(where v.listed)::int as domain_rating_total
  from public.ad_network_publishers p join visible v on v.publisher_id=p.id;

revoke all on all tables in schema stack127_data from public,anon,authenticated;
commit;
