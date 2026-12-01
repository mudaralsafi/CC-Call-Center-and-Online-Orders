// LIVE-ONLY HISTORICAL VERIFIER. Excluded from the Staging test command.
// This script asserts historical Live labels and is retained only for provenance.
const assert=require('assert');
const fs=require('fs');
const path=require('path');
const vm=require('vm');
const{webcrypto}=require('crypto');

const root=__dirname;
const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const menuBulk=fs.readFileSync(path.join(root,'menu_bulk.js'),'utf8');
const modifiers=fs.readFileSync(path.join(root,'modifier_groups.js'),'utf8');
const checks=[];

function check(name,fn){fn();checks.push(name)}
function between(start,end){
 const from=app.indexOf(start),to=app.indexOf(end,from);
 assert(from>=0,`Missing start marker: ${start}`);
 assert(to>from,`Missing end marker: ${end}`);
 return app.slice(from,to);
}
function context(values={}){const c={console,...values};vm.createContext(c);return c}

check('app.js parses',()=>new Function(app));
check('v10.57 live metadata and cache keys',()=>{
 assert(html.includes('LIVE v10.57'));
 assert(html.includes('data-admin-ui-version="10.57"'));
 for(const asset of ['styles.css','dashboard_v10_56.css','agent_ui_v10_57.css','app.js','modifier_groups.js','area_import.js','menu_bulk.js','i18n.js','v9_features.js','agent_ui_v10_57.js'])assert(html.includes(`${asset}?v=10.57`),asset);
});
check('live API project remains selected',()=>{
 const projects=[...app.matchAll(/https:\/\/([a-z]+)\.supabase\.co\//g)].map(x=>x[1]);
 assert(projects.length>=5);
 assert(projects.every(x=>x==='YOUR_LIVE_SUPABASE_PROJECT_REF'));
});
check('live actions cannot be mistaken for staging deployment',()=>{
 for(const source of [html,menuBulk,modifiers]){
  assert(!source.includes('IMPORT TO STAGING'));
  assert(!source.includes('PUBLISH DRAFT TO STAGING'));
 }
 assert(html.includes('IMPORT TO LIVE'));
 assert(html.includes('id="publishMenuDraftBtn">Publish Draft'));
 assert(fs.readFileSync(path.join(root,'i18n.js'),'utf8').includes("'City Center LIVE Operations';"));
});

const revisionContext=context({crypto:webcrypto,currentUserLabel:()=> 'Verifier',currentRole:()=> 'Call Center Agent'});
vm.runInContext(between('function newRevisionEventId','function loadOrderForEdit'),revisionContext);
check('structured revision captures exact item note and order note changes',()=>{
 const before={
  items:[{id:'line-1',sku:'CC-1001',name:'Chicken Shawarma',qty:1,unitPrice:6000,modifiers:[{name:'No Onion',price:0}],note:'Sauce on side'}],
  generalNotes:'Call first',address:{label:'Home',city:'Baghdad',area:'Mansour',street:'14 Ramadan',details:'Gate 2'},
  branch:'Harithiya',payment:'Cash',cashChange:'10000',deliveryWhen:'now',scheduledAt:null,deliveryFee:2000,finalTotal:8000,eta:45
 };
 const after=JSON.parse(JSON.stringify(before));
 after.items[0].qty=2;after.items[0].note='No pickles';after.items[0].modifiers=[{name:'Extra Sauce',price:500}];after.generalNotes='Call at gate';
 const record=revisionContext.buildRevisionRecord('full-edit',before,after,'2026-08-24T00:00:00.000Z');
 assert(record.id===record.eventId&&record.eventId.startsWith('rev-'));
 assert(record.eventVersion===1&&record.receiptText==='');
 const itemNote=record.changes.find(x=>x.kind==='item-note');
 assert(itemNote&&itemNote.before==='Sauce on side'&&itemNote.after==='No pickles');
 const orderNote=record.changes.find(x=>x.kind==='order-note');
 assert(orderNote&&orderNote.before==='Call first'&&orderNote.after==='Call at gate');
 assert(record.changes.some(x=>x.kind==='item-quantity'));
 assert(record.changes.some(x=>x.kind==='item-modifiers'));
 assert(new Set(record.changes.map(x=>x.id)).size===record.changes.length);
 assert(record.changes.every(x=>x.eventId===record.eventId&&x.summary&&Object.prototype.hasOwnProperty.call(x,'before')&&Object.prototype.hasOwnProperty.call(x,'after')));
});
check('new revision records receive distinct immutable IDs',()=>{
 const base={items:[],generalNotes:'',address:{},branch:'A'};
 const changed={...base,generalNotes:'One'};
 const a=revisionContext.buildRevisionRecord('text-note',base,changed);
 const b=revisionContext.buildRevisionRecord('text-note',base,changed);
 assert(a.eventId!==b.eventId);
 assert(a.changes.every(x=>x.id.startsWith(`${a.eventId}:c`)));
});

const conflictContext=context({revisionClone:value=>value===undefined?null:JSON.parse(JSON.stringify(value)),orders:()=>[]});
vm.runInContext(between('function recordStamp','function liveVersionMs'),conflictContext);
check('conflict merge preserves branch status while adding producer revision',()=>{
 const remote=[{id:7,status:'accepted',acceptedAt:'2026-08-24T10:01:00.000Z',createdAt:'2026-08-24T10:00:00.000Z',statusHistory:[{status:'accepted',at:'2026-08-24T10:01:00.000Z',by:'Branch'}]}];
 const local=[{id:7,status:'waiting',createdAt:'2026-08-24T10:00:00.000Z',revision:{id:'rev-local',eventId:'rev-local',at:'2026-08-24T10:02:00.000Z'},revisionAck:false,statusHistory:[{status:'revision pending',at:'2026-08-24T10:02:00.000Z',by:'Agent',eventId:'rev-local'}]}];
 const merged=conflictContext.mergeOrdersForConflict(remote,local);
 assert(merged[0].status==='accepted');
 assert(merged[0].revision.eventId==='rev-local');
 assert(conflictContext.writeIntentPreserved('cc6_orders',local,merged)===true);
});
check('conflicting concurrent revision is rejected instead of overwritten',()=>{
 const remote=[{id:7,status:'accepted',createdAt:'2026-08-24T10:00:00.000Z',revision:{eventId:'rev-remote',at:'2026-08-24T10:03:00.000Z'},revisionAck:false}];
 const local=[{id:7,status:'waiting',createdAt:'2026-08-24T10:00:00.000Z',revision:{eventId:'rev-local',at:'2026-08-24T10:02:00.000Z'},revisionAck:false}];
 const merged=conflictContext.mergeOrdersForConflict(remote,local);
 assert(merged[0].revision.eventId==='rev-remote');
 assert(conflictContext.writeIntentPreserved('cc6_orders',local,merged)===false);
});
check('revision acknowledgement survives an operational-state conflict',()=>{
 const remote=[{id:8,status:'dispatched',dispatchedAt:'2026-08-24T10:04:00.000Z',createdAt:'2026-08-24T10:00:00.000Z',revision:{eventId:'rev-ack',at:'2026-08-24T10:02:00.000Z'},revisionAck:false,statusHistory:[]}];
 const local=[{id:8,status:'accepted',createdAt:'2026-08-24T10:00:00.000Z',revision:{eventId:'rev-ack',at:'2026-08-24T10:02:00.000Z'},revisionAck:true,revisionAckAt:'2026-08-24T10:03:00.000Z',statusHistory:[{status:'revision approved',at:'2026-08-24T10:03:00.000Z',eventId:'rev-ack'}]}];
 const merged=conflictContext.mergeOrdersForConflict(remote,local);
 assert(merged[0].status==='dispatched');
 assert(merged[0].revisionAck===true&&merged[0].revisionAckAt===local[0].revisionAckAt);
 assert(conflictContext.writeIntentPreserved('cc6_orders',local,merged)===true);
});
check('status regression guard retains new revision payload',()=>{
 const local={id:9,status:'accepted',acceptedAt:'2026-08-24T10:01:00.000Z',createdAt:'2026-08-24T10:00:00.000Z',statusHistory:[]};
 conflictContext.orders=()=>[local];
 const result=conflictContext.protectOrdersFromVisualRegression([{id:9,status:'waiting',createdAt:local.createdAt,revision:{eventId:'rev-new'},revisionAck:false,statusHistory:[]}])[0];
 assert(result.status==='accepted');
 assert(result.revision.eventId==='rev-new');
});

function memoryStorage(initial={}){const data=new Map(Object.entries(initial));return{getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k),value:k=>data.get(k)}}
const storage=memoryStorage({test_key:JSON.stringify({value:1})});
const replayContext=context({
 liveVersions:{test_key:'2026-08-24T12:00:00.000Z'},liveApplying:false,localStorage:storage,
 protectOrdersFromVisualRegression:v=>v,MENU:null,CATEGORIES:[],state:{category:'',availabilityCategory:''},refreshBranchSelectors:()=>{}
});
vm.runInContext(between('function liveVersionMs','let approvedRevisionMaterializing'),replayContext);
check('overlap replay is idempotent for identical payload',()=>{
 assert(replayContext.applyRemoteKey('test_key',{value:1},'2026-08-24T12:00:00.000Z')===false);
 assert(storage.value('test_key')===JSON.stringify({value:1}));
});
check('same timestamp with different value is applied',()=>{
 assert(replayContext.applyRemoteKey('test_key',{value:2},'2026-08-24T12:00:00.000Z')===true);
 assert(storage.value('test_key')===JSON.stringify({value:2}));
});
check('strictly older replay cannot overwrite newer state',()=>{
 assert(replayContext.applyRemoteKey('test_key',{value:3},'2026-08-24T11:59:59.999Z')===false);
 assert(storage.value('test_key')===JSON.stringify({value:2}));
});

const receiptContext=context({});
vm.runInContext(between('function normalizedReceiptText','function renderAvailability'),receiptContext);
check('receipt revision text is deduplicated',()=>{
 assert(receiptContext.revisionReceiptText({revision:{note:'No onion',receiptText:''}},{generalNotes:'No onion'})==='');
 assert(receiptContext.revisionReceiptText({revision:{note:'No onion'}},{generalNotes:' No   Onion '})==='');
 assert(receiptContext.revisionReceiptText({revision:{note:'No onion'}},{generalNotes:'Call first | No onion'})==='');
 assert(receiptContext.revisionReceiptText({revision:{note:'No onion'}},{items:[{note:'No onion'}]})==='');
 assert(receiptContext.revisionReceiptText({revision:{note:'Use gate 2'}},{generalNotes:'No onion'})==='Use gate 2');
});

check('revision submit paths await and validate save',()=>{
 const full=between('if(state.editingOrderId){','if(state.orderSubmitInFlight)return;');
 const quick=between('async function reviseOrder','function orderDueNow');
 assert(full.includes("const ok=await save('cc6_orders',all);if(ok!==true)"));
 assert(quick.includes("const ok=await save('cc6_orders',all);if(ok!==true)"));
 assert(!/\bo\.noteNotice\s*=/.test(full));
 assert(/\bo\.noteNotice\s*=/.test(quick));
 assert(quick.includes('id:eventId,eventId'));
 assert(app.includes("if(!body?.updatedAt){reportLiveSaveFailure"));
 assert(app.includes('writeIntentPreserved(key,value,merged)'));
});

check('history text is escaped and acknowledgement is a targeted server operation',()=>{
 const history=between("$('actionTitle').textContent=act==='cancel'?'Cancel Order':'Order History';",'function cancelOrder');
 assert(history.includes("escapeHtml(h?.by||'')"));
 assert(history.includes("escapeHtml(h?.status||'')"));
 const ack=between("if(act==='ack'){",'const transition=transitions[act]');
 assert(ack.includes("orderFetch('acknowledge'"));
 assert(ack.includes('applyAtomicOrder(updated'));
 assert(!ack.includes("save('cc6_orders'"));
});

check('hot synchronization is direct, single-flight, and non-overlapping',()=>{
 assert(app.includes('const CORE_API="https://YOUR_LIVE_SUPABASE_PROJECT_REF.supabase.co/functions/v1/city-center-live-api"'));
 const poll=between('async function livePoll','function startLivePolling');
 assert(poll.includes('livePollInFlight=true'));
 assert(poll.includes('finally{livePollInFlight=false}'));
 assert(poll.includes('setTimeout(runLivePollLoop'));
 assert(!app.includes('setInterval(livePoll'));
});

check('area management rendering never writes assignments',()=>{
 const render=between('function renderAreaManagement','function renderAreaRoutes');
 assert(!render.includes('syncAreaAssignmentsToBranchLoad'));
 assert(app.includes('function saveAreaRoute'));
 assert(app.includes('function deleteAreaRoute'));
});

check('legacy independent full redraw timer is removed',()=>{
 const v9=fs.readFileSync(path.join(root,'v9_features.js'),'utf8');
 assert(!/setInterval\s*\([^)]*(?:renderDashboard|renderBranch|renderAdmin)/s.test(v9));
});

check('stored operator and imported text is escaped before HTML rendering',()=>{
 const customer=between('function renderPhoneSuggestions','const BLACKLIST_REASONS');
 assert(customer.includes('data-phone="${escapeHtml(c.phone)}"'));
 assert(customer.includes("escapeHtml(c.firstName||'')"));
 const receipt=between('function printMain','function renderAvailability');
 for(const value of ['i.name','i.note','o.generalNotes','revisionText','address.details'])assert(receipt.includes(`escapeHtml(${value})`),value);
 const area=between('function renderAreaOptions','function setAddressFormMode');
 assert(area.includes('value="${escapeHtml(a)}"'));
 const zone=between('function renderZonePreview','function validateCustomer');
 assert(zone.includes('escapeHtml(r.reason)'));
 const pos=between('function renderCategories','function openItem');
 assert(pos.includes('${escapeHtml(c)}</button>'));
 assert(pos.includes('data-sku="${escapeHtml(i.sku)}"'));
 assert(pos.includes('<span class="pname">${escapeHtml(i.name)}</span>'));
 const availability=between('function renderAvailability','function renderBackupBranchConfig');
 assert(availability.includes('<h2>${escapeHtml(branch)} Item Availability</h2>'));
 assert(availability.includes('data-av-sku="${escapeHtml(i.sku)}"'));
 const backup=between('function renderBackupBranchConfig','function collectBackups');
 assert(backup.includes('data-backup-branch="${escapeHtml(b)}"'));
});

check('v10.56 dashboard uses explicit operational categories',()=>{
 const v9=fs.readFileSync(path.join(root,'v9_features.js'),'utf8');
 for(const id of ['dashboardViewAllOrders','dashboardActiveKpi','dashboardDeliveredKpi','dashboardCancelledKpi','dashboardTodayLiveCard','dashboardTodayDeliveredCard','dashboardTodayCancelledCard'])assert(html.includes(`id="${id}"`),id);
 assert(v9.includes("function isWaiting(o){return statusOf(o)==='waiting'}"));
 assert(v9.includes("function isActive(o){return['accepted','dispatched'].includes(statusOf(o))}"));
 assert(v9.includes("waitingOrders:'بانتظار قبول الفرع'"));
 assert(v9.includes("todayLive:'الطلبات النشطة'"));
 assert(!v9.includes("todayLive:'طلبات اليوم المباشرة'"));
});

check('dashboard device panels are heartbeat-based and read-only',()=>{
 assert(app.includes('const DEVICE_HEALTH_API="https://YOUR_LIVE_SUPABASE_PROJECT_REF.supabase.co/functions/v1/city-center-device-health-api"'));
 assert(app.includes('function branchDeviceConnectionText'));
 assert(app.includes('function openDeviceOverview'));
 assert(app.includes('function openBranchDashboardDetails'));
 const details=between('function openBranchDashboardDetails','function closeBranchDashboardDetails');
 assert(!details.includes('save('));
 assert(!details.includes('orderFetch('));
 assert(!details.includes('updateBranchOperationsAtomic'));
 assert(html.includes('id="deviceOverviewModal"'));
 assert(html.includes('id="branchDashboardModal"'));
});

check('dashboard click targets keep phone copy and account menu in place',()=>{
 const v9=fs.readFileSync(path.join(root,'v9_features.js'),'utf8');
 assert(app.includes('function bindCopyPhoneButtons'));
 assert(v9.includes('data-copy-phone'));
 assert(html.includes('id="sessionAccountMenu"'));
 assert(app.includes('toggleSessionAccountMenu'));
 assert(app.includes("window.CC_SHOW_ORDER_STATUS?.('waiting')"));
});

check('v10.56 preserves the exact approved dashboard composition',()=>{
 const css=fs.readFileSync(path.join(root,'styles.css'),'utf8');
 const v9=fs.readFileSync(path.join(root,'v9_features.js'),'utf8');
 assert(html.includes('id="globalLastUpdate"'));
 assert(css.includes('min-height:320px'));
 assert(css.includes('grid-template-columns:160px 180px repeat(4,minmax(0,1fr))'));
 assert(css.includes('height:422px'));
 assert(v9.includes('dashboard-order-timeline'));
 assert(v9.includes('refreshDashboardHeaderTime'));
});

check('v10.56 uses approved outline icons, full minute wording and compact cards',()=>{
 const css=fs.readFileSync(path.join(root,'styles.css'),'utf8');
 const v9=fs.readFileSync(path.join(root,'v9_features.js'),'utf8');
 assert(css.includes('--cc-icon-logout'));
 assert(css.includes('--cc-icon-x-circle'));
 assert(css.includes('--cc-icon-phone'));
 assert(css.includes('min-height:338px'));
 assert(css.includes('padding:7px 10px'));
 assert(app.includes("dashboardText('دقيقة','min')"));
 assert(v9.includes('cc-x-circle-icon'));
 assert(v9.includes('cc-phone-icon'));
});

check('v10.56 branch details modal is fully Arabic, RTL-safe and presentation-only',()=>{
 const css=fs.readFileSync(path.join(root,'dashboard_v10_56.css'),'utf8');
 const details=between('function openBranchDashboardDetails','function closeBranchDashboardDetails');
 assert(app.includes('function dashboardDurationValue'));
 assert(details.includes("dashboardText('إغلاق','Close')"));
 assert(details.includes("dashboardText('عرض طلبات الفرع','Show Branch Orders')"));
 assert(details.includes('dashboardDurationValue(bi.delayMinutes)'));
 assert(details.includes('dashboard-info-section device'));
 assert(details.includes('dashboard-info-section alerts'));
 assert(!details.includes('save('));
 assert(!details.includes('orderFetch('));
 assert(css.includes('#closeBranchDashboard::before'));
 assert(css.includes('dashboard-duration-value'));
 assert(css.includes('direction:ltr'));
 assert(css.includes('#showBranchDashboardOrders{order:0;background:var(--branch-modal-red)'));
 assert(css.includes('.dashboard-info-actions{display:flex;direction:rtl'));
});

console.log(`PASS ${checks.length} checks`);
for(const name of checks)console.log(` - ${name}`);
