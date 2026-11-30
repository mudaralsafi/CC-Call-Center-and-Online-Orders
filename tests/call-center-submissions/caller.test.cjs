const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const app=fs.readFileSync(path.resolve(__dirname,'../../staging-v10.73-v5.62/web/editable-source/app.js'),'utf8');
function extract(name){const m=app.match(new RegExp('^(?:async )?function '+name+'\\([^]*?^}', 'm'));assert(m,name);return m[0];}
function caller(enqueue){
 const elements={confirmOrder:{textContent:'Send'},generalNotes:{value:''},payment:{value:'Cash'},cashChange:{value:''},reviewBranch:{value:'Synthetic'}};
 const errors=[],pages=[];
 const ctx=vm.createContext({crypto:globalThis.crypto,Date,JSON,String,Number,console:{error(){}},
  state:{cart:[{sku:'test',qty:1}],customer:{firstName:'Synthetic',phone:'07000000000'},address:{area:'Synthetic'}},
  window:{CCOrderSubmissions:{enqueue,errorMessage:()=> 'storage error'}},$:id=>elements[id],BRANCHES:['Synthetic'],MENU:[],
  clearFlowValidation(){},validatePersonNames:()=>({ok:true}),bestZone:()=>({id:'test',branch:'Synthetic',eta:40}),routeForZone:()=>({branch:'Synthetic',primary:'Synthetic'}),
  updateBranchOverrideReasonControls(){},currentBranchOverrideReason:()=>({valid:true,changed:false}),branchDeviceInfo:()=>({known:true,offline:false}),branchAreaOverride:()=>({closed:false}),isBranchOpenAt:()=>true,branchBusyInfo:()=>({busy:false}),pricing:()=>({fee:0,sub:5000,total:5000}),etaInfoForBranch:()=>({delay:0,total:40}),buildBranchOverrideRecord:()=>null,currentUserLabel:()=> 'Synthetic',renderCart(){},showPage:p=>pages.push(p),renderDashboard(){},reviewFail:m=>errors.push(m),dashboardText:(ar,en)=>en,orderContentVersion:order=>order.contentVersion});
 for(const n of ['queueOrderSubmission','submissionStorageError','savedEditVersionMessage','confirmOrder'])vm.runInContext(extract(n),ctx);
 return {ctx,errors,pages,run:()=>vm.runInContext('confirmOrder()',ctx)};
}
test('actual confirmOrder retains cart until durable handoff, then releases order page',async()=>{
 let done;const gate=new Promise(r=>done=r),queued=[];
 const h=caller(async(kind,payload)=>{queued.push({kind,payload});await gate;return {id:payload.clientRequestId};});
 const first=h.run();await h.run();assert.equal(queued.length,1);assert.equal(h.ctx.state.cart.length,1);assert.equal(h.pages.length,0);
 done();await first;assert.equal(h.ctx.state.cart.length,0);assert.deepEqual(h.pages,['dashboard']);assert.equal(h.ctx.state.confirmPageBusy,false);
 h.ctx.state.cart=[{sku:'second',qty:1}];await h.run();assert.equal(queued.length,2);assert.notEqual(queued[0].payload.clientRequestId,queued[1].payload.clientRequestId);
});
test('actual confirmOrder storage failure keeps editable draft and re-enables sending',async()=>{
 const h=caller(async()=>{throw new Error('quota');});await h.run();assert.equal(h.ctx.state.cart.length,1);assert.equal(h.pages.length,0);assert.deepEqual(h.errors,['storage error']);assert.equal(h.ctx.state.confirmPageBusy,false);assert.equal(h.ctx.state.orderSubmitInFlight,false);
});
test('logout/account switch during storage handoff cannot clear the new account cart',async()=>{
 let done;const gate=new Promise(r=>done=r),h=caller(async()=>gate);h.ctx.state.sessionUser={id:'A'};
 const pending=h.run();h.ctx.state.sessionUser={id:'B'};h.ctx.state.cart=[{sku:'new-account-cart'}];done();await pending;
 assert.equal(h.ctx.state.cart[0].sku,'new-account-cart');assert.deepEqual(h.pages,[]);
});
test('double click while edit preflight is slow cannot enqueue two revisions',async()=>{
 const h=caller(async()=>{});let done,calls=0;const gate=new Promise(r=>done=r);h.ctx.state.editingOrderId='test';
 h.ctx.fetchCurrentOrderAtomic=async()=>{calls++;await gate;return {id:'test',status:'accepted'};};h.ctx.orderRevisionMode=()=> 'full';h.ctx.setAcceptedOrderEditMode=()=>{};let sent=0;h.ctx.confirmAcceptedOrderEdit=async()=>{sent++;};
 const first=h.run();await h.run();assert.equal(calls,1);done();await first;assert.equal(sent,1);assert.equal(h.ctx.state.confirmPageBusy,false);
});
test('an accepted order with newer contents cannot replace an open or recovered draft',async()=>{
 for(const recovered of [false,true]){
  const h=caller(async()=>assert.fail('A stale draft must not be queued'));
  Object.assign(h.ctx.state,{editingOrderId:'same-order',editingOrderBaseStatus:recovered?'accepted':'waiting',
   editingOrderContentVersion:1,reopenedSubmissionId:recovered?'saved-edit':null});
  h.ctx.fetchCurrentOrderAtomic=async()=>({id:'same-order',status:'accepted',contentVersion:2});
  h.ctx.confirmAcceptedOrderEdit=async()=>assert.fail('Newer contents must not be overwritten');
  await h.run();
  assert.match(h.errors[0],recovered?/original draft is still in Saved submissions/:/draft is still open/);
  assert.equal(h.ctx.state.editingOrderContentVersion,1);
  assert.deepEqual(h.ctx.state.cart,[{sku:'test',qty:1}]);
 }
});
test('item notes preserve historical line identity and prices, including saved drafts with generated IDs',()=>{
 const original={sku:'CC-test',name:'Synthetic',qty:1,basePrice:4500,unitPrice:4500,channelItemId:'online-item',modifiers:[],note:''};
 const elements={modalQty:{value:'1'},itemNote:{value:'saved item note'},itemModal:{classList:{add(){}}}};
 const state={cart:[original,{...original,note:'saved item note'}],editingOrderId:'same-order',modalItem:{sku:original.sku,price:5000},modalMode:'edit',modalEditIndex:0};
 const ctx=vm.createContext({state,$:id=>elements[id],itemMods:()=>[],chosenMods:()=>[],renderCart(){},
  upsertCartLine:()=>assert.fail('A note must not merge existing lines'),orderWithApprovedRevisionSnapshot:order=>order});
 for(const name of ['modifierOptionId','modifierQuantity'])vm.runInContext(app.split(/\r?\n/).find(line=>line.startsWith('function '+name+'(')),ctx);
 for(const name of ['modifierSelectionSignature','addItem','sameOrderItemsForNote','buildNoteOnlySnapshot'])vm.runInContext(extract(name),ctx);
 vm.runInContext('addItem()',ctx);
 assert.deepEqual(JSON.parse(JSON.stringify(state.cart[0])),{...original,note:'saved item note'});
 assert.equal(state.cart.length,2);
 ctx.original=original;
 ctx.saved={...original,id:123,note:'legacy draft note'};
 delete ctx.saved.channelItemId;
 assert.equal(vm.runInContext('sameOrderItemsForNote([original],[saved])',ctx),true);
 const rebuilt=vm.runInContext("buildNoteOnlySnapshot({items:[original]}, {items:[saved],generalNotes:'saved order note'})",ctx);
 assert.deepEqual(JSON.parse(JSON.stringify(rebuilt.items[0])),{...original,note:'legacy draft note'});
 for(const changed of [{qty:2},{unitPrice:5000},{modifiers:[{optionId:'extra',quantity:1}]}]){
  ctx.changed={...ctx.saved,...changed};
  assert.equal(vm.runInContext('sameOrderItemsForNote([original],[changed])',ctx),false);
 }
});
test('late single-order response cannot regress status/version or advance collection cursor',()=>{
 let cache=[];const ctx=vm.createContext({Date,Number,JSON,String,orders:()=>cache,cacheOrderProjection:v=>cache=v,liveVersions:{cc6_orders:'original'},rerenderForRemote(){}});
 for(const n of ['stableOrderStatus','orderContentVersion'])vm.runInContext(app.split(/\r?\n/).find(l=>l.startsWith('function '+n+'(')),ctx);
 for(const n of ['operationalStatusLevel','incomingOrderWins','applyAtomicOrder'])vm.runInContext(extract(n),ctx);
 const apply=o=>{ctx.order=o;vm.runInContext("applyAtomicOrder(order,'later')",ctx);};
 apply({id:'one',status:'dispatched',contentVersion:3,stateUpdatedAt:'2026-09-05T10:01:00Z'});
 apply({id:'one',status:'accepted',contentVersion:2,stateUpdatedAt:'2026-09-05T10:00:00Z'});
 assert.equal(cache[0].status,'dispatched');assert.equal(cache[0].contentVersion,3);assert.equal(ctx.liveVersions.cc6_orders,'original');
});
test('accepted recovery rebuilds a note from current contents and retains the audit changes',()=>{
 const ctx=vm.createContext({Date,JSON,String,Number,Set,
  orderRevisionMode:()=> 'full',orderContentVersion:o=>o.contentVersion,orderWithApprovedRevisionSnapshot:o=>JSON.parse(JSON.stringify(o)),
  revisionEqual:(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null),
  sameOrderItemsForNote:(a,b)=>a[0].qty===b[0].qty,
  buildRevisionRecord:(_kind,before,after)=>({eventId:'new',summary:['audit summary'],changes:[{kind:'order-note',before:before.generalNotes,after:after.generalNotes}]}),
 });
 for(const name of ['revisionFieldValue','branchNoteText','buildNoteOnlySnapshot','buildAcceptedEditAfterStatusChange'])vm.runInContext(extract(name),ctx);
 ctx.currentOrder={id:'same',status:'accepted',contentVersion:4,items:[{qty:1,note:'old item note',basePrice:5000}],generalNotes:'past note',address:{id:'unchanged'},payment:'Cash'};
 ctx.payload={snapshot:{...ctx.currentOrder,generalNotes:'past note | بدون بصل',cashChange:''},revision:{changes:[{kind:'order-note'}]}};
 const next=vm.runInContext('buildAcceptedEditAfterStatusChange(payload,currentOrder)',ctx);
 assert.equal(next.changeMode,'note');assert.equal(next.idempotencyKey,'new');assert.equal(next.expectedContentVersion,4);
 assert.equal(next.snapshot.generalNotes,'past note | بدون بصل');assert.equal(next.snapshot.items[0].basePrice,5000);
 assert.equal(next.revision.note,'بدون بصل');assert.deepEqual(next.revision.summary,['audit summary']);
 ctx.payload.snapshot.cashChange='50000';
 assert.equal(vm.runInContext('buildAcceptedEditAfterStatusChange(payload,currentOrder)',ctx),null);
 ctx.payload.snapshot.cashChange='';
 ctx.payload.snapshot.payment='Card';
 assert.equal(vm.runInContext('buildAcceptedEditAfterStatusChange(payload,currentOrder)',ctx),null);
 ctx.payload.snapshot.payment='Cash';
 ctx.payload.revision.changes.push({kind:'address'});
 assert.equal(vm.runInContext('buildAcceptedEditAfterStatusChange(payload,currentOrder)',ctx),null);
});
test('quick note reads the authoritative accepted status and preserves the modal on a content conflict',async()=>{
 for(const contentVersion of [4,5]){
  const textarea={value:'بدون بصل'},button={textContent:'Send',isConnected:true};
  const shown={id:'one',status:'waiting',contentVersion:4},alerts=[],queued=[];
  const ctx=vm.createContext({liveToken:'session',state:{},alert:m=>alerts.push(m),dashboardText:(_ar,en)=>en,
   $:id=>({revisionNote:textarea,doRevision:button,actionModal:{classList:{add(){}}}}[id]),
   document:{body:{contains:()=>true}},findKnownOrder:()=>shown,orderRevisionMode:()=> 'full',
   orderContentVersion:o=>o.contentVersion,fetchCurrentOrderAtomic:async()=>({...shown,status:'accepted',contentVersion}),
   orderWithApprovedRevisionSnapshot:o=>o,revisionClone:o=>({...o}),buildNoteOnlySnapshot:(_order,snapshot)=>snapshot,
   buildRevisionRecord:()=>({changes:[{kind:'order-note'}]}),
   submitEditedOrderAtomic:async(...args)=>{queued.push(args);return {};},audit(){},renderLiveOrders(){},renderDashboard(){},renderBranch(){}});
  vm.runInContext(extract('reviseOrder'),ctx);
  await vm.runInContext('reviseOrder("one")',ctx);
  assert.equal(button.disabled,false);
  if(contentVersion===4){
   assert.equal(queued[0][0].status,'accepted');assert.equal(queued[0][3],'note');assert.equal(queued[0][5],4);
  }else{
   assert.equal(queued.length,0);assert.equal(textarea.value,'بدون بصل');assert.match(alerts[0],/note is still open/);
  }
 }
});
