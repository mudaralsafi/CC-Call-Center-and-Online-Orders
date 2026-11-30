(() => {
'use strict';

// v9 is deliberately isolated from the stable v7 core app.js.
// It wraps presentation functions only; authentication, session handling and API calls are untouched.

const T={
 en:{todayLive:'Active Orders',todayDelivered:'Delivered Today',todayCancelled:'Cancelled / Failed Today',activeToday:'Accepted, preparing, or dispatched.',deliveredToday:'Orders delivered today.',cancelledToday:'Orders cancelled or marked failed delivery today.',viewLive:'View Active Orders',viewDelivered:'View Delivered Orders',viewCancelled:'View Cancelled / Failed Orders',liveOrders:'Active Orders',waitingOrders:'Awaiting Branch Acceptance',deliveredOrders:'Delivered Orders',cancelledOrders:'Cancelled / Failed Orders',orderDetails:'Order Details',customer:'Customer',delivery:'Delivery',items:'Items',payment:'Payment',routing:'Routing & Status',timeline:'Status Timeline',phone:'Phone',branch:'Branch',created:'Created',deliveryTime:'Delivery',address:'Address',subtotal:'Subtotal',deliveryFee:'Delivery Fee',discount:'Discount',total:'Total',changeFor:'Change for',primaryBranch:'Primary Branch',autoBranch:'Auto Branch',assignedBranch:'Assigned Branch',eta:'ETA',revision:'Revision',cancellation:'Cancellation / Failed Delivery',generalNotes:'Order Notes',customerNotes:'Customer Notes',branchOverride:'Manual Branch Change',overrideReason:'Reason',overrideBy:'Changed By',noOrders:'No orders.',close:'Close',editRevise:'Edit / Revise',cancelOrder:'Cancel Order',audit:'Order History',scheduled:'Scheduled',deliveryNow:'Delivery Now',vip:'VIP',blacklist:'Blacklist'},
 ar:{todayLive:'الطلبات النشطة',todayDelivered:'طلبات اليوم الموصلة',todayCancelled:'طلبات اليوم الملغاة والمتعذر توصيلها',activeToday:'الطلبات المقبولة أو قيد التحضير أو الخارجة للتوصيل.',deliveredToday:'الطلبات التي تم توصيلها اليوم.',cancelledToday:'الطلبات التي ألغيت أو تعذر توصيلها اليوم.',viewLive:'عرض الطلبات النشطة',viewDelivered:'عرض الطلبات الموصلة',viewCancelled:'عرض الطلبات الملغاة والمتعذر توصيلها',liveOrders:'الطلبات النشطة',waitingOrders:'بانتظار قبول الفرع',deliveredOrders:'الطلبات الموصلة',cancelledOrders:'الطلبات الملغاة والمتعذر توصيلها',orderDetails:'تفاصيل الطلب',customer:'الزبون',delivery:'التوصيل',items:'المواد',payment:'الدفع',routing:'التوجيه والحالة',timeline:'سجل حالة الطلب',phone:'الهاتف',branch:'الفرع',created:'وقت الإنشاء',deliveryTime:'التوصيل',address:'العنوان',subtotal:'المجموع الفرعي',deliveryFee:'أجور التوصيل',discount:'الخصم',total:'الإجمالي',changeFor:'الباقي من',primaryBranch:'الفرع الأساسي',autoBranch:'الفرع التلقائي',assignedBranch:'الفرع المخصص',eta:'الوقت المتوقع',revision:'التعديل',cancellation:'الإلغاء / تعذر التوصيل',generalNotes:'ملاحظات الطلب',customerNotes:'ملاحظات الزبون',branchOverride:'تغيير الفرع يدوياً',overrideReason:'السبب',overrideBy:'تم التغيير بواسطة',noOrders:'لا توجد طلبات.',close:'إغلاق',editRevise:'تعديل / تحديث',cancelOrder:'إلغاء الطلب',audit:'سجل الطلبات',scheduled:'مجدول',deliveryNow:'توصيل الآن',vip:'VIP',blacklist:'قائمة سوداء'}
};
function lang(){try{return document.documentElement.dir==='rtl'||document.documentElement.lang==='ar'||localStorage.getItem('cc_ui_language')==='ar'?'ar':'en'}catch(_){return'en'}}
function locale(){return lang()==='ar'?'ar-IQ-u-nu-latn':'en-US'}
function tr(k){return T[lang()][k]||T.en[k]||k}
function direct(en,ar){return lang()==='ar'?ar:en}
function localize(value){const text=String(value??'');return lang()==='ar'&&window.CCI18N?.t?window.CCI18N.t(text):text}
function esc(v){try{return typeof escapeHtml==='function'?escapeHtml(String(v??'')):String(v??'').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]))}catch(_){return String(v??'')}}
function cash(v){try{return typeof money==='function'?money(Number(v||0)):Number(v||0).toLocaleString('en-US')+(lang()==='ar'?' د.ع':' IQD')}catch(_){return String(v||0)}}
function modifierQty(m){const q=Number(m?.quantity??m?.qty??1);return Number.isInteger(q)&&q>0?q:1}
function statusOf(o){const s=String(o?.status||'').toLowerCase();if(s==='preparing'||s==='ready')return'accepted';if(s==='failed_delivery')return'failed';return s}
function isLive(o){return['waiting','accepted','dispatched'].includes(statusOf(o))}
function isWaiting(o){return statusOf(o)==='waiting'}
function isActive(o){return['waiting','accepted','dispatched'].includes(statusOf(o))}
function isDelivered(o){return statusOf(o)==='delivered'}
function isCancelled(o){return['cancelled','failed'].includes(statusOf(o))}
function localToday(ts){const d=new Date(ts),n=new Date();return !Number.isNaN(d.getTime())&&d.getFullYear()===n.getFullYear()&&d.getMonth()===n.getMonth()&&d.getDate()===n.getDate()}
function sorted(list){return list.slice().sort((a,b)=>Number(needsBranchResponseReview(b))-Number(needsBranchResponseReview(a))||new Date(b.createdAt)-new Date(a.createdAt))}
function allOrders(){try{return typeof orders==='function'&&Array.isArray(orders())?orders():[]}catch(_){return[]}}
function dashboardBranch(){try{return String(state?.dashboardBranchFilter||'')}catch(_){return''}}
function dashboardOrders(){const branch=dashboardBranch();return allOrders().filter(o=>!branch||String(o.branch||'')===branch)}
function byId(id){return typeof findKnownOrder==='function'?findKnownOrder(id):allOrders().find(o=>String(o.id)===String(id))}
function fmt(ts){if(!ts)return'—';try{return new Date(ts).toLocaleString(locale())}catch(_){return String(ts)}}
function addressText(a){if(!a)return'—';return [direct('Baghdad','بغداد'),a.area,a.street,a.details].filter(Boolean).map(esc).join('، ')}
function displayStatus(o){try{return typeof displayOrderStatus==='function'?displayOrderStatus(o):statusOf(o)}catch(_){return statusOf(o)}}

