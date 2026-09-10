import test from 'node:test';
import assert from 'node:assert/strict';
import {Outbox,parseReceipt,canAct} from '../src/outbox.mjs';
import {Vault} from '../src/vault.mjs';
const cmd=(id='one')=>({action:'dispatch',data:{requestId:id,orderId:'order-'+id}});
test('persists command before first network attempt; duplicate taps are rejected',async()=>{
 const events=[];const box=new Outbox({persist:async()=>events.push('saved'),send:async()=>{events.push('sent');return {ok:true}}});
 await box.enqueue(cmd());await assert.rejects(box.enqueue(cmd()),/ORDER_ACTION_PENDING/);await box.flush();
 assert.deepEqual(events,['saved','sent','saved']);assert.equal(box.items.length,0);
});
test('unknown network outcome survives restart with identical request identity',async()=>{
 let disk;const sent=[];let box=new Outbox({persist:async rows=>disk=structuredClone(rows),send:async(a,d)=>{sent.push(d.requestId);throw Error('offline')}});
 await box.enqueue(cmd());await box.flush();assert.equal(box.items[0].state,'pending');
 box=new Outbox({items:disk,persist:async rows=>disk=structuredClone(rows),send:async(a,d)=>{sent.push(d.requestId);return {ok:true}}});
 await box.flush();assert.deepEqual(sent,['one','one']);assert.deepEqual(disk,[]);
});
test('version conflict requires review, never automatic retry with a new version',async()=>{
 let calls=0;const box=new Outbox({persist:async()=>{},send:async()=>{calls++;return {ok:false,code:'VERSION_CONFLICT'}}});
 await box.enqueue(cmd());await box.flush();await box.flush();assert.equal(calls,1);assert.equal(box.items[0].state,'review');
 await box.dismiss('one');assert.equal(box.items.length,0);
});
test('one sender despite concurrent reconnect triggers',async()=>{
 let calls=0;const box=new Outbox({persist:async()=>{},send:async()=>{calls++;await new Promise(r=>setTimeout(r,10));return {ok:true}}});
 await box.enqueue(cmd());await Promise.all([box.flush(),box.flush(),box.flush()]);assert.equal(calls,1);
});
test('storage failure prevents sending; ambiguous pending operation cannot be dismissed',async()=>{
 let calls=0;const box=new Outbox({persist:async()=>{throw Error('disk')},send:async()=>calls++});
 await assert.rejects(box.enqueue(cmd()),/disk/);await box.flush();assert.equal(calls,0);
 const pending=new Outbox({items:[{...cmd(),state:'pending'}],persist:async()=>{},send:async()=>{}});
 await assert.rejects(pending.dismiss('one'),/ACTION_STILL_PENDING/);
});
test('encrypted vault commits manifest last and keeps old document on interrupted write',async()=>{
 const map=new Map();let fail=false;
 const store={getItemAsync:async k=>map.get(k)??null,setItemAsync:async(k,v)=>{if(fail&&k.endsWith('.1'))throw Error('interrupted');map.set(k,v)},deleteItemAsync:async k=>map.delete(k)};
 const vault=new Vault(store,'rider');await vault.write({note:'old'});fail=true;
 await assert.rejects(vault.write({note:'س'.repeat(1000)}),/interrupted/);assert.deepEqual(await vault.read(),{note:'old'});
 fail=false;await vault.write({note:'new'});assert.deepEqual(await vault.read(),{note:'new'});
});
test('only exact Staging receipt QR format; no arbitrary link opening',()=>{
 assert(parseReceipt('ccr1:staging:11111111-2222-3333-4444-555555555555'));
 for(const x of ['https://example.com','ccr1:live:11111111-2222-3333-4444-555555555555','1234'])assert.equal(parseReceipt(x),null);
});
test('pending changes block departure; terminal orders have no rider actions',()=>{
 assert.equal(canAct({status:'accepted',pendingChange:true},'dispatch',false),false);
 for(const status of ['delivered','failed','cancelled'])for(const action of ['dispatch','deliver','fail'])assert.equal(canAct({status},action,false),false);
 assert.equal(canAct({status:'dispatched'},'deliver',true),false);
});

test('acknowledgement persistence failure retains the same command for idempotent recovery',async()=>{
 let disk=[],fail=false;const sent=[];
 const box=new Outbox({persist:async rows=>{if(fail)throw Error('disk');disk=structuredClone(rows)},send:async(a,d)=>{sent.push(d.requestId);return {ok:true}}});
 await box.enqueue(cmd());fail=true;await assert.rejects(box.flush(),/disk/);
 assert.equal(box.items[0].data.requestId,'one');assert.equal(disk[0].data.requestId,'one');
 fail=false;await box.flush();assert.deepEqual(sent,['one','one']);assert.deepEqual(disk,[]);
});

test('concurrent cache refresh and another enqueue never overwrite a pending command',async()=>{
 let disk=[],unblock,entered;const started=new Promise(r=>entered=r);
 const hold=new Promise(r=>unblock=r);let block=false;
 const box=new Outbox({persist:async rows=>{if(block){entered();await hold}disk=structuredClone(rows)},send:async()=>{throw Error('offline')}});
 await box.enqueue(cmd('one'));block=true;
 const add=box.enqueue(cmd('two'));await started;
 const checkpoint=box.checkpoint();unblock();await Promise.all([add,checkpoint]);
 assert.deepEqual(disk.map(x=>x.data.requestId),['one','two']);
 assert.deepEqual(box.items,disk);
});

test('another order can queue while a response is in flight; neither action is lost',async()=>{
 let disk=[],release,entered;const started=new Promise(r=>entered=r),hold=new Promise(r=>release=r);
 const box=new Outbox({persist:async rows=>disk=structuredClone(rows),send:async()=>{entered();await hold;return {ok:true}}});
 await box.enqueue(cmd('one'));const flight=box.flush();await started;
 await box.enqueue(cmd('two'));release();await flight;
 assert.deepEqual(disk.map(x=>x.data.requestId),['two']);
 assert.deepEqual(box.items,disk);
});

test('unchanged foreground polling does not repeatedly rewrite encrypted order cache',async()=>{
 const map=new Map();let writes=0;
 const vault=new Vault({getItemAsync:async k=>map.get(k)??null,setItemAsync:async(k,v)=>{writes++;map.set(k,v)},deleteItemAsync:async k=>map.delete(k)},'rider');
 await vault.write({pending:[],data:{orders:[]}});const initial=writes;
 await Promise.all([vault.write({pending:[],data:{orders:[]}}),vault.write({pending:[],data:{orders:[]}})]);
 assert.equal(writes,initial);
});
