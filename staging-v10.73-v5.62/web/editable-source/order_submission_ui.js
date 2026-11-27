/* Call Center integration. Must load after app.js; does not clear drafts itself. */
(function(){
  'use strict';
  const engine=window.CCDurableOutbox;
  const tr=(ar,en)=>window.CCI18N?.language==='ar'?ar:en;
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const host=document.createElement('section');host.id='pendingSubmissions';host.className='pending-submissions hidden';
  document.getElementById('callApp').before(host);
  let open=false,signature='',warning='',rendering=false,renderAgain=false;
  const context=()=>{
    if(!liveToken||!['Admin','Call Center Agent'].includes(currentRole())||!state.sessionUser?.id)return '';
    return ORDER_API+'|'+state.sessionUser.id;
  };
  async function transport(action,payload,owner){
    if(context()!==owner){const error=new Error('SIGN_IN_REQUIRED');error.code='SIGN_IN_REQUIRED';throw error;}
    const token=liveToken,controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
    try{
      const response=await fetch(ORDER_API+'/'+action,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(payload),signal:controller.signal});
      let body;try{body=await response.json();}catch{throw new Error('INVALID_SERVER_RESPONSE');}
      if(body?.code==='BRANCH_UNAVAILABLE'&&context()===owner)void pollDeviceHealth();
      return {ok:response.ok,status:response.status,body};
    }finally{clearTimeout(timer);}
  }
  const box=engine.create({store:engine.indexedDBStore(window.indexedDB),scope:context,transport,
    onChange:()=>{void render();},
    onConfirmed:entry=>{applyAtomicOrder(entry.result.order,entry.result.updatedAt);},
    onCacheError:()=>{warning='cache';void render();},
    onStorageError:()=>{warning='storage';void render();}
  });
  function statusLabel(entry){
    if(entry.status==='confirmed'){
      if(entry.kind==='edit'){
        if(entry.result?.changeStatus==='rejected')return tr('رفض الفرع التعديل','Branch rejected the change');
        if(entry.result?.changeStatus==='superseded')return tr('تم تجاوز التعديل بإجراء أحدث','Change superseded');
        return tr('تم استلام التعديل على الخادم — راجع حالة الطلب','Change received by server — check order status');
      }
      return tr('تم حفظ الطلب على الخادم','Order saved by server');
    }
    if(entry.status==='paused')return tr('متوقف — سجّل الدخول بنفس الحساب ثم أعد المحاولة','Paused — sign in with the same account, then retry');
    if(entry.status==='review')return tr('يحتاج مراجعة — لم يتم تأكيد الإرسال','Needs review — sending is not confirmed');
    return tr('جارٍ الإرسال — لم يؤكده الخادم بعد','Sending — not yet confirmed by server');
  }
  function branchUnavailableMessage(entry){
    return entry.payload?.order?.branchOverride
      ? tr('الفرع المحدد يدوياً غير متاح مؤقتاً. الإرسال محفوظ. أعد المحاولة عند عودة اتصال هذا الفرع.',
        'The manually selected branch is temporarily unavailable. Your submission is saved. Retry when this branch reconnects.')
      : tr('فرع التوصيل غير متاح مؤقتاً. الإرسال محفوظ ويمكن إعادة المحاولة عند عودة الاتصال أو توفر فرع احتياطي.',
        'The delivery branch is temporarily unavailable. Your submission is saved. Retry when the branch reconnects or a backup is available.');
  }
  function savedDetails(entry){
    const order=entry.payload?.order||entry.payload?.snapshot||{},items=order.items||[];
    return `<details class="submission-details"><summary>${tr('عرض النسخة المحفوظة','View saved submission')}</summary><div>${esc(order.address?.area||'')} ${esc(order.address?.street||'')} ${esc(order.address?.details||'')}</div><ul>${items.map(item=>`<li>${Number(item.qty)||1} × ${esc(item.name||item.sku)}${(item.modifiers||[]).map(m=>` · ${Number(m.quantity||m.qty)||1} × ${esc(m.name||m.optionId)}`).join('')}${item.note?` — ${esc(item.note)}`:''}</li>`).join('')}</ul><p>${esc(order.generalNotes||'')}</p><p>${tr('الإجمالي عند الإرسال','Total at submission')}: ${esc(order.finalTotal)}</p><small dir="ltr">${esc(entry.id)}</small></details>`;
  }
  async function render(){
    if(rendering){renderAgain=true;return;}rendering=true;
    try{
      const owner=context();if(!owner){host.classList.add('hidden');signature='';return;}
      let entries=[];
      try{entries=await box.list();}catch{warning='storage';}
      if(context()!==owner)return;
      host.classList.toggle('hidden',!entries.length&&!warning);
      const pending=entries.filter(x=>x.status!=='confirmed'),needsReview=pending.some(x=>['review','paused'].includes(x.status));
      const next=JSON.stringify([entries.map(x=>[x.id,x.status,x.updatedAt]),warning,open,tr('ar','en')]);if(next===signature)return;signature=next;
      host.innerHTML=`<div class="submission-heading"><strong aria-live="polite">${tr('الإرسالات المحفوظة','Saved submissions')}: ${pending.length} ${tr('غير مؤكد','unconfirmed')}</strong><button type="button" data-submission-toggle aria-expanded="${open}">${open?tr('إخفاء','Hide'):tr('عرض','Show')}${needsReview?' ⚠':''}</button></div><p class="submission-explanation">${tr('يمكنك أخذ طلب جديد. المحفوظ على هذا الجهاز لا يعني أن الفرع استلمه.','You can take a new order. Saved on this device does not mean the branch received it.')}</p>${warning?`<p role="alert" class="submission-error">${warning==='cache'?tr('تم تأكيد الإرسال، لكن تعذر تحديث العرض. حدّث الصفحة؛ لا تعِد إنشاء الطلب.','Sending was confirmed but the screen could not update. Refresh; do not recreate the order.'):tr('تعذر الوصول للتخزين المحلي. لا تغلق الصفحة أو تمسح بيانات المتصفح.','Local storage is unavailable. Do not close the page or clear browser data.')}</p>`:''}<div class="submission-list" ${open?'':'hidden'}>${entries.map(entry=>`<article class="submission-entry ${entry.status}" data-submission-id="${esc(entry.id)}"><div><b>${esc(entry.summary.name)} · <bdi>${esc(entry.summary.phone)}</bdi></b><span>${esc(entry.result?.order?.branch||entry.summary.branch)}${entry.summary.orderId?' · #'+esc(entry.summary.orderId):''}${entry.result?.order?.orderNo?' · #'+esc(entry.result.order.orderNo):''}</span></div><strong>${statusLabel(entry)}</strong><small>${tr('حُفظ محلياً','Saved locally')}: ${esc(new Date(entry.createdAt).toLocaleTimeString())}</small>${entry.status==='review'?`<p class="submission-error">${entry.errorCode==='BRANCH_UNAVAILABLE'?branchUnavailableMessage(entry):entry.errorCode==='AUTOMATIC_RETRY_LIMIT'?tr('توقفت المحاولات التلقائية. تحقق من الإرسال نفسه أو أعد محاولته؛ لا تنشئ نسخة ثانية.','Automatic retries stopped. Check/retry this same submission; do not create another copy.'):tr('رفض الخادم المحاولة أو يلزم تحديثه. النسخة محفوظة؛ راجع المشرف قبل إعادة إدخال الطلب.','The server rejected the attempt or needs updating. The submission is retained; ask a supervisor before re-entering it.')}</p>`:''}${savedDetails(entry)}<div class="submission-actions">${entry.status==='confirmed'?`<button type="button" data-dismiss="${esc(entry.id)}">${tr('إخفاء الإرسال المؤكد','Dismiss confirmed submission')}</button>`:['review','paused'].includes(entry.status)?`<button type="button" data-retry="${esc(entry.id)}">${tr('تحقق / أعد إرسال النسخة نفسها','Check / retry the same submission')}</button>`:''}</div></article>`).join('')}</div>`;
      host.querySelector('[data-submission-toggle]').onclick=()=>{open=!open;void render();};
      host.querySelectorAll('[data-retry]').forEach(button=>button.onclick=async()=>{try{await box.retry(button.dataset.retry);}catch{warning='storage';void render();}});
      host.querySelectorAll('[data-dismiss]').forEach(button=>button.onclick=async()=>{try{await box.dismiss(button.dataset.dismiss);}catch{warning='storage';void render();}});
    }finally{rendering=false;if(renderAgain){renderAgain=false;void render();}}
  }
  window.CCOrderSubmissions={
    sessionChanged(){host.classList.add('hidden');host.replaceChildren();signature='';warning='';void render();},
    async enqueue(kind,payload,summary){const entry=await box.enqueue(kind,payload,summary);warning='';open=true;void render();void box.tick();return entry;},
    errorMessage(error){return error?.message==='PENDING_QUEUE_FULL'?tr('قائمة الإرسالات غير المؤكدة ممتلئة. راجعها أولاً.','The unconfirmed queue is full. Review it first.'):tr('تعذر حفظ الإرسال بأمان على هذا الجهاز. مسودتك ما زالت مفتوحة؛ لا تغلق الصفحة.','Could not safely save the submission on this device. Your draft is still open; do not close the page.');}
  };
  setInterval(()=>{void box.tick();void render();},2000);
  window.addEventListener('online',()=>{void box.tick();void render();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){void box.tick();void render();}});
  window.addEventListener('beforeunload',event=>{if(warning==='storage'){event.preventDefault();event.returnValue='';}});
  void render();void box.tick();
})();