function completedAt(o){if(isDelivered(o))return typeof orderDeliveredTime==='function'?orderDeliveredTime(o):o.deliveredAt;if(statusOf(o)==='failed')return o.failedAt||(o.statusHistory||[]).slice().reverse().find(x=>String(x.status||'').toLowerCase().startsWith('failed delivery'))?.at||null;if(isCancelled(o))return typeof orderCancelledTime==='function'?orderCancelledTime(o):o.cancelledAt;return null}
function compactOrder(o){
 const timing=typeof orderTimingInfo==='function'?orderTimingInfo(o):{kind:'remaining',text:''};
 if(lang()==='ar')timing.text=String(timing.text||'').replace(/^تم خلال\s*/,'تم التوصيل خلال ').replace(/^ألغي بعد\s*/,'تم الإلغاء بعد ');
 const time=typeof orderPlacedTime==='function'?orderPlacedTime(o.createdAt):new Date(o.createdAt).toLocaleTimeString(locale(),{hour:'2-digit',minute:'2-digit'});
 const ended=completedAt(o),endedTime=ended?new Date(ended).toLocaleTimeString(locale(),{hour:'2-digit',minute:'2-digit'}):'';
 const phone=esc(o.phone||'—'),cancelled=isCancelled(o);
 const failed=statusOf(o)==='failed';
 const terminalLabel=isDelivered(o)?(lang()==='ar'?'تم التوصيل':'Delivered'):failed?(lang()==='ar'?'تعذر التوصيل':'Failed Delivery'):cancelled?(lang()==='ar'?'تم الإلغاء':'Cancelled'):(lang()==='ar'?'الوقت المتبقي':'Time remaining');
 const orderLabel=lang()==='ar'?'وقت الطلب':'Order time',durationLabel=lang()==='ar'?'مدة التنفيذ':'Duration';
 const terminalIcon=cancelled?'cc-x-circle-icon':'cc-check-circle-icon';
 const cancelEvent=cancelled?(o.statusHistory||[]).slice().reverse().find(x=>String(x.status||'').toLowerCase().startsWith(failed?'failed delivery':'cancelled')):null;
 const cancelReason=cancelled?String(failed?(o.failedReason||o.deliveryIssue||''):(o.cancelReason||o.cancelDetails||'')).trim():'';
 const reasonTitle=failed?(lang()==='ar'?'سبب تعذر التوصيل':'Failed-delivery reason'):(lang()==='ar'?'سبب الإلغاء':'Cancellation reason');
 const cancelMeta=cancelled&&(cancelReason||cancelEvent?.by)?`<div class="dashboard-cancel-meta">${cancelReason?`<span><b>${reasonTitle}:</b> ${esc(cancelReason)}</span>`:''}${cancelEvent?.by?`<span><b>${lang()==='ar'?'تم بواسطة':'By'}:</b> ${esc(cancelEvent.by)}</span>`:''}</div>`:'';
 const pending=typeof pendingBranchEvent==='function'?pendingBranchEvent(o):null;
 const pendingMeta=pending?`<div class="pending-branch-event ${esc(pending.kind)}"><strong>${esc(pending.label)}</strong>${pending.summary?`<span>${esc(pending.summary)}</span>`:''}${pending.at?`<time>${esc(fmt(pending.at))}</time>`:''}</div>`:'';
 return `<article class="dashboard-order-mini operational-mini clickable-order" data-v9-order="${esc(o.id)}" tabindex="0"><div class="dashboard-order-mini-main"><div class="dashboard-order-identity"><div class="mini-customer">${esc((o.firstName||'')+' '+(o.lastName||''))}</div><b class="mini-order-number">#${esc(o.orderNo)}</b><button class="order-phone-copy" data-copy-phone="${phone}" type="button"><span>${phone}</span><i class="cc-inline-icon cc-phone-icon" aria-hidden="true"></i></button></div><div class="dashboard-order-timeline"><span class="status ${esc(statusOf(o))}">${esc(displayStatus(o))}</span><span class="dashboard-time-line"><i class="cc-inline-icon cc-clock-icon" aria-hidden="true"></i><small>${orderLabel}: <b>${esc(time)}</b></small></span>${endedTime?`<span class="dashboard-time-line"><i class="cc-inline-icon ${terminalIcon}" aria-hidden="true"></i><small>${terminalLabel}: <b>${esc(endedTime)}</b></small></span>`:''}${timing.text?`<span class="dashboard-time-line"><i class="cc-inline-icon cc-clock-icon" aria-hidden="true"></i><small>${durationLabel}: <b class="order-countdown ${esc(timing.kind)}" data-order-clock="${esc(o.id)}">${esc(timing.text)}</b></small></span>`:''}</div></div>${branchResponseAlertHtml(o)}${pendingMeta}${modificationRejectionHtml(o)}${cancelMeta}<div class="dashboard-order-total"><span class="cc-inline-icon cc-receipt-icon" aria-hidden="true"></span><b>${cash(o.finalTotal)}</b></div></article>`;
}

