const test=require('node:test'),assert=require('node:assert/strict'),{randomUUID,createHash}=require('node:crypto');
const {q,lit,rpc,call}=require('../reliability-hardening/postgres.cjs');
let actor,staffHash,rider1,rider2,token1,token2;
const hash=s=>createHash('sha256').update(s).digest('hex');
const password='Synthetic-only-'+randomUUID();
const serviceRpc=(name,args)=>q('set role service_role;'+call(name,args));
const run=(token,action,data={})=>serviceRpc('cc_rider_api_v1',{p_session_hash:token,p_action:action,p_data:data});
const staff=(action,data={})=>serviceRpc('cc_rider_staff_v1',{p_session_hash:staffHash,p_action:action,p_data:data});
async function create(){
 const result=await rpc('cc_create_order_v1',{p_client_request_id:'audit-rider-'+randomUUID(),p_order:{branch:'Harithiya',zoneId:'ar_demo_mansour',address:{area:'Mansour'},phone:'07000000000',firstName:'Synthetic Rider Test',payment:'Cash',deliveryWhen:'now',items:[{sku:'CC-1001',qty:1,modifiers:[]}],generalNotes:''},p_actor:'Synthetic',p_actor_user_id:actor,p_actor_role:'Call Center Agent'});
 return result.order;
}
const lifecycle=(o,action)=>rpc('cc_execute_order_action_v1',{p_request_id:randomUUID(),p_order_id:o.id,p_action:action,p_observed_status:o.status,p_expected_content_version:o.contentVersion,p_actor:'Synthetic',p_actor_user_id:actor,p_actor_role:'Branch Manager',p_actor_branch:'Harithiya',p_reason_id:'branch-unavailable',p_reason:'Synthetic reason',p_details:''});
async function accepted(){const o=await create();const r=await lifecycle(o,'accept');assert.equal(r.ok,true);return r.order;}
const ticket=o=>q('select to_jsonb(t) from cc_rider_tickets t where order_id='+lit(o.id)+';');
async function claim(o,token=token1){const t=await ticket(o),preview=await run(token,'preview',{qr:'ccr1:staging:'+t.token});return run(token,'claim',{requestId:randomUUID(),orderId:o.id,ticket:t.token,previewId:preview.preview?.previewId,contentVersion:o.contentVersion});}
const command=(o,extra={})=>({requestId:randomUUID(),orderId:o.id,assignmentVersion:o.assignmentVersion,contentVersion:o.contentVersion,status:o.status,...extra});

