// Real PostgreSQL regression cases; postgres.cjs permits localhost only.
const test=require('node:test'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const {q,lit,rpc}=require('./postgres.cjs');
let actor,routeId;
test.before(async()=>{
  actor=await q("select to_jsonb(id) from cc_users where username='audit-admin';");
  routeId=await q("select to_jsonb(id) from cc_area_routes_core where legacy_id='ar_demo_mansour';");
  assert(actor&&routeId,'Synthetic local fixture required');
});
const draft=()=>({branch:'Harithiya',zoneId:routeId,address:{area:'Mansour'},phone:'07000000000',firstName:'Synthetic route regression',payment:'Cash',deliveryWhen:'now',items:[{sku:'CC-1001',qty:1,modifiers:[]}],generalNotes:''});
const canonical=(candidate,before=null,mode='create')=>rpc('cc_canonicalize_order_snapshot_v1',{p_candidate:candidate,p_before:before,p_mode:mode});
test('historical UUID routes and legacy routes produce the same trusted totals',async()=>{
  const uuid=await canonical(draft()),legacy=await canonical({...draft(),zoneId:'ar_demo_mansour'});
  for(const field of ['items','deliveryFee','finalTotal','primaryBranch','eta'])assert.deepEqual(uuid[field],legacy[field]);
});
test('unknown, inactive and mismatched area routes remain rejected',async()=>{
  await assert.rejects(canonical({...draft(),zoneId:randomUUID()}),/invalid delivery area/);
  await assert.rejects(canonical({...draft(),address:{area:'Not the selected route'}}),/does not match/);
  await assert.rejects(q(`begin;update cc_area_routes_core set active=false where id=${lit(routeId)};select to_jsonb(cc_canonicalize_order_snapshot_v1(${lit(draft())},null,'create'));commit;`),/invalid delivery area/);
});
test('agent can edit a historical UUID order while waiting, then submit an accepted revision',async()=>{
  let order=(await rpc('cc_create_order_v1',{p_client_request_id:randomUUID(),p_order:draft(),p_actor:'Synthetic',p_actor_user_id:actor,p_actor_role:'Call Center Agent'})).order;
  const edit=async(snapshot,mode,status)=>rpc('cc_submit_order_change_v1',{p_order_id:order.id,p_idempotency_key:randomUUID(),p_expected_status:status,p_expected_content_version:order.contentVersion,p_change_mode:mode,p_snapshot:snapshot,p_revision:{summary:'QA'},p_actor:'Synthetic',p_actor_user_id:actor,p_actor_role:'Call Center Agent'});
  order=(await edit({...order,generalNotes:'First note'},'waiting','waiting')).order;
  assert.equal(order.generalNotes,'First note');
  order=(await edit({...order,items:order.items.map(i=>({...i,qty:2}))},'waiting','waiting')).order;
  assert.equal(order.items[0].qty,2);
  order=(await rpc('cc_execute_order_action_v1',{p_request_id:randomUUID(),p_order_id:order.id,p_action:'accept',p_observed_status:'waiting',p_expected_content_version:order.contentVersion,p_actor:'Synthetic',p_actor_user_id:actor,p_actor_role:'Branch Manager',p_actor_branch:'Harithiya'})).order;
  const revision=await edit({...order,items:order.items.map(i=>({...i,qty:3}))},'revision','accepted');
  assert.equal(revision.changeStatus,'pending');
});
test('note-only edits preserve customer-channel totals, promotion and item prices',async()=>{
  const before={...await canonical(draft()),subtotal:3210,discount:210,finalTotal:4000,deliveryFee:1000,promoCode:'QA',source:'customer_web'};
  const after=await canonical({...before,generalNotes:'call first',items:before.items.map(i=>({...i,note:'no salt'}))},before,'waiting');
  for(const field of ['subtotal','discount','finalTotal','deliveryFee','promoCode','zoneId'])assert.deepEqual(after[field],before[field]);
  assert.equal(after.generalNotes,'call first'); assert.equal(after.items[0].note,'no salt');
  const forged=await canonical({...before,finalTotal:1,generalNotes:'forged'},before,'waiting');
  assert.notEqual(forged.finalTotal,1,'A price edit cannot bypass canonical pricing through the note path');
});
test('patched internal functions retain service-only privileges',async()=>{
  const unsafe=await q("select to_jsonb(count(*)) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and proname in ('cc_canonicalize_order_snapshot_v1','cc_create_customer_channel_order_v1') and (has_function_privilege('anon',p.oid,'execute') or has_function_privilege('authenticated',p.oid,'execute'));");assert.equal(unsafe,0);
});
test('new Customer Website delivery orders store the shared legacy route identity',async()=>{
  const auth=randomUUID(),customer=randomUUID(),address=randomUUID();
  await q(`insert into auth.users(id) values(${lit(auth)});insert into cc_customers_core(id,auth_user_id,phone,normalized_phone,first_name,last_name) values(${lit(customer)},${lit(auth)},'07000000000',${lit('qa-'+customer)},'Synthetic','Customer');insert into cc_customer_addresses_core(id,customer_id,area,street) values(${lit(address)},${lit(customer)},'Mansour','Synthetic street');`);
  const result=await rpc('cc_create_customer_channel_order_v1',{p_auth_user_id:auth,p_channel_code:'customer_web',p_client_request_id:randomUUID(),p_service_type:'delivery',p_address_id:address,p_branch_id:null,p_items:[{sku:'CC-1001',qty:1,optionIds:[]}],p_general_notes:'QA'});
  assert.equal(result.order.zoneId,'ar_demo_mansour');
});