function agentStatusRow(o,withActions){
 const status=statusOf(o),timing=typeof orderTimingInfo==='function'?orderTimingInfo(o):{kind:'',text:''};
 if(lang()==='ar'&&timing.text)timing.text=String(timing.text).replace(/^تم خلال\s*/,'تم التوصيل خلال ').replace(/^ألغي بعد\s*/,'تم الإلغاء بعد ');
 const placedDate=(()=>{try{return new Date(o.createdAt).toLocaleDateString(locale(),{day:'2-digit',month:'short',year:'numeric'})}catch(_){return'—'}})();
 const placedTime=(()=>{try{return new Date(o.createdAt).toLocaleTimeString(locale(),{hour:'2-digit',minute:'2-digit'})}catch(_){return'—'}})();
 const phone=esc(o.phone||'—'),id=esc(o.id),revisionMode=typeof orderRevisionMode==='function'?orderRevisionMode(o):'locked';
 const editLabel=revisionMode==='full'?(lang()==='ar'?'تعديل الطلب':'Edit Order'):(lang()==='ar'?'إرسال ملاحظة':'Send Note');
 let actions='';
 if(withActions){
  if(revisionMode!=='locked')actions+=`<button class="secondary" data-act="edit" type="button">${editLabel}</button>`;
  if(typeof canCancelOrder==='function'&&canCancelOrder(o))actions+=`<button class="secondary" data-act="cancel" type="button">${lang()==='ar'?'إلغاء':'Cancel'}</button>`;
  actions+=`<button class="secondary" data-act="audit" type="button">${lang()==='ar'?'السجل':'History'}</button>`;
 }
 const pending=typeof pendingBranchEvent==='function'?pendingBranchEvent(o):null;
 const note=pending?`${esc(pending.label)}${pending.summary?`: ${esc(pending.summary)}`:''}${pending.at?` · ${esc(fmt(pending.at))}`:''}`:'';
 return `<article class="agent-order-row order-card" data-order="${id}" data-v9-order="${id}" tabindex="0"><div class="agent-order-main"><b>${esc((o.firstName||'')+' '+(o.lastName||''))}</b><small>#${esc(o.orderNo||o.id)}</small></div><div class="agent-order-cell"><button class="order-phone-copy" data-copy-phone="${phone}" type="button">${phone}</button><small>${esc(o.branch||'—')}</small></div><div class="agent-order-cell"><b>${esc(placedTime)}</b><small>${esc(placedDate)}</small></div><div class="agent-order-cell"><b>${cash(o.finalTotal)}</b><small>${esc(timing.text||'')}</small></div><span class="agent-order-status ${esc(status)}">${esc(displayStatus(o))}</span><div class="agent-order-actions">${actions}</div>${branchResponseAlertHtml(o)}${note?`<div class="agent-order-note">${note}</div>`:''}${modificationRejectionHtml(o)}</article>`;
}

