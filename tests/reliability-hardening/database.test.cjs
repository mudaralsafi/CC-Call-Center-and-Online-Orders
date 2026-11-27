const test=require('node:test'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const {q,lit,call,rpc}=require('./postgres.cjs');
let actor;
test.before(async()=>{
 assert.equal(await q("select to_jsonb(not exists(select 1 from cc_users where username not like 'audit-%'));"),true,'Only synthetic fixture users are permitted');
 actor=await q("select to_jsonb(id) from cc_users where role='Admin' and active limit 1;");assert(actor);
});
const draft=()=>({branch:'Harithiya',zoneId:'ar_demo_mansour',address:{area:'Mansour'},phone:'07000000000',firstName:'Synthetic reliability',payment:'Cash',deliveryWhen:'now',items:[{sku:'CC-1001',qty:1,modifiers:[]}],generalNotes:''});
const createArgs=key=>({p_client_request_id:key,p_order:draft(),p_actor:'Synthetic',p_actor_user_id:actor,p_actor_role:'Call Center Agent'});
const create=()=>rpc('cc_create_order_v1',createArgs('audit-'+randomUUID()));
const actionArgs=(o,action,extra={})=>({p_request_id:randomUUID(),p_order_id:o.id,p_action:action,p_observed_status:o.status,p_expected_content_version:o.contentVersion,p_actor:'Synthetic',p_actor_user_id:actor,p_actor_role:'Branch Manager',p_actor_branch:'Harithiya',p_reason_id:action==='fail'?'customer-unreachable':'branch-unavailable',p_reason:'Synthetic reason',p_details:'',...extra});
const action=(o,a,extra={})=>rpc('cc_execute_order_action_v1',actionArgs(o,a,extra));
const delay=(key,delta,reset=false)=>rpc('cc_adjust_branch_delay_v1',{p_branch:'Harithiya',p_delta:delta,p_reset:reset,p_request_id:key,p_actor_user_id:actor,p_actor_label:'Synthetic',p_actor_role:'Branch Manager'});
test('real 7-second delayed COMMIT changes visibility checkpoint after cursor advanced',async()=>{
 const before=await rpc('cc_order_sync_checkpoint_v1',{p_branch:'Harithiya'}),key='audit-late-'+randomUUID();
 const pending=q("set application_name='reliability-late';begin;"+call('cc_create_order_v1',createArgs(key))+"select pg_sleep(7);commit;select to_jsonb(true);");
 for(let n=0;n<40;n++){if(await q("select to_jsonb(exists(select 1 from pg_stat_activity where application_name='reliability-late' and wait_event='PgSleep'));"))break;await new Promise(r=>setTimeout(r,50));}
 assert.equal(await rpc('cc_order_sync_checkpoint_v1',{p_branch:'Harithiya'}),before);
 const cursor=await q('select to_jsonb(clock_timestamp());');await pending;
 const after=await rpc('cc_order_sync_checkpoint_v1',{p_branch:'Harithiya'});assert.notEqual(after,before);
 assert.equal(await q('select to_jsonb(updated_at<'+lit(cursor)+'::timestamptz) from cc_orders where create_idempotency_key='+lit(key)+';'),true);
});
test('parallel +15 commands produce +30 and replay is not another increment',async()=>{
 await delay(randomUUID(),0,true);const a=randomUUID(),b=randomUUID();
 await Promise.all([delay(a,15),delay(b,15)]);await delay(a,15);
 assert.equal(await q("select to_jsonb((value->'Harithiya'->>'delayMinutes')::integer) from cc_live_state where key='cc6_branch_load';"),30);
 await assert.rejects(delay(a,30),/identity already used/);await delay(randomUUID(),0,true);
});
test('manual print is durable, immutable and deduplicated; uncertain leases never auto-reprint',async()=>{
 const o=(await create()).order;
 const accepted=await rpc('cc_execute_order_action_v1',{p_request_id:randomUUID(),p_order_id:o.id,p_action:'accept',p_observed_status:o.status,p_expected_content_version:o.contentVersion,p_actor:'Synthetic',p_actor_user_id:actor,p_actor_role:'Branch Manager',p_actor_branch:'Harithiya',p_reason_id:null,p_reason:null,p_details:''});
 assert(accepted.ok);
 const args={p_order_id:o.id,p_branch:'Harithiya',p_request_id:randomUUID(),p_actor_user_id:actor,p_actor_label:'Synthetic'};
 const job=await rpc('cc_request_manual_print_v1',args);assert.equal((await rpc('cc_request_manual_print_v1',args)).jobId,job.jobId);
 await q("update cc_print_jobs set status='printing',attempts=1,claimed_by_device='synthetic-device',claim_expires_at=clock_timestamp()-interval '1 second' where job_id="+lit(job.jobId)+';');
 const held=await rpc('cc_claim_print_jobs_v1',{p_branch:'Harithiya',p_device_id:'other-device',p_limit:1});assert.deepEqual(held,[],'Paper queue pauses until operator review; order intake remains available');
 assert.equal(await q('select to_jsonb(status) from cc_print_jobs where job_id='+lit(job.jobId)+';'),'uncertain');
 await assert.rejects(rpc('cc_complete_print_job_v2',{p_job_id:job.jobId,p_branch:'Harithiya',p_device_id:'synthetic-device',p_attempt:null,p_outcome:'printed',p_error:''}),/Invalid print attempt/);
 await assert.rejects(rpc('cc_complete_print_job_v2',{p_job_id:job.jobId,p_branch:'Harithiya',p_device_id:'synthetic-device',p_attempt:2,p_outcome:'printed',p_error:''}),/no longer belongs/);
 const review={p_branch:'Harithiya',p_job_id:job.jobId,p_attempt:1,p_decision:'retry',p_actor_user_id:actor,p_actor_label:'Synthetic'};
 await rpc('cc_review_print_job_v1',review);await rpc('cc_review_print_job_v1',review);
 await assert.rejects(rpc('cc_complete_print_job_v2',{p_job_id:job.jobId,p_branch:'Harithiya',p_device_id:'synthetic-device',p_attempt:1,p_outcome:'printed',p_error:''}),/no longer active/);
 assert.equal(await q('select to_jsonb(count(*)) from cc_order_events where event_key='+lit('print-review:'+job.jobId+':1')+';'),1);
});
test('password change and session revocation commit or roll back together',async()=>{
 const uid=randomUUID(),token=randomUUID();
 await q(`insert into cc_users(id,username,full_name,role,active,salt_b64,hash_b64,iterations) values(${lit(uid)},${lit('audit-'+uid)},'Synthetic','Call Center Agent',true,'salt','hash',100000);insert into cc_sessions(token_hash,user_id,username,role,expires_at) values(${lit(token)},${lit(uid)},'Synthetic','Call Center Agent',now()+interval '1 hour');`);
 await q(`begin;update cc_users set hash_b64='changed' where id=${lit(uid)};rollback;`);
 assert.equal(await q(`select to_jsonb(count(*)) from cc_sessions where user_id=${lit(uid)};`),1);
 await q(`update cc_users set hash_b64='changed' where id=${lit(uid)};`);
 assert.equal(await q(`select to_jsonb(count(*)) from cc_sessions where user_id=${lit(uid)};`),0);
});
test('last administrator removal is rejected and leaves sessions/account intact',async()=>{
 const admins=await q("select jsonb_agg(id) from cc_users where role='Admin' and active;");
 const other=admins.filter(x=>x!==actor);
 // Transaction rollback preserves the entire pre-test fixture, including other admins.
 await assert.rejects(q('begin;'+other.map(id=>'update cc_users set active=false where id='+lit(id)+';').join('')+'delete from cc_users where id='+lit(actor)+';commit;'),/At least one active administrator/);
 assert.equal(await q("select to_jsonb(count(*)) from cc_users where role='Admin' and active;"),admins.length);
});
test('simultaneous administrator deactivations cannot remove both administrators',async()=>{
 const admins=await q("select jsonb_agg(id) from cc_users where role='Admin' and active;");assert.equal(admins.length,2,'Dedicated synthetic fixture needs two administrators');
 try{
  const result=await Promise.allSettled(admins.map(id=>q('update cc_users set active=false where id='+lit(id)+';')));
  assert.equal(result.filter(x=>x.status==='fulfilled').length,1);
  assert.equal(await q("select to_jsonb(count(*)) from cc_users where role='Admin' and active;"),1);
 }finally{await q('update cc_users set active=true where id in ('+admins.map(lit).join(',')+');');}
});
test('customer replay resolves before changed profile, routing or promotion eligibility',async()=>{
 const authId=randomUUID(),customerId=randomUUID(),key='audit-customer-'+randomUUID();
 const o=(await rpc('cc_create_order_v1',createArgs(key))).order;
 await q(`insert into auth.users(id) values(${lit(authId)});insert into cc_customers_core(id,auth_user_id,phone,normalized_phone,first_name,last_name,blacklist) values(${lit(customerId)},${lit(authId)},${lit(key)},${lit(key)},'','',true);`);
 const args={p_auth_user_id:authId,p_channel_code:'customer_web',p_client_request_id:key,p_service_type:'pickup',p_address_id:null,p_branch_id:randomUUID(),p_items:[{sku:'UNAVAILABLE',qty:1}],p_promo_code:'EXPIRED',p_delivery_when:'now',p_scheduled_at:null,p_general_notes:'original',p_payment:'Cash'};
 const fp={authUserId:authId,channel:'customer_web',serviceType:'pickup',addressId:null,branchId:args.p_branch_id,items:args.p_items,promoCode:'EXPIRED',generalNotes:'original',payment:'Cash'};
 await q(`update cc_orders set customer_id=${lit(customerId)},source_code='customer_web',create_request_fingerprint=md5(${lit(fp)}::text) where order_id=${lit(o.id)};`);
 const replay=await rpc('cc_create_customer_channel_order_v1',args);assert.equal(replay.changed,false);assert.equal(replay.order.id,o.id);
 await assert.rejects(rpc('cc_create_customer_channel_order_v1',{...args,p_general_notes:'changed'}),/already used/);
 await assert.rejects(rpc('cc_create_customer_channel_order_v1',{...args,p_client_request_id:randomUUID()}),/blocked/);
});
test('internal new RPCs are not executable by anon or authenticated',async()=>{
 const names=['cc_order_sync_checkpoint_v1','cc_complete_print_job_v2','cc_review_print_job_v1','cc_adjust_branch_delay_v1','cc_request_manual_print_v1'];
 const unsafe=await q("select to_jsonb(count(*)) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and proname in ("+names.map(lit).join(',')+") and (has_function_privilege('anon',p.oid,'execute') or has_function_privilege('authenticated',p.oid,'execute')); ");assert.equal(unsafe,0);
});

test('website complaints have one reference, one claiming agent, and no anonymous table access',async()=>{
 const customer=randomUUID(),request=randomUUID(),otherAgent=randomUUID();
 await q(`insert into cc_customers_core(id,phone,normalized_phone,first_name,last_name)
   values(${lit(customer)},${lit('complaint-audit-'+customer)},${lit('complaint-audit-'+customer)},'QA','Customer');`);
 const insert=`insert into cc_customer_complaints(customer_id,request_id,category,details,customer_name,contact_phone)
   values(${lit(customer)},${lit(request)},'other','An example complaint','QA Customer','07000000000')
   on conflict(customer_id,request_id) do nothing returning to_jsonb(id);`;
 const attempts=await Promise.all([q(insert),q(insert)]);
 assert.equal(attempts.filter(Boolean).length,1);
 const complaint=attempts.find(Boolean);
 const claim=(agent)=>q(`update cc_customer_complaints set status='in_progress',claimed_by=${lit(agent)},claimed_at=now()
   where id=${lit(complaint)} and status='new' returning to_jsonb(claimed_by);`);
 const claimed=await Promise.all([claim(actor),claim(otherAgent)]);
 assert.equal(claimed.filter(Boolean).length,1);
 assert.equal(await q("select to_jsonb(has_table_privilege('anon','public.cc_customer_complaints','SELECT') OR has_table_privilege('authenticated','public.cc_customer_complaints','SELECT'));"),false);
});

test('168 role/state/action rules still hold after the reliability migrations',async()=>{
 const states={};
 for(const status of ['waiting','accepted','dispatched','delivered','failed','cancelled']){
  let o=(await create()).order;
  if(!['waiting','cancelled'].includes(status))o=(await action(o,'accept')).order;
  if(['dispatched','delivered','failed'].includes(status))o=(await action(o,'dispatch')).order;
  if(status==='delivered')o=(await action(o,'deliver')).order;
  if(status==='failed')o=(await action(o,'fail')).order;
  if(status==='cancelled')o=(await action(o,'agent_cancel',{p_actor_role:'Call Center Agent',p_actor_branch:null})).order;
  assert.equal(o.status,status);states[status]=o;
 }
 let cases=0;
 for(const role of ['Branch Manager','Call Center Agent','Admin','Supervisor'])for(const [status,o]of Object.entries(states))for(const a of ['accept','reject','dispatch','deliver','fail','agent_cancel','admin_cancel']){
  const authorized=role==='Branch Manager'?['accept','reject','dispatch','deliver','fail'].includes(a):role==='Call Center Agent'?a==='agent_cancel':role==='Admin'?a!=='agent_cancel':false;
  const noop=['reject','agent_cancel','admin_cancel'].includes(a)?status==='cancelled':a==='accept'?['accepted','dispatched','delivered','failed'].includes(status):a==='dispatch'?['dispatched','delivered','failed'].includes(status):a==='deliver'?status==='delivered':a==='fail'?status==='failed':false;
  const allow=['accept','reject'].includes(a)?status==='waiting':a==='dispatch'?status==='accepted':['deliver','fail'].includes(a)?status==='dispatched':a==='agent_cancel'?['waiting','accepted'].includes(status):a==='admin_cancel'?['waiting','accepted','dispatched'].includes(status):false;
  const r=await q('begin;'+call('cc_execute_order_action_v1',actionArgs(o,a,{p_actor_role:role,p_actor_branch:role==='Branch Manager'?'Harithiya':null}))+'rollback;');
  assert.equal(r.ok,authorized&&(noop||allow),JSON.stringify({role,status,a,r}));
  if(['delivered','failed','cancelled'].includes(status))assert.equal(r.changed,false);cases++;
 }
 assert.equal(cases,168);
});

test('two concurrent agent lanes complete 50 orders / 200 transitions without losses',async()=>{
 const ids=new Set();
 await Promise.all(Array.from({length:2},async()=>{
  for(let i=0;i<25;i++){
   let o=(await create()).order;assert(!ids.has(o.id));ids.add(o.id);
   for(const a of ['accept','dispatch','deliver']){const r=await action(o,a);assert(r.ok,JSON.stringify(r));o=r.order;}
   assert.equal(o.status,'delivered');
  }
 }));
 assert.equal(ids.size,50);
});
