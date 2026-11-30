const test=require('node:test'),assert=require('node:assert/strict');
const {create,canReopenAcceptedEdit,MAX_AUTOMATIC_AGE}=require('../../staging-v10.73-v5.62/web/editable-source/durable_outbox.js');
const {randomUUID}=require('node:crypto');
function memory(){const rows=new Map();return {rows,async list(scope){return structuredClone([...rows.values()].filter(x=>x.scope===scope));},async mutate(id,fn){const old=rows.get(id),next=fn(old?structuredClone(old):null);if(next===null)rows.delete(id);else if(next!==undefined)rows.set(id,structuredClone(next));return structuredClone(rows.get(id)||null);},async replace(id,fn){const next=fn(structuredClone(rows.get(id)||null));if(rows.has(next.id))throw Error('already exists');rows.set(next.id,structuredClone(next));rows.delete(id);return structuredClone(next);}};}
const ok=body=>({ok:true,status:200,body});
const response=(status,error)=>({ok:false,status,body:{error}});
function setup(overrides={}){
  let time=100000,owner='staging|agent-A';const store=overrides.store||memory(),saved=new Map(),writes=[];
  const transport=async(action,body)=>{
    if(action==='submission')return ok(saved.has(body.requestId)?{found:true,...saved.get(body.requestId)}:{found:false});
    writes.push(structuredClone(body));const id=body.clientRequestId||body.idempotencyKey;
    if(!saved.has(id))saved.set(id,{order:{id:'order-'+id,contentVersion:1,status:'waiting',...body.order},updatedAt:'2026-09-05T00:00:00Z'});
    return ok(saved.get(id));
  };
  const settings={store,scope:()=>owner,now:()=>time,random:()=>0,transport,...overrides};
  const box=create(settings);
  return {box,store,saved,writes,settings,advance(ms){time+=ms;},owner(x){owner=x;},transport};
}
async function idle(box){for(let i=0;i<100;i++){await new Promise(setImmediate);if(!box.inFlight())return;}throw new Error('Worker did not settle');}
async function send(s){await s.box.tick();await idle(s.box);}
const payload=()=>({clientRequestId:randomUUID(),order:{firstName:'Synthetic',phone:'07000000000',branch:'Harithiya',createdAt:'fixed',items:[{sku:'test',qty:1}]}});