function refreshDashboardHeaderTime(){const el=document.getElementById('globalLastUpdate');if(!el)return;const now=new Date().toLocaleTimeString(locale(),{hour:'2-digit',minute:'2-digit'});el.textContent=lang()==='ar'?`آخر تحديث: ${now}`:`Last update: ${now}`}
function renderHomeLists(){
 try{
  const visible=sorted(dashboardOrders()),today=visible.filter(o=>localToday(o.createdAt)),active=visible.filter(isActive),delivered=today.filter(isDelivered),cancelled=today.filter(isCancelled),waiting=visible.filter(isWaiting);
  const groups=[['todayLiveOrders','todayLiveCount',active],['todayDeliveredOrders','todayDeliveredCount',delivered],['todayCancelledOrders','todayCancelledCount',cancelled]];
  for(const [listId,countId,list] of groups){const box=document.getElementById(listId),count=document.getElementById(countId);if(count)count.textContent=String(list.length);if(box){box.innerHTML=list.length?list.map(compactOrder).join(''):`<div class="dashboard-empty-state"><b>${lang()==='ar'?'لا توجد طلبات.':'There are no orders.'}</b></div>`;bindDetailClicks(box);if(typeof bindCopyPhoneButtons==='function')bindCopyPhoneButtons(box)}}
  const counts={dashboardPendingCount:waiting.length,dashboardActiveKpiCount:active.length,dashboardDeliveredKpiCount:delivered.length,dashboardCancelledKpiCount:cancelled.length};Object.entries(counts).forEach(([id,value])=>{const el=document.getElementById(id);if(el)el.textContent=String(value)});
  makePendingClickable();refreshDashboardHeaderTime();if(typeof updateOrderTimers==='function')updateOrderTimers();
 }catch(e){console.error('v9 dashboard lists failed',e)}
}
function makePendingClickable(){
 try{
  const root=document.getElementById('dashboardPendingOrders');if(!root)return;
  const list=typeof activePendingOrders==='function'?activePendingOrders().slice(0,30):[];
  root.querySelectorAll('.pending-mini').forEach((el,i)=>{const o=list[i];if(!o)return;el.dataset.v9Order=o.id;el.classList.add('clickable-order');el.onclick=(ev)=>{if(ev.target.closest('button,a,input,select,textarea'))return;openDetails(o.id)}});
 }catch(e){console.error('v9 pending click binding failed',e)}
}

