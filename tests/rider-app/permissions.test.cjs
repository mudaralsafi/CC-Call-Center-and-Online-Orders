// Run after database.test.cjs against its synthetic localhost fixture only.
const test=require('node:test'),assert=require('node:assert/strict');
const {q}=require('../reliability-hardening/postgres.cjs');
test('actual service_role can execute authenticated rider bootstrap with least public access',async()=>{
 const ok=await q("set role service_role;select public.cc_rider_api_v1((select s.token_hash from public.cc_rider_sessions s join public.cc_riders r on r.id=s.rider_id where r.active and s.expires_at>now() limit 1),'bootstrap','{}')->'ok';");
 assert.equal(ok,true);
 for(const role of ['anon','authenticated']){
  assert.equal(await q("select to_jsonb(not exists(select 1 from pg_tables where schemaname='public' and tablename like 'cc_rider%' and has_table_privilege('"+role+"','public.'||tablename,'SELECT,INSERT,UPDATE,DELETE')));"),true);
 }
});