test('local persistence releases caller before slow transport; another order progresses',async()=>{
 const s=setup();let release;const pending=new Promise(r=>release=r);let blocked;
 s.settings.transport=async(a,b)=>{if(a==='create'&&b.clientRequestId===blocked)await pending;return s.transport(a,b);};
 s.box=create(s.settings);const first=payload();blocked=first.clientRequestId;
 await s.box.enqueue('create',first,{});await s.box.tick();await new Promise(setImmediate);
 const second=payload();await s.box.enqueue('create',second,{});await s.box.tick();
 for(let i=0;i<10;i++)await new Promise(setImmediate);
 assert.equal((await s.box.list()).find(x=>x.id===second.clientRequestId).status,'confirmed');
 assert.equal((await s.box.list()).find(x=>x.id===first.clientRequestId).status,'sending');
 release();await idle(s.box);assert.equal(s.saved.size,2);
});
test('lost response after commit is resolved without another create',async()=>{
 const s=setup();s.box=create({...s.settings,transport:async(a,b)=>{const result=await s.transport(a,b);if(a==='create')throw new Error('lost response');return result;}});
 const body=payload();await s.box.enqueue('create',body,{});await send(s);
 assert.equal((await s.box.list())[0].status,'retrying');s.advance(2000);await send(s);
 assert.equal((await s.box.list())[0].status,'confirmed');assert.equal(s.saved.size,1);assert.equal(s.writes.length,1);
});
test('timeout before commit retries byte-identical frozen envelope',async()=>{
 const s=setup();let calls=0;const sent=[];s.box=create({...s.settings,transport:async(a,b)=>{if(a==='create'){sent.push(JSON.stringify(b));if(++calls===1)throw new Error('offline');}return s.transport(a,b);}});
 const body=payload();await s.box.enqueue('create',body,{});body.order.createdAt='changed';body.order.items[0].qty=999;
 await send(s);s.advance(2000);await send(s);assert.equal(sent.length,2);assert.equal(sent[0],sent[1]);assert.equal((await s.box.list())[0].status,'confirmed');
});
test('two workers/tabs lease one submission once',async()=>{
 const s=setup(),other=create(s.settings);await s.box.enqueue('create',payload(),{});
 await Promise.all([s.box.tick(),other.tick()]);await Promise.all([idle(s.box),idle(other)]);
 assert.equal(s.writes.length,1);assert.equal(s.saved.size,1);
});
test('restart recovers expired lease and resolves committed request',async()=>{
 const s=setup(),body=payload();await s.box.enqueue('create',body,{});
 await s.store.mutate(body.clientRequestId,x=>({...x,status:'sending',leaseToken:'dead-process',leaseUntil:130000,attempts:1}));
 await s.transport('create',body);s.advance(61000);s.box=create(s.settings);await send(s);
 assert.equal(s.writes.length,1);assert.equal((await s.box.list())[0].status,'confirmed');
});
test('storage failure keeps draft handoff rejected and never calls transport',async()=>{
 let requests=0;const s=setup({store:{list:async()=>[],mutate:async()=>{throw new Error('quota');}},transport:async()=>{requests++;}});
 await assert.rejects(s.box.enqueue('create',payload(),{}),/quota/);assert.equal(requests,0);
});
test('different user cannot view or retry another user queue',async()=>{
 const s=setup(),body=payload();await s.box.enqueue('create',body,{});s.owner('staging|agent-B');
 assert.equal((await s.box.list()).length,0);await s.box.retry(body.clientRequestId);await send(s);assert.equal(s.writes.length,0);
 s.owner('live|agent-A');assert.equal((await s.box.list()).length,0);
});
test('logout during resolution pauses before write; original owner can resume',async()=>{
 const s=setup();s.box=create({...s.settings,transport:async(a,b)=>{if(a==='submission'){s.owner('');return ok({found:false});}return s.transport(a,b);}});
 const body=payload();await s.box.enqueue('create',body,{});await send(s);assert.equal(s.writes.length,0);
 s.owner('staging|agent-A');assert.equal((await s.box.list())[0].status,'paused');
 s.box=create(s.settings);await s.box.retry(body.clientRequestId);await idle(s.box);await send(s);assert.equal(s.saved.size,1);
});
test('401 pauses; 503 retries; a version conflict requires review without rebasing',async()=>{
 for(const [status,expected] of [[401,'paused'],[503,'retrying'],[409,'review']]){
  let creates=0;const s=setup({transport:async a=>{if(a==='submission')return ok({found:false});creates++;return response(status,'injected');}});
  await s.box.enqueue('edit',{idempotencyKey:randomUUID(),orderId:'known',expectedContentVersion:4,snapshot:{}},{});await send(s);
  assert.equal((await s.box.list())[0].status,expected);s.advance(1000);if(status===409){await send(s);assert.equal(creates,1);}
 }
});
test('waiting edits rejected after acceptance can reopen, including legacy records, and never retry stale envelopes',async()=>{
 const s=setup({transport:async(action,body)=>{
  if(action==='submission')return ok({found:false});
  s.writes.push(body);
  return {ok:false,status:409,body:{code:'ORDER_STATUS_CHANGED',error:'status conflict: expected waiting, current accepted',currentOrder:{status:'accepted'}}};
 }});
 const draft={idempotencyKey:'old-edit',orderId:'same-order',expectedStatus:'waiting',expectedContentVersion:1,changeMode:'waiting',snapshot:{items:[{qty:2,note:'item note'}],generalNotes:'order note'}};
 await s.box.enqueue('edit',draft,{});
 await send(s);
 const entry=(await s.box.list())[0];
 assert.equal(entry.errorCode,'ORDER_ACCEPTED_DURING_EDIT');
 assert.equal(canReopenAcceptedEdit(entry),true);
 assert.deepEqual(entry.payload,draft);
 await s.box.retry(entry.id);await send(s);
 assert.equal(s.writes.length,1);
 assert.equal((await s.box.list())[0].status,'review');
 const legacy={...entry,errorCode:'SERVER_REVIEW',errorDetail:'status conflict: expected waiting, current accepted'};
 assert.equal(canReopenAcceptedEdit(legacy),true);
 assert.equal(canReopenAcceptedEdit({...legacy,errorDetail:'status conflict: expected waiting, current dispatched'}),false);
 assert.equal(canReopenAcceptedEdit({...entry,payload:{...draft,expectedStatus:'accepted'}}),false);
});
test('old queued order is resolved but not newly sent without operator retry',async()=>{
 const s=setup();await s.box.enqueue('create',payload(),{});s.advance(MAX_AUTOMATIC_AGE+1);await send(s);
 assert.equal(s.writes.length,0);assert.equal((await s.box.list())[0].status,'review');
});
test('a definitively rejected waiting edit is converted once even with two tabs and a lost accepted response',async()=>{
 const draft={idempotencyKey:'waiting-edit',orderId:'same-order',expectedStatus:'waiting',expectedContentVersion:4,changeMode:'waiting',snapshot:{items:[{qty:2}]}};
 const accepted={id:'same-order',status:'accepted',contentVersion:4};
 let committed,builds=0;
 const calls=[];
 const s=setup({acceptedEdit:p=>{builds++;return {...p,idempotencyKey:'accepted-edit',expectedStatus:'accepted',changeMode:'revision'};},
  transport:async(action,body)=>{
   if(action==='submission')return ok(body.requestId==='accepted-edit'&&committed?{found:true,...committed}:{found:false});
   calls.push(body.idempotencyKey);
   if(body.expectedStatus==='waiting')return {ok:false,status:409,body:{code:'ORDER_STATUS_CHANGED',currentOrder:accepted}};
   committed={order:accepted,changeStatus:'pending'};
   throw new Error('Accepted request response lost');
  }});
 const tab=create(s.settings);
 await s.box.enqueue('edit',draft,{});
 const cycle=async()=>{await Promise.all([s.box.tick(),tab.tick()]);await Promise.all([idle(s.box),idle(tab)]);};
 await cycle();
 const queued=(await s.box.list())[0];
 assert.equal(queued.id,'accepted-edit');assert.equal(queued.status,'queued');assert.equal(queued.payload.snapshot.items[0].qty,2);
 await cycle();s.advance(3000);await cycle();
 assert.deepEqual(calls,['waiting-edit','accepted-edit']);
 assert.equal(builds,1);assert.equal((await s.box.list())[0].status,'confirmed');
});
test('newer content or a failed atomic replacement keeps the original edit in review',async()=>{
 for(const failure of ['new version','storage']){
  const store=memory();
  if(failure==='storage')store.replace=async()=>{throw Error('storage full');};
  let converted=0,writes=0;
  const s=setup({store,acceptedEdit:p=>{converted++;return {...p,idempotencyKey:'new',expectedStatus:'accepted',changeMode:'note'};},
   transport:async action=>{
    if(action==='submission')return ok({found:false});
    writes++;
    return {ok:false,status:409,body:{code:'ORDER_STATUS_CHANGED',currentOrder:{id:'order',status:'accepted',contentVersion:failure==='new version'?8:7}}};
   }});
  const original={idempotencyKey:'old',orderId:'order',expectedStatus:'waiting',expectedContentVersion:7,changeMode:'waiting',snapshot:{items:[{qty:1}]}};
  await s.box.enqueue('edit',original,{});
  await send(s);s.advance(5000);await send(s);
  assert.equal(writes,1);assert.equal(converted,failure==='storage'?1:0);
  const entry=(await s.box.list())[0];
  assert.equal(entry.status,'review');assert.deepEqual(entry.payload,original);
 }
});
test('an unavailable branch keeps the saved order and the same submission identity on retry',async()=>{
 const s=setup(),attempts=[];let disconnected=true;
 s.box=create({...s.settings,transport:async(action,body)=>{
  if(action==='create'){
   attempts.push(structuredClone(body));
   if(disconnected)return {ok:false,status:409,body:{code:'BRANCH_UNAVAILABLE',error:'Temporarily unavailable'}};
  }
  return s.transport(action,body);
 }});
 const order=payload();await s.box.enqueue('create',order,{});await send(s);
 assert.equal((await s.box.list())[0].errorCode,'BRANCH_UNAVAILABLE');
 s.advance(30000);await send(s);assert.equal(attempts.length,1);
 disconnected=false;await s.box.retry(order.clientRequestId);await idle(s.box);await send(s);
 assert.deepEqual(attempts,[order,order]);assert.equal(s.saved.size,1);
 assert.equal((await s.box.list())[0].status,'confirmed');
});
test('five automatic failures stop; manual retry preserves submission identity',async()=>{
 let fail=true;const s=setup();s.box=create({...s.settings,transport:(a,b)=>a==='create'&&fail?Promise.reject(new Error('offline')):s.transport(a,b)});
 const body=payload();await s.box.enqueue('create',body,{});
 for(let i=0;i<5;i++){await send(s);s.advance(15000);}
 assert.equal((await s.box.list())[0].status,'review');fail=false;await s.box.retry(body.clientRequestId);await idle(s.box);await send(s);
 assert.equal((await s.box.list())[0].status,'confirmed');assert.equal(s.saved.size,1);
});
test('cache/render failure never changes committed success into a resend',async()=>{
 let warned=false;const s=setup({onChange(){throw new Error('render');},onConfirmed(){throw new Error('cache full');},onCacheError(){warned=true;}});
 await s.box.enqueue('create',payload(),{});await send(s);assert(warned);assert.equal((await s.box.list())[0].status,'confirmed');s.advance(60000);await send(s);assert.equal(s.writes.length,1);
});
test('unconfirmed records cannot be discarded; confirmed dismiss is allowed',async()=>{
 const s=setup(),body=payload();await s.box.enqueue('create',body,{});await s.box.dismiss(body.clientRequestId);assert.equal((await s.box.list()).length,1);
 await send(s);await s.box.dismiss(body.clientRequestId);assert.equal((await s.box.list()).length,0);
});
test('submission key collision with changed content is refused',async()=>{
 const s=setup(),body=payload();await s.box.enqueue('create',body,{});body.order.items[0].qty=2;
 await assert.rejects(s.box.enqueue('create',body,{}),/SUBMISSION_ID_CONFLICT/);
});
test('edit lost response after branch acknowledgement resolves the original change',async()=>{
 const s=setup();s.box=create({...s.settings,transport:async(a,b)=>{const result=await s.transport(a,b);if(a==='edit')throw new Error('lost change response');return result;}});
 const key=randomUUID();await s.box.enqueue('edit',{idempotencyKey:key,orderId:'order-1',expectedContentVersion:2,snapshot:{generalNotes:'note'}},{});await send(s);
 s.saved.set(key,{order:{id:'order-1',contentVersion:3,generalNotes:'note'},changeStatus:'applied'});s.advance(2000);await send(s);
 assert.equal((await s.box.list())[0].status,'confirmed');assert.equal(s.writes.length,1);assert.equal((await s.box.list())[0].result.order.generalNotes,'note');
});
test('retention prunes only old/excess confirmed data, never unconfirmed orders',async()=>{
 const s=setup();
 for(let i=0;i<55;i++){const p=payload();await s.box.enqueue('create',p,{});await s.store.mutate(p.clientRequestId,x=>({...x,status:'confirmed',updatedAt:100000+i}));}
 const pending=payload();await s.box.enqueue('create',pending,{});s.advance(86400100);await send(s);
 const remaining=await s.box.list();assert.equal(remaining.length,1);assert.equal(remaining[0].id,pending.clientRequestId);assert.equal(remaining[0].status,'review');
});
test('100-order burst with two workers and lost responses preserves every unique order',async()=>{
 const s=setup(),lost=new Set();
 const flaky=async(a,b)=>{const r=await s.transport(a,b);if(a==='create'&&!lost.has(b.clientRequestId)){lost.add(b.clientRequestId);throw new Error('lost after commit');}return r;};
 s.box=create({...s.settings,transport:flaky});const second=create({...s.settings,transport:flaky});
 for(let i=0;i<100;i++)await s.box.enqueue('create',payload(),{});
 await assert.rejects(s.box.enqueue('create',payload(),{}),/PENDING_QUEUE_FULL/);
 for(let i=0;i<60;i++){await Promise.all([s.box.tick(),second.tick()]);await Promise.all([idle(s.box),idle(second)]);s.advance(1000);}
 assert.equal(s.saved.size,100);assert.equal(s.writes.length,100);assert((await s.box.list()).every(x=>x.status==='confirmed'));
});