function renderStatusList(targetId,predicate,withActions){
 const root=document.getElementById(targetId);if(!root)return;
 if(!withActions&&window.CCOrderReads&&typeof liveToken==='string'&&liveToken){window.CCOrderReads.mount(root,{kind:targetId==='deliveredOrders'?'delivered':'closed',branch:dashboardBranch()},(content,list)=>{content.innerHTML=list.length?list.map(o=>agentStatusRow(o,false)).join(''):`<div class="dashboard-empty-state"><b>${tr('noOrders')}</b></div>`;bindDetailClicks(content);if(typeof bindCopyPhoneButtons==='function')bindCopyPhoneButtons(content)});return}
 const list=sorted(dashboardOrders().filter(predicate));
 try{root.innerHTML=list.length?`<section class="agent-order-table"><div class="agent-order-table-head"><span>${lang()==='ar'?'الزبون / الطلب':'Customer / Order'}</span><span>${lang()==='ar'?'الهاتف / الفرع':'Phone / Branch'}</span><span>${lang()==='ar'?'وقت الطلب':'Order Time'}</span><span>${lang()==='ar'?'الإجمالي / المدة':'Total / Timing'}</span><span>${lang()==='ar'?'الحالة':'Status'}</span><span>${lang()==='ar'?'الإجراءات':'Actions'}</span></div>${list.map(o=>agentStatusRow(o,!!withActions)).join('')}</section>`:`<div class="dashboard-empty-state status-page-empty"><b>${lang()==='ar'?'لا توجد طلبات.':'There are no orders.'}</b></div>`;if(withActions&&typeof bindOrderActions==='function')bindOrderActions(root);bindDetailClicks(root);if(typeof bindCopyPhoneButtons==='function')bindCopyPhoneButtons(root)}catch(e){root.innerHTML=`<div class="dashboard-empty-state status-page-empty"><b>${lang()==='ar'?'لا توجد طلبات.':'There are no orders.'}</b></div>`;console.error(e)}
}
function bindDetailClicks(root){
 root.querySelectorAll('[data-v9-order],.order-card[data-order]').forEach(card=>{
  if(card.dataset.v9DetailBound==='1')return;card.dataset.v9DetailBound='1';card.classList.add('clickable-order');
  card.addEventListener('click',ev=>{if(ev.target.closest('[data-act],button,a,input,select,textarea,label'))return;const id=card.dataset.v9Order||card.dataset.order;openDetails(id)});
  card.addEventListener('keydown',ev=>{if(ev.key!=='Enter'&&ev.key!==' ')return;if(ev.target.closest('button,a,input,select,textarea,label'))return;ev.preventDefault();openDetails(card.dataset.v9Order||card.dataset.order)});
 });
}

function hideCustomPages(){document.getElementById('deliveredOrdersPage')?.classList.add('hidden');document.getElementById('cancelledOrdersPage')?.classList.add('hidden')}
function setNavActive(kind){const normalized=kind==='live'?'active':kind;document.querySelectorAll('#orderStatusTabs [data-order-status]').forEach(b=>b.classList.toggle('active',b.dataset.orderStatus===normalized))}
let currentStatusKind='active';
function showStatusPage(kind){
 try{
  currentStatusKind=kind==='live'?'active':kind;
  if(typeof coreShowPage==='function')coreShowPage('orders');
  document.getElementById('ordersPage')?.classList.add('hidden');
  hideCustomPages();
  if(kind==='waiting'||kind==='active'||kind==='live'){const activeKind=kind==='live'?'active':kind,page=document.getElementById('ordersPage');page?.classList.remove('hidden');renderStatusList('liveOrders',activeKind==='waiting'?isWaiting:isActive,true);const h=page?.querySelector('h1'),p=page?.querySelector('p');if(h)h.textContent=activeKind==='waiting'?tr('waitingOrders'):tr('liveOrders');if(p)p.textContent=activeKind==='waiting'?(lang()==='ar'?'الطلبات التي تحتاج إلى قبول الفرع.':'Orders that still need branch acceptance.'):(lang()==='ar'?'الطلبات المنتظرة أو المقبولة أو الخارجة للتوصيل.':'Waiting, accepted, or dispatched orders.')}
  if(kind==='delivered'){document.getElementById('deliveredOrdersPage')?.classList.remove('hidden');renderStatusList('deliveredOrders',isDelivered,false)}
  if(kind==='cancelled'){document.getElementById('cancelledOrdersPage')?.classList.remove('hidden');renderStatusList('cancelledOrders',isCancelled,false)}
  setNavActive(kind==='waiting'||kind==='active'?'live':kind);
 }catch(e){console.error('v9 status page failed',e)}
}