test.before(async()=>{
 assert.equal(await q("select to_jsonb(not exists(select 1 from cc_users where username not like 'audit-%'));"),true);
 actor=await q("select to_jsonb(id) from cc_users where username='audit-admin';");assert(actor);
 staffHash=hash(randomUUID());
 await q(`insert into cc_sessions(token_hash,user_id,role,branch,expires_at) values(${lit(staffHash)},${lit(actor)},'Admin','',now()+interval '1 day');select to_jsonb(true);`);
 for(let i=1;i<=2;i++){
   const name='rider-'+randomUUID().slice(0,12);
   assert.equal((await staff('save',{username:name,name:'Synthetic Rider '+i,password,branches:['Harithiya']})).ok,true);
   const token=hash(randomUUID());const logged=await serviceRpc('cc_rider_login_v1',{p_username:name,p_password:password,p_token_hash:token,p_ip_hash:hash(randomUUID())});
   assert.equal(logged.ok,true);
   if(i===1){rider1=logged.rider.id;token1=token;}else{rider2=logged.rider.id;token2=token;}
 }
});
test('pilot is off by default; ordinary acceptance still works without a rider receipt',async()=>{
 const o=await accepted();assert.equal(await ticket(o),null);
 assert.equal((await run(token1,'preview',{code:'0000',branch:'Harithiya'})).code,'RIDER_DISABLED');
 await staff('enable',{enabled:true});
});
test('print snapshot has stable QR and exactly four-digit code; both preview paths resolve same order',async()=>{
 const o=await accepted(),t=await ticket(o);assert.match(t.code,/^\d{4}$/);
 const snapshot=await q('select to_jsonb(receipt_snapshot->\'riderClaim\') from cc_print_jobs where order_id='+lit(o.id)+' limit 1;');
 assert.deepEqual(snapshot,{qr:'ccr1:staging:'+t.token,code:t.code});
 const qr=await run(token1,'preview',{qr:snapshot.qr}),manual=await run(token1,'preview',{branch:'Harithiya',code:t.code});
 assert.equal(qr.preview.id,o.id);assert.equal(manual.preview.id,o.id);
 assert.equal(qr.preview.phone,undefined,'preview must not expose customer phone');
});
test('simultaneous riders: exactly one claimant, one assigned owner, no departure',async()=>{
 const o=await accepted();const results=await Promise.all([claim(o,token1),claim(o,token2)]);
 assert.equal(results.filter(x=>x.ok).length,1);assert.equal(results.find(x=>!x.ok).code,'ALREADY_ASSIGNED');
 assert.equal(await q('select to_jsonb(status) from cc_orders where order_id='+lit(o.id)+';'),'accepted');
});
test('repeated claim is idempotent; reuse of same request ID for another intent is rejected',async()=>{
 const o=await accepted(),t=await ticket(o),preview=await run(token1,'preview',{qr:'ccr1:staging:'+t.token}),data={requestId:randomUUID(),orderId:o.id,ticket:t.token,previewId:preview.preview.previewId,contentVersion:o.contentVersion};
 assert((await run(token1,'claim',data)).ok);assert((await run(token1,'claim',data)).replayed);
 assert.equal((await run(token1,'dispatch',data)).code,'IDEMPOTENCY_CONFLICT');
});
test('rider may depart and deliver; cash is recorded once and settlement is separate',async()=>{
 let o=(await claim(await accepted())).order;
 o=(await run(token1,'dispatch',command(o))).order;assert.equal(o.status,'dispatched');
 assert.equal((await run(token1,'deliver',command(o))).code,'CASH_CONFIRMATION_REQUIRED');
 const args=command(o,{cashConfirmed:true,cashAmount:Number(o.finalTotal)});
 const delivered=await run(token1,'deliver',args);assert.equal(delivered.ok,true);assert.equal(delivered.order.status,'delivered');
 assert.equal((await run(token1,'deliver',args)).replayed,true);
 let cash=await q('select to_jsonb(c) from cc_rider_cash c where order_id='+lit(o.id)+';');assert.equal(cash.settled_at,null);
 assert.equal(Number(cash.amount),Number(o.finalTotal));
 await staff('settle',{orderId:o.id,assignmentVersion:o.assignmentVersion});
 cash=await q('select to_jsonb(c) from cc_rider_cash c where order_id='+lit(o.id)+';');assert(cash.settled_at);
});
test('reassignment invalidates old offline actions, including after reassignment back',async()=>{
 const o=(await claim(await accepted())).order;
 await staff('reassign',{orderId:o.id,assignmentVersion:1,riderId:rider2});
 assert.equal((await run(token1,'dispatch',command(o))).code,'ASSIGNMENT_CHANGED');
 await staff('reassign',{orderId:o.id,assignmentVersion:2,riderId:rider1});
 assert.equal((await run(token1,'dispatch',command(o))).code,'ASSIGNMENT_CHANGED');
});
test('version conflicts never apply a blind offline update',async()=>{
 const o=(await claim(await accepted())).order;
 const result=await run(token1,'dispatch',command({...o,contentVersion:o.contentVersion+1}));
 assert.equal(result.code,'VERSION_CONFLICT');
 assert.equal(await q('select to_jsonb(status) from cc_orders where order_id='+lit(o.id)+';'),'accepted');
});
test('rider cannot cancel, reject, accept, edit or reassign',async()=>{
 const o=(await claim(await accepted())).order;
 for(const a of ['cancel','reject','accept','edit','reassign'])assert.equal((await run(token1,a,command(o))).code,'ACTION_FORBIDDEN');
 await assert.rejects(rpc('cc_execute_order_action_v1',{p_request_id:randomUUID(),p_order_id:o.id,p_action:'reject',p_observed_status:o.status,p_expected_content_version:o.contentVersion,p_actor:'Synthetic',p_actor_user_id:rider1,p_actor_role:'Rider',p_actor_branch:'Harithiya'}),/RIDER_ACTION_FORBIDDEN/);
});
test('terminal ticket cannot be reused; manual slot has a 24-hour cooldown',async()=>{
 let o=(await claim(await accepted())).order;const t=await ticket(o);
 o=(await run(token1,'dispatch',command(o))).order;
 o=(await run(token1,'deliver',command(o,{cashConfirmed:true,cashAmount:Number(o.finalTotal)}))).order;
 assert.equal((await run(token2,'preview',{qr:'ccr1:staging:'+t.token})).code,'ORDER_NOT_AVAILABLE');
 assert.equal(await q('select to_jsonb(available_after>now()+interval \'23 hours\') from cc_rider_code_slots where order_id='+lit(o.id)+';'),true);
});
test('unauthenticated and anonymous database callers cannot access rider operations',async()=>{
 await assert.rejects(run(hash(randomUUID()),'bootstrap'),/RIDER_UNAUTHORIZED/);
 await assert.rejects(q("set role anon;select public.cc_rider_api_v1('invalid','bootstrap','{}');"),/permission denied/);
 assert.equal(await q("select to_jsonb(not exists(select 1 from pg_tables where schemaname='public' and tablename like 'cc_rider%' and not rowsecurity));"),true);
});
test('failed delivery requires a configured reason and updates the authoritative agent projection',async()=>{
 let o=(await claim(await accepted())).order;o=(await run(token1,'dispatch',command(o))).order;
 assert.equal((await run(token1,'fail',command(o,{reasonId:'free-text-is-not-an-id',reason:'typed text'}))).code,'REASON_REQUIRED');
 const reasons=(await run(token1,'bootstrap')).reasons;assert(reasons.length);
 const failed=await run(token1,'fail',command(o,{reasonId:reasons[0].id}));assert.equal(failed.ok,true);
 const projected=await rpc('cc_order_projection_one_v1',{p_order_id:o.id});assert.equal(projected.status,'failed');assert.equal(projected.riderAssignment.riderId,rider1);
});
test('approved note reaches rider, pending note blocks departure, and receipt keeps the same QR',async()=>{
 let o=(await claim(await accepted())).order;
 const projected=await rpc('cc_order_projection_one_v1',{p_order_id:o.id}),t=await ticket(o);
 const candidate={...projected,generalNotes:'Synthetic approved rider note'};
 const submitted=await rpc('cc_submit_order_change_v1',{p_order_id:o.id,p_expected_status:o.status,p_expected_content_version:o.contentVersion,p_change_mode:'note',p_snapshot:candidate,p_revision:{note:candidate.generalNotes},p_idempotency_key:'audit-rider-note-'+randomUUID(),p_actor:'Synthetic',p_actor_user_id:actor,p_actor_role:'Call Center Agent'});
 const fresh=(await run(token1,'bootstrap')).orders.find(x=>x.id===o.id);assert.equal(fresh.pendingChange,true);assert.notEqual(fresh.generalNotes,candidate.generalNotes);
 assert.equal((await run(token1,'dispatch',command(o))).code,'PENDING_BRANCH_EVENT');
 const changeId=await q('select to_jsonb(change_id) from cc_order_changes where order_id='+lit(o.id)+" and status='pending';");assert(changeId,JSON.stringify(submitted));
 await rpc('cc_resolve_order_change_v1',{p_order_id:o.id,p_event_kind:'note',p_change_id:changeId,p_decision:'approve',p_reason_id:null,p_reason:null,p_actor:'Synthetic',p_actor_user_id:actor,p_actor_role:'Branch Manager',p_actor_branch:'Harithiya'});
 o=(await run(token1,'bootstrap')).orders.find(x=>x.id===o.id);assert.equal(o.generalNotes,candidate.generalNotes);assert.equal(o.pendingChange,false);
 const printed=await q('select receipt_snapshot from cc_print_jobs where order_id='+lit(o.id)+' order by created_at desc limit 1;');
 assert.equal(printed.generalNotes,candidate.generalNotes);assert.equal(printed.riderClaim.qr,'ccr1:staging:'+t.token);
 assert.equal((await run(token1,'dispatch',command(o))).ok,true);
});
test('riders cannot preview, claim or read another branch order',async()=>{
 const name='rider-'+randomUUID().slice(0,12),foreign=hash(randomUUID());
 await staff('save',{username:name,name:'Synthetic other branch',password,branches:['Naseem']});
 await serviceRpc('cc_rider_login_v1',{p_username:name,p_password:password,p_token_hash:foreign,p_ip_hash:hash(randomUUID())});
 const o=await accepted(),t=await ticket(o);
 assert.equal((await run(foreign,'preview',{qr:'ccr1:staging:'+t.token})).code,'ORDER_NOT_AVAILABLE');
 assert.equal((await claim(o,foreign)).code,'ORDER_NOT_AVAILABLE');assert.deepEqual((await run(foreign,'bootstrap')).orders,[]);
});
test('pilot pause blocks new claims but does not strand deliveries already assigned',async()=>{
 const o=(await claim(await accepted())).order;
 await staff('enable',{enabled:false});
 assert.equal((await run(token1,'dispatch',command(o))).ok,true);
 assert.equal((await run(token1,'preview',{code:'0000',branch:'Harithiya'})).code,'RIDER_DISABLED');
 await staff('enable',{enabled:true});
});
test('disabling a rider immediately revokes sessions and preserves audit records',async()=>{
 const rows=(await staff('list')).riders,entry=rows.find(x=>x.id===rider2);
 await staff('save',{...entry,active:false});
 await assert.rejects(run(token2,'bootstrap'),/RIDER_UNAUTHORIZED/);
 assert.equal(await q('select to_jsonb(exists(select 1 from cc_rider_audit where actor_id='+lit(rider2)+'));'),true);
});
test('exhausting all 10000 manual slots cannot block acceptance/printing: QR remains available',async()=>{
 const o=await create();
 const sql='begin;insert into cc_rider_code_slots(branch,code,order_id) select \'Harithiya\',lpad(s::text,4,\'0\'),'+lit(o.id)+' from generate_series(0,9999) s on conflict do nothing;'+
   call('cc_execute_order_action_v1',{p_request_id:randomUUID(),p_order_id:o.id,p_action:'accept',p_observed_status:o.status,p_expected_content_version:o.contentVersion,p_actor:'Synthetic',p_actor_user_id:actor,p_actor_role:'Branch Manager',p_actor_branch:'Harithiya'})+
   'select to_jsonb(code is null and token is not null) from cc_rider_tickets where order_id='+lit(o.id)+';rollback;';
 assert.equal(await q(sql),true);
});
test('an old offline claim never assigns a new order after its preview expires',async()=>{
 const o=await accepted(),t=await ticket(o),preview=await run(token1,'preview',{qr:'ccr1:staging:'+t.token});
 await q('update cc_rider_claim_previews set expires_at=now()-interval \'1 second\' where id='+lit(preview.preview.previewId)+';select to_jsonb(true);');
 assert.equal((await run(token1,'claim',{requestId:randomUUID(),orderId:o.id,ticket:t.token,previewId:preview.preview.previewId,contentVersion:o.contentVersion})).code,'CLAIM_PREVIEW_EXPIRED');
 assert.equal(await q('select to_jsonb(exists(select 1 from cc_rider_assignments where order_id='+lit(o.id)+'));'),false);
});

