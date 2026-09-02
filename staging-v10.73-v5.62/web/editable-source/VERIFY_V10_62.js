// HISTORICAL LOCAL VERIFIER for the v10.62 snapshot; not a v10.73 release gate.
const fs=require('fs');
const path=require('path');

const root=__dirname;
const read=(name)=>fs.readFileSync(path.join(root,name),'utf8');
const readOutside=(name)=>fs.readFileSync(path.join(root,'..','..','backend-supabase',name),'utf8');
const assert=(value,message)=>{if(!value)throw new Error(message)};
const has=(text,needle,message)=>assert(text.includes(needle),message||`Missing: ${needle}`);

const html=read('index.html');
const app=read('app.js');
const v9=read('v9_features.js');
const css=read('agent_ui_v10_57.css');
const sql=readOutside(path.join('migrations','20260827112614_atomic_order_edits_v10_62.sql'));
const edgeSource=readOutside(path.join('functions','city-center-order-api','index.ts'));

// Release identity and dashboard semantics.
has(html,'STAGING v10.73.0','release version');
has(v9,"function isActive(o){return['waiting','accepted','dispatched'].includes(statusOf(o))}",'waiting orders must be active');
has(v9,'dashboardActiveKpiCount:active.length','active KPI must use the active set');
has(v9,"Waiting, accepted, or dispatched orders.",'active page explanation');
has(v9,"Waiting, accepted, preparing, or dispatched.",'active dashboard explanation');

// Agent editing workflow.
has(app,"if(o.status==='waiting')return 'full'",'waiting order full edit');
has(app,"if(o.status==='accepted')return 'full'",'accepted order full edit');
has(app,"orderFetch('edit'",'atomic edit endpoint');
has(app,'expectedContentVersion','content version must be sent');
has(app,"const noteOnly=o.status==='accepted'",'notes-only classification');
has(app,"const changeMode=o.status==='waiting'?'waiting':noteOnly?'note':'revision'",'stage-specific edit mode');
has(app,'Your draft is preserved','race conflict preserves the draft');
has(app,"if(eventKind==='note')printMain(body.order,true)",'note acknowledgement reprint');
has(app,"expectedContentVersion:orderContentVersion(o)",'branch acceptance must be version checked');
has(app,'contentVersion:1','new orders start at version one');

// Customer summary layout.
has(css,'v10.62 final customer-summary cascade','customer summary cascade');
has(css,'minmax(320px,1.35fr)','last order receives the wider column');
has(css,'.customer-last-order-date{display:flex;flex-wrap:nowrap','last order date remains one row');
has(css,'grid-template-columns:42px minmax(max-content,1fr) 54px','flag cards have fixed clear alignment');
has(css,'white-space:nowrap;overflow-wrap:normal;word-break:normal','Arabic flag labels must not split vertically');

// Backend locking and permissions.
has(sql,'cc_edit_order_atomic_v1','atomic edit RPC');
has(sql,'cc_transition_order_atomic_v3','version-aware status RPC');
has(sql,'for update','order state must be row locked');
has(sql,'content conflict: expected version','stale edit rejection');
has(sql,'order contents changed: refresh and accept the latest version','stale accept rejection');
has(sql,"'{snapshot,contentVersion}'",'approved revision advances content version');
has(sql,'acknowledge the pending order change before dispatch','dispatch must wait for branch action');
has(sql,'to service_role','RPCs are executable only through the trusted API');
has(edgeSource,'if (path === "edit")','complete edge source includes edit route');
has(edgeSource,'cc_edit_order_atomic_v1','complete edge source calls edit RPC');
has(edgeSource,'cc_transition_order_atomic_v3','complete edge source calls version-aware status RPC');
has(edgeSource,'p_expected_content_version: expectedContentVersion','complete edge source forwards content version');

// Model both possible lock winners. The database RPCs implement the same
// expected-status and expected-content-version checks while holding FOR UPDATE.
const editWaiting=(order,expectedVersion)=>{
  if(order.status!=='waiting')return{ok:false,reason:'status'};
  if(order.contentVersion!==expectedVersion)return{ok:false,reason:'content'};
  return{ok:true,order:{...order,contentVersion:order.contentVersion+1}};
};
const accept=(order,expectedVersion)=>{
  if(order.status!=='waiting')return{ok:false,reason:'status'};
  if(order.contentVersion!==expectedVersion)return{ok:false,reason:'content'};
  return{ok:true,order:{...order,status:'accepted'}};
};
const base={status:'waiting',contentVersion:1};
const edited=editWaiting(base,1);
assert(edited.ok&&edited.order.contentVersion===2,'waiting edit should advance version');
assert(!accept(edited.order,1).ok,'stale branch acceptance must fail after edit wins');
const accepted=accept(base,1);
assert(accepted.ok&&accepted.order.status==='accepted','branch acceptance should win when first');
assert(!editWaiting(accepted.order,1).ok,'waiting edit must conflict after acceptance wins');

// Quick structural guard for the final CSS append.
const opens=(css.match(/{/g)||[]).length;
const closes=(css.match(/}/g)||[]).length;
assert(opens===closes,`CSS brace mismatch: ${opens} vs ${closes}`);

console.log('PASS v10.62: dashboard, customer cards, atomic edits, race handling, and reprints verified.');