function infoRow(label,value){return `<div class="order-detail-row"><span>${esc(label)}</span><b>${value||'—'}</b></div>`}
function itemHtml(i){const mods=Array.isArray(i.modifiers)?i.modifiers:[];return `<div class="order-detail-item"><div class="order-detail-item-top"><b>${esc(i.qty||1)} × ${esc(i.name||direct('Item','مادة'))}</b><b>${cash((Number(i.unitPrice||i.basePrice||0))*Number(i.qty||1))}</b></div>${mods.length?`<div class="order-detail-mods">${mods.map(m=>`<span>${esc(modifierDisplayLabel(m))}${Number(m.price||0)>0?' +'+cash(Number(m.price)*modifierQty(m)):''}</span>`).join('')}</div>`:''}${i.note?`<div class="order-detail-note"><b>${direct('Note:','ملاحظة:')}</b> ${esc(i.note)}</div>`:''}</div>`}
function refreshDetailsRejection(){
 const modal=document.getElementById('orderDetailsModal');
 if(!modal?.dataset.orderId||modal.classList.contains('hidden'))return;
 const target=document.getElementById('orderDetailsRejection');
 const html=modificationRejectionHtml(byId(modal.dataset.orderId));
 if(target&&target.dataset.notice!==html){target.dataset.notice=html;target.innerHTML=html;}
}
function openDetails(id){
 const o=byId(id);if(!o)return;
 const modal=document.getElementById('orderDetailsModal'),body=document.getElementById('orderDetailsBody'),actions=document.getElementById('orderDetailsActions');if(!modal||!body)return;
 document.getElementById('orderDetailsTitle').textContent=`#${o.orderNo} · ${o.firstName||''} ${o.lastName||''}`.trim();
 document.getElementById('orderDetailsSubtitle').innerHTML=`<span class="status ${esc(statusOf(o))}">${esc(displayStatus(o))}</span> · ${esc(o.branch||'')}`;
 const flags=o.customerFlags||{};
 const flagList=[flags.vip?tr('vip'):'',flags.blacklist?tr('blacklist'):''].filter(Boolean).join(' · ');
 const cancelText=statusOf(o)==='failed'?esc(o.failedReason||o.deliveryIssue||'—'):(o.cancelReason?[esc(o.cancelReason),esc(o.cancelDetails||'')].filter(Boolean).join(' — '):'—');
 const pending=typeof pendingBranchEvent==='function'?pendingBranchEvent(o):null;
 const timeline=Array.isArray(o.statusHistory)&&o.statusHistory.length?o.statusHistory.slice().reverse().map(h=>`<div class="order-timeline-row"><span>${fmt(h.at)}</span><div><b>${esc(localize(h.status||''))}</b><div class="helper">${esc(h.by||'')}</div></div></div>`).join(''):'—';
 body.innerHTML=`
 <div id="orderDetailsRejection" aria-live="polite"></div>
 <div class="order-details-grid">
  <section class="order-detail-section"><h3>${tr('customer')}</h3>${infoRow(tr('phone'),`<button class="order-phone-copy" data-copy-phone="${esc(o.phone||'')}" type="button">${esc(o.phone||'—')}</button>`)}${infoRow(direct('Name','الاسم'),esc((o.firstName||'')+' '+(o.lastName||'')))}${flagList?infoRow(direct('Flags','العلامات'),esc(flagList)):''}${o.customerNotes?infoRow(tr('customerNotes'),esc(o.customerNotes)):''}</section>
  <section class="order-detail-section"><h3>${tr('delivery')}</h3>${infoRow(tr('assignedBranch'),esc(o.branch||'—'))}${infoRow(tr('created'),fmt(o.createdAt))}${infoRow(tr('deliveryTime'),o.deliveryWhen==='later'?`${tr('scheduled')}: ${fmt(o.scheduledAt)}`:tr('deliveryNow'))}${infoRow(tr('eta'),esc((o.eta||'—')+' '+direct('min','دقيقة')))}${infoRow(tr('address'),addressText(o.address))}</section>
  <section class="order-detail-section order-detail-items-section"><h3>${tr('items')}</h3>${(o.items||[]).map(itemHtml).join('')||'—'}${o.generalNotes?`<div class="order-detail-general-note"><b>${tr('generalNotes')}:</b> ${esc(o.generalNotes)}</div>`:''}</section>
  <section class="order-detail-section"><h3>${tr('payment')}</h3>${infoRow(tr('subtotal'),cash(o.subtotal))}${infoRow(tr('deliveryFee'),cash(o.deliveryFee))}${infoRow(tr('total'),`<strong>${cash(o.finalTotal)}</strong>`)}${infoRow(direct('Method','الطريقة'),esc(o.payment||'—'))}${o.cashChange?infoRow(tr('changeFor'),cash(o.cashChange)):''}</section>
  <section class="order-detail-section"><h3>${tr('routing')}</h3>${infoRow(tr('primaryBranch'),esc(o.primaryBranch||'—'))}${infoRow(tr('autoBranch'),esc(o.autoBranch||'—'))}${infoRow(tr('assignedBranch'),esc(o.branch||'—'))}${pending?infoRow(direct('Modification status','حالة التعديل'),`<span class="pending-branch-event ${esc(pending.kind)}"><strong>${esc(localize(pending.label))}</strong>${pending.summary?`<span>${esc(localize(pending.summary))}</span>`:''}${pending.at?`<time>${esc(fmt(pending.at))}</time>`:''}</span>`):''}${o.rerouteReason?infoRow(direct('Reroute','إعادة التوجيه'),esc(o.rerouteReason)):''}${o.branchOverride?infoRow(tr('branchOverride'),esc(`${o.branchOverride.fromBranch||o.autoBranch||'—'} → ${o.branchOverride.toBranch||o.branch||'—'}`))+infoRow(tr('overrideReason'),esc(o.branchOverride.details||o.branchOverride.reason||o.overrideReason||'—'))+infoRow(tr('overrideBy'),esc(o.branchOverride.by||'—')):(o.overrideReason?infoRow(tr('overrideReason'),esc(o.overrideReason)):'')}${isCancelled(o)?infoRow(tr('cancellation'),cancelText):''}</section>
  <section class="order-detail-section"><h3>${tr('timeline')}</h3><div class="order-timeline">${timeline}</div></section>
 </div>`;
 if(typeof bindCopyPhoneButtons==='function')bindCopyPhoneButtons(body);
 if(actions){let buttons=`<button class="secondary" data-v9-detail-action="close">${tr('close')}</button>`;if(isLive(o)){buttons+=`<button class="secondary" data-v9-detail-action="edit">${tr('editRevise')}</button>`;if(typeof canCancelOrder==='function'&&canCancelOrder(o))buttons+=`<button class="secondary danger-lite" data-v9-detail-action="cancel">${tr('cancelOrder')}</button>`}buttons+=`<button class="secondary" data-v9-detail-action="audit">${tr('audit')}</button>`;actions.innerHTML=buttons;actions.querySelectorAll('[data-v9-detail-action]').forEach(b=>b.onclick=()=>{const a=b.dataset.v9DetailAction;if(a==='close')return closeDetails();closeDetails();if(typeof openOrderAction==='function')openOrderAction(o.id,a)})}
 modal.dataset.orderId=String(id);
 modal.classList.remove('hidden');document.body.classList.add('order-details-open');
 refreshDetailsRejection();
}
function closeDetails(){document.getElementById('orderDetailsModal')?.classList.add('hidden');document.body.classList.remove('order-details-open')}
window.CC_OPEN_ORDER_DETAILS=openDetails;
window.CC_SHOW_ORDER_STATUS=showStatusPage;

