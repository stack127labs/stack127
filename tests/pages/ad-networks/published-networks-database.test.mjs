import assert from 'node:assert/strict';
import test from 'node:test';
import pg from 'pg';
import {adNetworksLibrary} from './loader-harness.mjs';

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