test('lost successful claim response is recoverable after preview expiry and pilot pause',async()=>{
 const o=await accepted(),t=await ticket(o),preview=await run(token1,'preview',{qr:'ccr1:staging:'+t.token});
 const args={requestId:randomUUID(),orderId:o.id,ticket:t.token,previewId:preview.preview.previewId,contentVersion:o.contentVersion};
 assert.equal((await run(token1,'claim',args)).ok,true);
 await q('delete from cc_rider_claim_previews where id='+lit(preview.preview.previewId)+';select to_jsonb(true);');
 await staff('enable',{enabled:false});
 const result=await run(token1,'claim',args);assert.equal(result.ok,true);assert.equal(result.replayed,true);
 await staff('enable',{enabled:true});
});

test('customer pickup snapshot never acquires a rider receipt ticket',async()=>{
 const o=await create();
 await q('update cc_orders set snapshot=snapshot||\'{"serviceType":"pickup"}\'::jsonb where order_id='+lit(o.id)+';select to_jsonb(true);');
 assert.equal((await lifecycle(o,'accept')).ok,true);
 assert.equal(await ticket(o),null);
 assert.equal(await q('select to_jsonb(receipt_snapshot ? \'riderClaim\') from cc_print_jobs where order_id='+lit(o.id)+' limit 1;'),false);
});