function translateStatic(){
 const ar=lang()==='ar';
 const set=(sel,text)=>{const el=document.querySelector(sel);if(el)el.textContent=text};
 set('#dashboardPage .dashboard-page-intro h1',ar?'لوحة مركز الاتصال':'Call Center Dashboard');set('#dashboardPage .dashboard-page-intro p',ar?'ابدأ طلباً جديداً أو سجّل شكوى أو تابع تشغيل الطلبات.':'Start a new order, log a complaint, or monitor order operations.');
 set('#callBranchStatusPanel h2',ar?'حالة الفروع':'Branch Status');set('#callBranchStatusPanel .section-head p',ar?'الحالة التشغيلية واتصال جهاز Android لكل فرع.':'Live operating status and Android device connection for every branch.');set('#branchDevicesOverview',ar?'عرض اتصال الأجهزة':'Device overview');
 set('#dashboardNewOrder b',ar?'طلب جديد':'New Order');set('#dashboardNewOrder small',ar?'بدء طلب زبون':'Start customer order');set('#dashboardComplaint b',ar?'تسجيل شكوى':'Log Complaint');set('#dashboardComplaint small',ar?'شكوى زبون أو طلب':'Customer or order complaint');
 set('#dashboardViewAllOrders > span',ar?'بانتظار قبول الفرع':'Awaiting Branch Acceptance');set('#dashboardViewAllOrders > small',ar?'يحتاج إلى إجراء من الفرع':'Needs branch action');set('#dashboardActiveKpi > span',ar?'الطلبات النشطة':'Active Orders');set('#dashboardActiveKpi > small',ar?'مقبولة أو خارجة للتوصيل':'Accepted or dispatched');set('#dashboardDeliveredKpi > span',ar?'تم توصيلها اليوم':'Delivered Today');set('#dashboardDeliveredKpi > small',ar?'اكتملت اليوم':'Completed today');set('#dashboardCancelledKpi > span',ar?'ألغيت اليوم':'Cancelled Today');set('#dashboardCancelledKpi > small',ar?'ألغيت اليوم':'Cancelled today');set('#clearDashboardBranchFilter',ar?'إلغاء التصفية':'Clear filter');
 set('#dashboardActiveKpi > small',ar?'منتظرة أو مقبولة أو خارجة للتوصيل':'Waiting, accepted, or dispatched');
 set('#dashboardTodayLiveCard h2',tr('todayLive'));set('#dashboardTodayLiveCard p',ar?'الطلبات المنتظرة أو المقبولة أو قيد التحضير أو الخارجة للتوصيل.':'Waiting, accepted, preparing, or dispatched.');set('#viewLiveOrdersPage',tr('viewLive'));
 set('#dashboardTodayDeliveredCard h2',tr('todayDelivered'));set('#dashboardTodayDeliveredCard p',tr('deliveredToday'));set('#viewDeliveredOrdersPage',tr('viewDelivered'));
 set('#dashboardTodayCancelledCard h2',tr('todayCancelled'));set('#dashboardTodayCancelledCard p',tr('cancelledToday'));set('#viewCancelledOrdersPage',tr('viewCancelled'));
 set('#ordersPage h1',currentStatusKind==='waiting'?tr('waitingOrders'):tr('liveOrders'));set('#deliveredOrdersPage h1',tr('deliveredOrders'));set('#cancelledOrdersPage h1',tr('cancelledOrders'));
 set('#deliveredOrdersNav',tr('deliveredOrders'));set('#cancelledOrdersNav',tr('cancelledOrders'));
 const brand=document.getElementById('brandHomeButton')||document.querySelector('.topbar .brand');if(brand){brand.title=ar?'الرئيسية':'Home';brand.setAttribute('aria-label',ar?'الرئيسية':'Dashboard')}const live=document.getElementById('liveChip');if(live)live.setAttribute('aria-label',ar?'عرض اتصال أجهزة الفروع':'Device connection overview');
}
function goHome(){try{const role=typeof currentRole==='function'?currentRole():'';if(role==='Call Center Agent'){if(typeof showSurface==='function')showSurface('call');if(typeof showPage==='function')showPage('dashboard');return}if(role==='Branch Manager'){if(typeof showSurface==='function')showSurface('branch');if(typeof renderBranch==='function')renderBranch();return}if(role==='Admin'||role==='Supervisor'){if(typeof showSurface==='function')showSurface('admin');if(typeof configureAdminTabs==='function')configureAdminTabs()}}catch(e){console.error(e)}}
function installHome(){const shell=document.getElementById('brandHomeButton');if(shell){shell.title=lang()==='ar'?'الرئيسية':'Home';return}const brand=document.querySelector('.topbar .brand');if(!brand||brand.dataset.v9Home==='1')return;brand.dataset.v9Home='1';brand.classList.add('brand-home-link');brand.setAttribute('role','button');brand.setAttribute('tabindex','0');brand.onclick=goHome;brand.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();goHome()}}}

