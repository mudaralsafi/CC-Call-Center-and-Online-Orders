// Read-only, page-sized history. Never merges historical pages into the active queue.
(() => {
'use strict';
const details=new Map(), metrics=new Map(), views=new WeakMap();
const mounted=new Set();
let closedOrders=new Map();
let session='';
const language=(ar,en)=>document.documentElement.lang==='ar'||document.documentElement.dir==='rtl'?ar:en;
function token(){return typeof liveToken==='string'?liveToken:''}
function reset(){session=token();details.clear();metrics.clear();closedOrders.clear();for(const root of mounted){root.replaceChildren();views.delete(root)}mounted.clear()}
function check(){if(session!==token())reset();return session}
function remember(rows){for(const row of rows||[]){details.delete(String(row.id));details.set(String(row.id),row)}while(details.size>250)details.delete(details.keys().next().value)}
async function request(route,params={}){
 const captured=check();if(!captured)throw new Error(language('سجل الدخول أولاً','Sign in first'));
 const query=new URLSearchParams();for(const [key,value]of Object.entries(params))if(value!==undefined&&value!==null&&value!=='')query.set(key,typeof value==='object'?JSON.stringify(value):String(value));
 const {r,body}=await coreFetch(route+'?'+query);
 if(captured!==token())throw new Error('Session changed');
 if(!r.ok)throw new Error(language('تعذر تحميل السجل. أعد المحاولة.','Could not load history. Retry.'));
 return body;
}
function stats(phone){
 check();phone=String(phone||'');if(!phone)return {count:0,spend:0,canc:0,failed:0,aov:0,last:null,last5:[],favorite:'—'};
 const cached=metrics.get(phone);if(cached&&cached.expires>Date.now())return cached.value;
 const value={loading:true,count:'…',spend:0,canc:'…',failed:'…',aov:0,last:null,last5:[],favorite:'…'};
 const entry={value,expires:Date.now()+15000};metrics.set(phone,entry);
 request('customer-order-stats',{phone}).then(result=>{
  if(metrics.get(phone)!==entry)return;
  if(!Number.isFinite(result.count)||!Array.isArray(result.last5))throw new Error('Invalid statistics response');
  entry.value=result;entry.expires=Date.now()+15000;remember(result.last5);
 }).catch(()=>{if(metrics.get(phone)===entry){entry.value={...value,loading:false,error:true,count:'—',canc:'—',failed:'—'};entry.expires=Date.now()+5000}})
 .finally(()=>{if(metrics.get(phone)===entry)window.dispatchEvent(new CustomEvent('cc-order-stats',{detail:{phone}}))});
 while(metrics.size>50)metrics.delete(metrics.keys().next().value);
 return value;
}
function invalidate(orders){
 check();metrics.clear();
 if(!orders)return;
 const nextClosed=new Map(),changedBranches=new Set();
 for(const order of orders){
  if(order.status!=='cancelled'&&order.status!=='failed')continue;
  const id=String(order.id);
  nextClosed.set(id,order.status);
  if(closedOrders.get(id)!==order.status)changedBranches.add(order.branch);
 }
 closedOrders=nextClosed;
 if(!changedBranches.size)return;
 for(const root of mounted){
  const view=views.get(root);
  if(view?.params.kind==='closed'&&(!view.params.branch||changedBranches.has(view.params.branch)))view.dirty=true;
 }
}
function mount(root,params,renderRows){
 for(const previous of mounted)if(!previous.isConnected){mounted.delete(previous);views.delete(previous)}
 check();const key=JSON.stringify([session,params]);let view=views.get(root);
 if(view?.key===key&&root.contains(view.content)){view.refreshIfDirty();return}
 view={key,params,renderRows,cursor:null,previous:[],next:null,rows:[],generation:0,busy:false};views.set(root,view);mounted.add(root);
 const controls=document.createElement('div'),content=document.createElement('div'),status=document.createElement('div');view.content=content;
 controls.className='history-page-controls';status.setAttribute('role','status');
 const search=document.createElement('input');search.type='search';search.placeholder=language('ابحث في السجل','Search history');search.maxLength=100;
 const date=document.createElement('input');date.type='date';date.setAttribute('aria-label',language('تاريخ الطلب','Order date'));
 const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=label;b.onclick=fn;controls.append(b);return b};
 controls.append(search,date);
 const refresh=()=>{if(view.busy)return;view.params={...params,query:search.value.trim(),date:date.value};view.cursor=null;view.previous=[];load()};
 button(language('بحث / تحديث','Search / refresh'),refresh);
 const back=button(language('السابق','Previous'),()=>{if(!view.busy&&view.previous.length){view.cursor=view.previous.pop();load()}});
 const next=button(language('التالي','Next'),()=>{if(!view.busy&&view.next){view.previous.push(view.cursor);view.cursor=view.next;load()}});
 const retry=button(language('إعادة المحاولة','Retry'),()=>{if(!view.busy)load()});retry.hidden=true;
 search.onkeydown=e=>{if(e.key==='Enter')refresh()};root.replaceChildren(controls,status,content);
 view.refreshIfDirty=()=>{
  // Later pages keep their existing cursors until the agent returns to page one.
  if(view.dirty&&!view.busy&&!view.cursor&&!root.closest('.hidden,[hidden]'))void load();
 };
 async function load(){
  const generation=++view.generation,captured=check();view.busy=true;view.failed=false;back.disabled=next.disabled=true;retry.hidden=true;status.textContent=language('جارٍ تحميل السجل…','Loading history…');
  if(!view.cursor)view.dirty=false;
  try{
   const result=await request('order-history',{...view.params,cursor:view.cursor});
   if(views.get(root)!==view||view.generation!==generation||captured!==token())return;
   if(!Array.isArray(result.rows))throw new Error('Invalid history response');
   view.rows=result.rows;view.next=result.nextCursor;remember(result.rows);view.renderRows(content,result.rows);
   status.textContent=language('عدد الطلبات في هذه الصفحة: ','Orders on this page: ')+result.rows.length;
  }catch(e){if(views.get(root)===view&&view.generation===generation&&captured===token()){view.failed=true;status.textContent=language('تعذر تحديث السجل؛ قد تكون الصفحة المعروضة قديمة. أعد المحاولة.','History could not refresh; the displayed page may be stale. Retry.');retry.hidden=false}}
  finally{if(views.get(root)===view&&view.generation===generation){view.busy=false;back.disabled=view.failed||!view.previous.length;next.disabled=view.failed||!view.next;view.refreshIfDirty()}}
 }
 load();
}
window.CCOrderReads={stats,mount,reset,remember,get:id=>{check();return details.get(String(id))},invalidate};
window.addEventListener('cc-order-stats',event=>{
 const phone=event.detail.phone,value=metrics.get(phone)?.value;if(!value)return;
 if(state.customer?.phone===phone){updateMetrics(phone);updateMenuSummary();document.querySelectorAll('[data-customer-orders-count]').forEach(el=>el.textContent=value.count)}
 if(state.complaintCustomerPhone===phone)document.querySelectorAll('[data-complaint-stats]').forEach(el=>el.textContent=value.count);
});
})();
