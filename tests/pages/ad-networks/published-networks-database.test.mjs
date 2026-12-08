import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import pg from 'pg';
import {adNetworksLibrary} from './loader-harness.mjs';
import {readCopyCountMetrics} from '../../../scripts/ad-networks/refresh-copy-counts.mjs';

// Read-only: a network row without a published `ad-networks/<slug>` page must stay out of public lists.
const connectionString=process.env.DATABASE_POOLER_URL||process.env.DATABASE_URL;
test('public network list shows only networks whose page is published', {skip:!connectionString}, async()=>{
  const client=new pg.Client({connectionString,connectionTimeoutMillis:15000,
    options:'-c default_transaction_read_only=on -c statement_timeout=60000'});
  await client.connect();
  try {
    const library=adNetworksLibrary((sql,values)=>client.query(sql,values));
    const {rows}=await client.query(`select n.slug,coalesce(page.is_published,false) as published
      from public.ad_networks n left join public.stack127_pages page on page.slug='ad-networks/'||n.slug order by n.slug`);
    const listed=(await library.listAdNetworks()).map(network=>network.slug).sort();
    assert.deepEqual(listed,rows.filter(row=>row.published).map(row=>row.slug));
    assert.ok(listed.length>0,'at least one published network is listed');
    for (const row of rows.filter(row=>!row.published)) {
      assert.equal(await library.getAdNetwork(row.slug),null,`${row.slug} must stay hidden until its page is published`);
    }
  } finally {await client.end();}
});

// Fixture checks: every table is a transaction-local temporary copy, rolled back at the end,
// so no stored data is read or changed. Network c is hidden: its page is not published.
const temporary=sql=>sql.replaceAll(/\bpublic\.(ad_network_[a-z_]+|ad_networks|stack127_pages)\b/g,'pg_temp.$1')
  .replaceAll(/\bstack127_data\.(\w+)/g,'pg_temp.data_$1');
async function withFixture(run) {
  const client=new pg.Client({connectionString,connectionTimeoutMillis:15000,options:'-c statement_timeout=60000'});
  await client.connect();
  try {
    await client.query('begin');
    await client.query(`
      create temporary table ad_networks(id bigint primary key,slug text,name text,official_url text,summary text) on commit drop;
      create temporary table stack127_pages(slug text,is_published boolean) on commit drop;
      create temporary table ad_network_publishers(id bigint primary key,niche text,
        last_successful_check_at timestamptz,domain_rating int) on commit drop;
      create temporary table ad_network_publisher_relationships(ad_network_id bigint,publisher_id bigint,status text,
        relationship_type text,first_confirmed_at timestamptz,last_confirmed_at timestamptz,ended_at timestamptz) on commit drop;
      create temporary table ad_network_relationship_events(ad_network_id bigint,publisher_id bigint,event text,
        observed_at timestamptz,relationship_type text) on commit drop;
      create temporary table ad_network_daily_counts(ad_network_id bigint,snapshot_on date,listed_count int,
        confirmed_count int,stale_count int,captured_at timestamptz) on commit drop;
      insert into ad_networks(id,slug,name) values(1,'a','A'),(2,'b','B'),(3,'c','C');
      insert into stack127_pages values('ad-networks/a',true),('ad-networks/b',true),('ad-networks/c',false);`);
    return await run({query:(sql,values)=>client.query(temporary(sql),values)},client);
  } finally {await client.query('rollback').catch(()=>{});await client.end();}
}

test('copy totals count only published networks and their sites; per-network counts keep drafts', {skip:!connectionString}, async()=>{
  await withFixture(async(db,client)=>{
    await client.query(`insert into ad_network_publishers(id,niche) values(1,'food'),(2,'food'),(3,null),(4,'tech');
      insert into ad_network_publisher_relationships(ad_network_id,publisher_id,status) values
        (1,1,'confirmed'),(3,2,'confirmed'),(2,3,'stale'),(3,3,'confirmed'),(1,4,'ended');`);
    assert.deepEqual(await readCopyCountMetrics(db),
      {network_count:2,listed:2,classified:1,networks:{a:1,b:1,c:2},niches:{food:1}});
  });
});

test('a move into both a published and a hidden network stays ambiguous, not a switch', {skip:!connectionString}, async()=>{
  await withFixture(async(db,client)=>{
    const manager='primary_or_exclusive_manager';
    await client.query(`insert into ad_network_publishers(id) values(1),(2),(3),(4);
      insert into ad_network_relationship_events values
        (1,1,'left','2026-11-20','${manager}'),(2,1,'joined','2026-11-21','${manager}'),(3,1,'joined','2026-11-22','${manager}'),
        (1,2,'left','2026-11-20','${manager}'),(2,2,'joined','2026-11-21','${manager}'),
        (3,3,'left','2026-11-20','${manager}'),(2,3,'joined','2026-11-21','${manager}'),
        (1,4,'left','2026-11-20','${manager}'),(3,4,'left','2026-11-20','${manager}'),(2,4,'joined','2026-11-21','${manager}');`);
    const library=adNetworksLibrary(db.query);
    // Site 1 joined b and hidden c together: ambiguous. Site 3 left hidden c: not shown.
    // Site 4 left a and hidden c together, then joined b: ambiguous.
    assert.deepEqual(JSON.parse(JSON.stringify(await library.loadAdNetworkSwitches(null,null,'2026-12-08'))),
      [{from:{slug:'a',name:'A'},to:{slug:'b',name:'B'},count:1}]);
  });
});

test('data API summary leaves out hidden-only sites and hidden network dates', {skip:!connectionString}, async()=>{
  const migration=fs.readFileSync(new URL('../../../supabase/migrations/20261208130000_hide_unpublished_ad_networks_in_data_api.sql',import.meta.url),'utf8');
  const views=[...migration.matchAll(/create or replace view stack127_data\.(\w+)[\s\S]*?;\n/g)]
    .filter(([,name])=>['ad_network_publisher_relationships','ad_network_daily_counts','dataset_summary'].includes(name))
    .map(([sql])=>temporary(sql).replace(/create or replace view pg_temp\./,'create temporary view '));
  assert.equal(views.length,3);
  await withFixture(async(db,client)=>{
    for (const sql of views) await client.query(sql);
    await client.query(`insert into ad_network_publishers(id,last_successful_check_at,domain_rating) values
        (1,'2026-12-01',50),(2,'2026-12-05',60);
      insert into ad_network_publisher_relationships(ad_network_id,publisher_id,status) values(1,1,'confirmed'),(3,2,'confirmed');
      insert into ad_network_relationship_events values(1,1,'joined','2026-11-30',null),(3,2,'joined','2026-12-06',null);
      insert into ad_network_daily_counts(ad_network_id,snapshot_on,captured_at) values(1,'2026-12-02','2026-12-02'),(3,'2026-12-07','2026-12-07');`);
    const {rows:[summary]}=await client.query(`select sites_checked,newest_site_check::date::text as newest,as_of::date::text as as_of,
      domain_rating_base,domain_rating_total from pg_temp.data_dataset_summary`);
    assert.deepEqual({...summary},{sites_checked:1,newest:'2026-12-01',as_of:'2026-12-02',domain_rating_base:1,domain_rating_total:1});
  });
});
