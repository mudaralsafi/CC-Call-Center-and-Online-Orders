'use strict';
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const backend=path.resolve(__dirname,'../../staging-v10.73-v5.62/backend-supabase');
const sha=text=>createHash('sha256').update(text).digest('hex');
const reviewedOverrides={
 '20260814081622_city_center_live_test_backend.sql':'a41e7cdd363852f12bd3afa50bd54ae56dde2c182aecd5c2fc6ea10b008f7ff5',
 '20260814102742_city_center_user_accounts_roles.sql':'55503767fca87c0e5d3c55130e4a324879b86c2dd20f6840b6a43dc95fcf5eb5',
 '20260828230850_order_sync_convergence_v10_64.sql':'63a4b4f853293db1930560665ac42750c4815b707f063faf4b4698bb0bb09322'
};
function replaceOne(text,from,to){if(!text.includes(from)||text.indexOf(from)!==text.lastIndexOf(from))throw new Error('Rebuild recipe no longer matches reviewed source');return text.replace(from,to)}
function buildRecipe({withoutPgNet=false}={}){
 const inventorySource=fs.readFileSync(path.join(backend,'schema/LIVE_SCHEMA_INVENTORY.json'),'utf8');
 const inventory=JSON.parse(inventorySource);
 const columns=inventory.columns.filter(x=>x.table_schema==='public'&&x.table_name==='app_data');
 const actual=columns.map(x=>[x.column_name,x.data_type,x.is_nullable,x.column_default]);
 const expected=[['key','text','NO',null],['value','jsonb','NO',null],['updated_at','timestamp with time zone','YES','now()']];
 if(JSON.stringify(actual)!==JSON.stringify(expected)||!inventory.constraints.some(x=>x.table_name==='app_data'&&x.definition==='PRIMARY KEY (key)'))throw new Error('Verified legacy schema metadata changed; manual review required');
 const steps=[{name:'verified-app-data-foundation',source:'schema/LIVE_SCHEMA_INVENTORY.json',sql:`
 create table public.app_data(key text primary key,value jsonb not null,updated_at timestamptz default now());
 alter table public.app_data enable row level security;
 revoke all on public.app_data from public,anon,authenticated;
 grant all on public.app_data to service_role;
 -- The historical migration ALTERs this policy then DROPs it. Never recreate its old open access.
 create policy "allow anon read/write" on public.app_data for all to anon using(false) with check(false);`,adjustments:['Exact columns/PK from captured schema metadata; prerequisite policy starts DENY ALL, never open.']}];
 for(const name of fs.readdirSync(path.join(backend,'migrations')).filter(x=>/^\d{14}_.+\.sql$/.test(x)).sort()){
  const original=fs.readFileSync(path.join(backend,'migrations',name),'utf8');let sql=original.replace(/\r\n/g,'\n');const adjustments=[];
  if(reviewedOverrides[name]&&sha(sql)!==reviewedOverrides[name])throw new Error('Reviewed migration changed; rebuild adjustment requires review: '+name);
  if(name==='20260814081622_city_center_live_test_backend.sql'){
   const start=sql.indexOf('insert into public.cc_credentials(role, branch, salt_b64, hash_b64, iterations)');
   const end=sql.indexOf('\ninsert into public.cc_counters(name, value)',start);
   if(start<0||end<0||!sql.slice(start,end).includes('YOUR_PASSWORD_HASH_B64_HERE'))throw new Error('Legacy credential seed no longer matches');
   sql=sql.slice(0,start)+'-- Placeholder shared credentials deliberately not installed.\n'+sql.slice(end);adjustments.push('Omit sanitized shared-credential seed, not schema.');
  }
  if(name==='20260814102742_city_center_user_accounts_roles.sql'){
   sql=replaceOne(sql,"insert into public.cc_users (username, full_name, role, branch, salt_b64, hash_b64, iterations, active)\nselect 'YOUR_INITIAL_ADMIN_USERNAME', 'YOUR_INITIAL_ADMIN_FULL_NAME', 'Admin', 'YOUR_INITIAL_ADMIN_BRANCH', 'YOUR_INITIAL_ADMIN_SALT_B64', 'YOUR_INITIAL_ADMIN_HASH_B64', 210000, true\nwhere not exists (select 1 from public.cc_users);",'-- Create the initial admin separately with initial-admin.cjs; no embedded/default credentials.');
   adjustments.push('Omit invalid sanitized admin seed; secure separate bootstrap required.');
  }
  if(name==='20260828230850_order_sync_convergence_v10_64.sql'){
   sql=replaceOne(sql,'set value = repaired.value,',"set value = coalesce(repaired.value, '[]'::jsonb),");
   sql=replaceOne(sql,'and repaired.value is distinct from s.value;',"and coalesce(repaired.value, '[]'::jsonb) is distinct from s.value;");
   adjustments.push('Empty jsonb_agg is NULL: use [] in this one-time data repair, leaving every function unchanged.');
  }
  if(withoutPgNet&&/create extension if not exists pg_net with schema extensions;/i.test(sql)){
   sql=replaceOne(sql,'create extension if not exists pg_net with schema extensions;','-- LOCAL PLATFORM LIMITATION: pg_net unavailable; installation statement not executed.');
   adjustments.push('LOCAL PLATFORM SKIP: only pg_net extension installation, no other SQL omitted.');
  }
  steps.push({name,source:'migrations/'+name,sourceSha256:sha(original),normalizedSourceSha256:sha(original.replace(/\r\n/g,'\n')),executionSha256:sha(sql),sql,adjustments});
 }
 steps[0].sourceSha256=sha(inventorySource);steps[0].executionSha256=sha(steps[0].sql);
 return steps;
}
module.exports={backend,buildRecipe,sha};
