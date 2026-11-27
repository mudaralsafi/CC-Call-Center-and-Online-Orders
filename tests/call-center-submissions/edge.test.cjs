// Actual Edge Function handler; every database/network boundary is synthetic.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const fs=require('node:fs'),path=require('node:path'),{stripTypeScriptTypes}=require('node:module');
const {webcrypto}=require('node:crypto');
const complaints=require('../../staging-v10.73-v5.62/backend-supabase/functions/_shared/customer-complaints.ts');
const source=fs.readFileSync(path.resolve(__dirname,'../../staging-v10.73-v5.62/backend-supabase/functions/city-center-order-api/index.ts'),'utf8').replace(/^import\s+["']jsr:[^\n]+\r?\n|^import \{ ComplaintError, staffComplaintAction \} from "[^"]+";\r?\n/gm,'');
const js=stripTypeScriptTypes(source,{mode:'transform'});
function harness(options={}){
 const calls=[];
 const fetch=async(raw,init={})=>{
  const url=new URL(raw);assert.equal(url.origin,'https://synthetic.invalid');calls.push({url,init});
  const route=url.pathname.replace('/rest/v1/','');
  if(options.handle){const r=await options.handle(route,url,init);if(r)return r;}
  if(route==='cc_sessions')return Response.json([{user_id:'agent-A'}]);
  if(route==='cc_users')return Response.json([{id:'agent-A',role:options.role||'Call Center Agent',active:true,full_name:'Synthetic'}]);
  if(route==='cc_order_events'){
   assert.equal(url.searchParams.get('actor_user_id'),'eq.agent-A');
   assert.equal(url.searchParams.get('event_key'),'eq.create:request-1');
   return Response.json(options.found?[{order_id:'order-1'}]:[]);
  }
  if(route==='cc_order_changes'){
   assert.equal(url.searchParams.get('submitted_by_user_id'),'eq.agent-A');
   assert.equal(url.searchParams.get('idempotency_key'),'eq.request-1');
   return Response.json(options.found?[{order_id:'order-1',status:'applied'}]:[]);
  }
  if(route==='cc_orders')return Response.json(options.existing?[{order_id:'order-1',updated_at:'2026-09-05T10:00:00Z'}]:[]);
  if(route==='rpc/cc_order_projection_one_v1')return Response.json({id:'order-1',status:'accepted',contentVersion:2,updatedBy:'Branch'});
  if(route==='rpc/cc_create_order_v1')return Response.json({order:{id:'order-1',branch:'Synthetic'},created:false});
  throw new Error('Unexpected boundary '+route);
 };
 const ctx=vm.createContext({Deno:{env:{get:k=>k==='SUPABASE_URL'?'https://synthetic.invalid':k==='SUPABASE_SERVICE_ROLE_KEY'?'synthetic-not-a-key':undefined},serve:h=>ctx.handler=h},fetch,Request,Response,Headers,URL,crypto:webcrypto,TextEncoder,Uint8Array,AbortController,setTimeout,clearTimeout,console:{error(){}}});
 Object.assign(ctx,complaints);
 vm.runInContext(js,ctx);
 return {calls,async call(action,body){const response=await ctx.handler(new Request('https://synthetic.invalid/'+action,{method:'POST',headers:{Authorization:'Bearer synthetic-session','Content-Type':'application/json'},body:JSON.stringify(body)}));return {status:response.status,body:await response.json()};}};
}
test('database outage during session/user lookup returns 503, not expired-session 401',async()=>{
 for(const failed of ['cc_sessions','cc_users']){
  const h=harness({handle:r=>r===failed?Response.json({error:'unavailable'},{status:503}):null});
  const r=await h.call('submission',{kind:'create',requestId:'request-1'});assert.equal(r.status,503);assert.equal(r.body.code,'TEMPORARILY_UNAVAILABLE');
 }
});
test('genuinely expired session still returns 401',async()=>{
 const h=harness({handle:r=>r==='cc_sessions'?Response.json([]):null});assert.equal((await h.call('submission',{kind:'create',requestId:'request-1'})).status,401);
});
test('complaint count and private photos enforce Call Center access through the real handler',async()=>{
 const handle=(route)=>route==='cc_customer_complaints'
  ? Response.json([{id:'synthetic'}],{headers:{'Content-Range':'0-0/3'}}):null;
 assert.deepEqual(await harness({handle}).call('complaints-count',{}),{status:200,body:{count:3}});
 const branch=harness({role:'Branch Manager',handle});
 assert.equal((await branch.call('complaints-photo',{id:'6ef4e0be-7eac-4fa7-8f57-f121678219ec'})).status,403);
 assert.equal(branch.calls.length,2,'A branch session must never query complaint data');
});
test('resolve original create after branch acceptance uses immutable submitter ownership',async()=>{
 const h=harness({found:true});const r=await h.call('submission',{kind:'create',requestId:'request-1'});
 assert.equal(r.status,200);assert.equal(r.body.found,true);assert.equal(r.body.order.status,'accepted');
 assert.equal(h.calls.filter(c=>c.init.method==='POST').length,1); // read-only projection RPC
});
test('acknowledged edit is found even after its pending marker was cleared',async()=>{
 const h=harness({found:true});const r=await h.call('submission',{kind:'edit',requestId:'request-1'});assert.equal(r.body.found,true);assert.equal(r.body.changeStatus,'applied');
});
test('another submitter sees not-found, never the order projection',async()=>{
 const h=harness();const r=await h.call('submission',{kind:'create',requestId:'request-1'});assert.deepEqual(r.body,{found:false});assert(!h.calls.some(c=>c.url.pathname.includes('/rpc/')));
});
test('branch and supervisor cannot query agent submission identities',async()=>{
 for(const role of ['Branch Manager','Supervisor']){const h=harness({role});assert.equal((await h.call('submission',{kind:'create',requestId:'request-1'})).status,403);assert.equal(h.calls.length,2);}
});
test('malformed or PostgREST-injection identity is rejected before lookup',async()=>{
 for(const requestId of ['', 'x&or=(id.neq.null)', 'x'.repeat(121)]){const h=harness();assert.equal((await h.call('submission',{kind:'edit',requestId})).status,400);assert.equal(h.calls.length,2);}
});
test('failed identity lookup is not interpreted as safe to recreate',async()=>{
 const h=harness({handle:r=>r==='cc_order_events'?Response.json({error:'db down'},{status:503}):null});assert.equal((await h.call('submission',{kind:'create',requestId:'request-1'})).status,503);
});
test('previously committed create can replay when device is now offline',async()=>{
 const h=harness({existing:true,found:true});const r=await h.call('create',{clientRequestId:'request-1',order:{branch:'Synthetic',deviceHealthAware:true}});
 assert.equal(r.status,200,JSON.stringify(r.body));assert(!h.calls.some(c=>c.url.pathname.includes('heartbeats')));assert(h.calls.some(c=>c.url.pathname.endsWith('/cc_create_order_v1')));
});
test('existing create key owned by another account cannot be replayed',async()=>{
 const h=harness({existing:true});assert.equal((await h.call('create',{clientRequestId:'request-1',order:{branch:'Synthetic'}})).status,409);assert(!h.calls.some(c=>c.url.pathname.includes('/rpc/')));
});
test('a definite database branch rejection enters review and does not use an older health lookup',async()=>{
 const h=harness({handle:route=>route==='rpc/cc_create_order_v1'
   ?Response.json({code:'CCB01',message:'The selected branch is temporarily unavailable.'},{status:400}):null});
 const r=await h.call('create',{clientRequestId:'request-1',order:{branch:'Synthetic',deviceHealthAware:true}});
 assert.equal(r.status,409);assert.equal(r.body.code,'BRANCH_UNAVAILABLE');
 assert(!h.calls.some(c=>c.url.pathname.includes('heartbeats')));
});
test('transient create failure is retryable but fingerprint conflict remains 409',async()=>{
 for(const [status,code,expected] of [[503,'',503],[400,'40001',503],[400,'P0001',409]]){
  const h=harness({handle:r=>r==='rpc/cc_create_order_v1'?Response.json({code,message:'synthetic failure'},{status}):null});
  assert.equal((await h.call('create',{clientRequestId:'request-1',order:{branch:'Synthetic'}})).status,expected);
 }
});
test('transient edit failure retries; content-version conflict requires operator review',async()=>{
 for(const [status,code,expected] of [[503,'',503],[400,'40P01',503],[400,'P0001',409]]){
  const h=harness({handle:r=>r==='rpc/cc_submit_order_change_v1'?Response.json({code,message:'order content changed'},{status}):null});
  const result=await h.call('edit',{orderId:'order-1',expectedStatus:'accepted',expectedContentVersion:2,changeMode:'note',snapshot:{generalNotes:'synthetic'},revision:{eventId:'request-1'},idempotencyKey:'request-1'});
  assert.equal(result.status,expected);if(expected===409)assert.equal(result.body.currentOrder.id,'order-1');
 }
});
