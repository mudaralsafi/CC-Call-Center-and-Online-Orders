// An isolated in-memory database. Requires @electric-sql/pglite on the Node module path.
const { PGlite } = require('@electric-sql/pglite');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const migration = name => readFileSync(path.resolve(__dirname, '../../staging-v10.73-v5.62/backend-supabase/migrations', name + '.sql'), 'utf8');

async function run() {
  const db = new PGlite();
  const account = '00000000-0000-4000-8000-000000000001';
  const session = '00000000-0000-4000-8000-000000000002';
  const customer = '00000000-0000-4000-8000-000000000003';
  const otherCustomer = '00000000-0000-4000-8000-000000000004';
  const query = async sql => (await db.query(sql)).rows;
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role;
      create schema auth; create schema private;
      create table auth.users(id uuid primary key);
      create table auth.sessions(id uuid primary key, user_id uuid references auth.users on delete cascade);
      create function auth.jwt() returns jsonb language sql as $$ select current_setting('request.jwt.claims',true)::jsonb $$;
      create function auth.uid() returns uuid language sql as $$ select (auth.jwt()->>'sub')::uuid $$;
      create table cc_customers_core(id uuid primary key, auth_user_id uuid unique references auth.users on delete set null,
        website_birth_date date, website_gender text, updated_at timestamptz);
      create table cc_customer_addresses_core(id uuid primary key default gen_random_uuid(), customer_id uuid references cc_customers_core);
      create table cc_orders(order_id text primary key, order_no text, status text, snapshot jsonb, customer_id uuid references cc_customers_core,
        source_code text, created_at timestamptz, updated_at timestamptz);
      create table cc_orders_core(id bigint primary key, order_no bigint, status text, customer_id uuid references cc_customers_core,
        created_at timestamptz, updated_at timestamptz, delivery_when text, scheduled_at timestamptz, branch_received_at timestamptz,
        accepted_at timestamptz, dispatched_at timestamptz, delivered_at timestamptz, cancelled_at timestamptz,
        final_total numeric, delivery_fee numeric, discount numeric, eta_minutes integer, legacy_payload jsonb);
    `);
    await db.exec(migration('20261130144148_customer_order_history_pagination'));
    await db.exec(migration('20261202095000_customer_order_web_push').split('create function public.cc_claim_customer_push_v1()')[0] + 'commit;');
    await db.exec(migration('20261202160000_customer_account_deletion'));
    await db.exec(migration('20261202171500_customer_website_contact_email'));
    await db.exec(`
      insert into auth.users values ('${account}');
      insert into auth.sessions values ('${session}','${account}');
      insert into cc_customers_core(id,auth_user_id) values ('${customer}','${account}'),('${otherCustomer}',null);
      update cc_customers_core set website_contact_email='profile@example.test' where id='${customer}';
      insert into cc_customer_addresses_core(customer_id) values ('${customer}'),('${otherCustomer}');
      insert into cc_customer_push_devices(customer_id, endpoint, p256dh, auth_key) values ('${customer}','fixture','key','auth');
      insert into cc_orders values ('qa-order','101','accepted','{"finalTotal":6000}','${customer}','customer_web',now()-interval '1 day',now());
      insert into cc_orders_core(id,order_no,customer_id,created_at) values(102,102,'${customer}',now()-interval '2 days');
      update cc_orders set status='dispatched';
    `);
    const orderSnapshot = await query('select * from cc_orders');
    const history = () => query(`select page_id from cc_customer_order_history_page_v1('${customer}')`);
    assert.equal((await history()).length, 2);
    assert.equal((await query('select id from private.cc_customer_push_queue')).length, 1);
    await db.exec(`set role authenticated; set request.jwt.claims = '{"sub":"${account}","session_id":"${otherCustomer}"}';`);
    await assert.rejects(query('select cc_delete_my_website_account_v1()'), /current customer session/);
    await db.exec(`set request.jwt.claims = '{"sub":"${account}","session_id":"${session}"}';`);
    await query('select cc_delete_my_website_account_v1()');
    await query('select cc_delete_my_website_account_v1()');
    await db.exec('reset role;');
    assert.equal((await query('select * from auth.users')).length, 0);
    assert.equal((await query('select * from auth.sessions')).length, 0);
    assert.deepEqual(await query(`select website_contact_email from cc_customers_core where id='${customer}'`), [{website_contact_email: null}]);
    assert.deepEqual(await query('select customer_id from cc_customer_addresses_core'), [{ customer_id: otherCustomer }]);
    assert.deepEqual(await query('select * from cc_orders'), orderSnapshot);
    assert.equal((await query('select * from cc_orders_core')).length, 1);
    assert.deepEqual(await history(), []);
    assert.deepEqual(await query('select * from cc_customer_push_devices'), []);
    assert.deepEqual(await query('select * from private.cc_customer_push_queue'), []);
    console.log('PASS valid deletion and retry, session and address removal, other customer isolation, both restaurant order records retained');
    await db.exec(`
      insert into cc_orders_core(id,order_no,customer_id,created_at) values(104,104,'${customer}',clock_timestamp());
      insert into auth.users values ('${otherCustomer}');
      update cc_customers_core set auth_user_id='${otherCustomer}' where id='${customer}';
      insert into cc_customer_push_devices(customer_id,endpoint,p256dh,auth_key) values ('${customer}','fresh','key','auth');
      update cc_orders set status='delivered' where order_id='qa-order';
      insert into cc_orders select 'new-order','103','waiting','{}',id,'customer_web',website_history_after + interval '1 second',clock_timestamp()
        from cc_customers_core where id='${customer}';
      update cc_orders set status='accepted' where order_id='new-order';
    `);
    assert.deepEqual(await history(), [{ page_id: 'new-order' }]);
    assert.deepEqual(await query('select order_id from private.cc_customer_push_queue'), [{ order_id: '103' }]);
    console.log('PASS returning customer sees only the new order and receives only its notifications');
  } finally { await db.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