let coreShowPage=null,coreRenderDashboard=null,coreRenderLiveOrders=null;
function installWrappers(){
 try{
  coreShowPage=typeof showPage==='function'?showPage:null;
  coreRenderDashboard=typeof renderDashboard==='function'?renderDashboard:null;
  coreRenderLiveOrders=typeof renderLiveOrders==='function'?renderLiveOrders:null;
  if(coreShowPage){showPage=function(p){hideCustomPages();const r=coreShowPage(p);if(p==='dashboard')setTimeout(renderHomeLists,0);return r}}
  if(coreRenderDashboard){renderDashboard=function(){const r=coreRenderDashboard();renderHomeLists();return r}}
  if(coreRenderLiveOrders){renderLiveOrders=function(){renderStatusList('liveOrders',currentStatusKind==='waiting'?isWaiting:isActive,true);if(!document.getElementById('deliveredOrdersPage')?.classList.contains('hidden'))renderStatusList('deliveredOrders',isDelivered,false);if(!document.getElementById('cancelledOrdersPage')?.classList.contains('hidden'))renderStatusList('cancelledOrders',isCancelled,false);refreshDetailsRejection();}}
 }catch(e){console.error('v9 wrapper install failed',e)}
}
function bindNav(){
 document.getElementById('deliveredOrdersNav')?.addEventListener('click',()=>showStatusPage('delivered'));
 document.getElementById('cancelledOrdersNav')?.addEventListener('click',()=>showStatusPage('cancelled'));
 document.getElementById('viewLiveOrdersPage')?.addEventListener('click',()=>showStatusPage('active'));
 document.getElementById('viewDeliveredOrdersPage')?.addEventListener('click',()=>showStatusPage('delivered'));
 document.getElementById('viewCancelledOrdersPage')?.addEventListener('click',()=>showStatusPage('cancelled'));
 document.getElementById('closeOrderDetails')?.addEventListener('click',closeDetails);
 document.getElementById('orderDetailsModal')?.addEventListener('click',e=>{if(e.target.id==='orderDetailsModal')closeDetails()});
}
function start(){installWrappers();installHome();bindNav();translateStatic();renderHomeLists();try{new MutationObserver(()=>{translateStatic();renderHomeLists()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang','dir']})}catch(_){}}
try{if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start()}catch(e){console.error('v9 optional features failed',e)}
})();
