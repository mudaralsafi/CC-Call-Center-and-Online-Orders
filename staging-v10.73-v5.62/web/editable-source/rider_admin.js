/* Staging-only rider management. API independently enforces staff roles/branches. */
(() => {
  'use strict';
  const API='https://crtaidddnnybksaupidx.supabase.co/functions/v1/city-center-rider-api';
  const ar=()=>window.CCI18N?.language!=='en',L=(en,arabic)=>ar()?arabic:en;
  const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  const money=v=>Number(v||0).toLocaleString('en-US')+' '+L('IQD','د.ع');
  let model=null,busy=false,editing=null,generation=0,cursor=null,previous=[];
  const launcher=document.createElement('button');launcher.type='button';launcher.id='riderPanelButton';
  document.querySelector('.top-controls')?.prepend(launcher);
  const dialog=document.createElement('dialog');dialog.id='riderPanel';dialog.style.cssText='width:min(1100px,95vw);max-height:92vh;border:1px solid #d5dce5;border-radius:18px;padding:24px;';
  document.body.append(dialog);
  function visibility(){launcher.hidden=document.body.classList.contains('login-view');launcher.textContent=L('Riders','السائقون');if(launcher.hidden){generation++;if(dialog.open)dialog.close();model=null;editing=null;dialog.replaceChildren();}}
  new MutationObserver(visibility).observe(document.body,{attributes:true,attributeFilter:['class']});visibility();
  const role=()=>typeof currentRole==='function'?currentRole():'';
  async function api(action,data={}){
    if(typeof liveToken==='undefined'||!liveToken)throw Error(L('Sign in again.','سجّل الدخول مجدداً.'));
    const token=liveToken,epoch=generation,ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),18000);
    try{const response=await fetch(API,{method:'POST',signal:ctrl.signal,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action:'staff/'+action,data})});
      const result=await response.json();if(liveToken!==token||epoch!==generation||document.body.classList.contains('login-view'))throw Error('');
      if(!response.ok||!result.ok)throw Error(L('Request not accepted. Refresh and review the current state.','لم يقبل الخادم الإجراء. حدّث البيانات وراجع الحالة الحالية.'));return result;
    }finally{clearTimeout(timer)}
  }
  function message(text){const el=dialog.querySelector('[data-message]');if(el)el.textContent=text;}
  async function load(){if(busy)return;busy=true;const epoch=generation;try{const next=await api('list',cursor||{});if(epoch!==generation)return;model=next;render()}catch(e){message(e.message)}finally{busy=false}}
  async function change(action,data){if(busy)return;busy=true;const epoch=generation;try{await api(action,data);if(epoch!==generation)return;editing=null;cursor=null;previous=[];const next=await api('list');if(epoch!==generation)return;model=next;render()}catch(e){message(e.message)}finally{busy=false}}
  const button=(action,label,attrs='')=>`<button type="button" data-action="${action}" ${attrs}>${esc(label)}</button>`;
  function render(){
    const admin=role()==='Admin',canWrite=['Admin','Branch Manager'].includes(role());
    const riders=model?.riders||[],assignments=model?.assignments||[],branches=model?.branches||[];
    const edit=editing||{id:null,name:'',username:'',active:true,branches:[]};
    dialog.dir=ar()?'rtl':'ltr';
    dialog.innerHTML=`<div style="display:flex;justify-content:space-between;gap:16px"><h2>${L('Riders — STAGING','السائقون — تجريبي')}</h2>${button('close',L('Close','إغلاق'))}</div>
      <p data-message role="status" style="color:#ab1230"></p>${button('refresh',L('Refresh','تحديث'))}
      <p>${L('Claiming and receipt codes:','الإسناد ورموز الوصل:')} ${model?.enabled?L('Enabled','مفعّل'):L('Disabled','غير مفعّل')}</p>
      ${admin?button('enable',model?.enabled?L('Pause new rider claims','إيقاف الإسناد الجديد'):L('Enable Staging pilot','تفعيل التجربة على Staging')):''}
      ${admin?`<details ${editing?'open':''}><summary style="font-size:22px;padding:18px">${L('Rider accounts','حسابات السائقين')}</summary>
      <form data-rider-form><label>${L('Name','الاسم')}<input name="name" required maxlength="100" value="${esc(edit.name)}"></label>
      <label>${L('Username','اسم المستخدم')}<input name="username" ${edit.id?'readonly':''} required pattern="[a-z0-9._-]{3,50}" value="${esc(edit.username)}" autocomplete="off"></label>
      <label>${L('Password (10+ characters; blank keeps existing)','كلمة المرور (10 أحرف على الأقل؛ اتركها فارغة للإبقاء عليها)')}<input name="password" type="password" minlength="10" autocomplete="new-password" ${edit.id?'':'required'}></label>
      <label><input type="checkbox" name="active" ${edit.active?'checked':''}>${L('Active','فعال')}</label>
      <fieldset><legend>${L('Allowed branches','الفروع المسموح بها')}</legend>${branches.map(b=>`<label style="display:inline-flex;padding:14px"><input type="checkbox" name="branch" value="${esc(b)}" ${edit.branches?.includes(b)?'checked':''}>${esc(b)}</label>`).join('')}</fieldset>
      <button type="submit">${L('Save rider','حفظ السائق')}</button>${button('new',L('New rider','سائق جديد'))}</form>
      <p>${L('Changing an account revokes its sessions. The rider must sign in again.','تعديل الحساب ينهي جلساته. يجب على السائق تسجيل الدخول مجدداً.')}</p>
      ${riders.map(r=>`<div style="padding:12px;border-bottom:1px solid #dde3eb">${esc(r.name)} · ${esc(r.username)} · ${r.active?L('Active','فعال'):L('Disabled','موقوف')} ${button('edit',L('Edit','تعديل'),`data-id="${esc(r.id)}"`)}</div>`).join('')}</details>`:''}
      <h3>${L('Assignments and cash','الإسناد والنقد')}</h3><p>${L('Cash collected is separate from cash handed back to the branch. Refresh for current status.','استلام النقد من الزبون لا يعني تسليمه للفرع. حدّث للاطلاع على آخر حالة.')}</p>
      ${assignments.map(a=>`<section style="padding:18px;border:1px solid #dce3ed;border-radius:12px;margin:12px 0">
        <h3>#${esc(a.order_no)} · ${esc(a.name)} · ${esc(a.branch)}</h3>
        <p>${esc(({accepted:L('Preparing','قيد التحضير'),dispatched:L('Out for delivery','خرج للتوصيل'),delivered:L('Delivered','تم التوصيل'),failed:L('Failed delivery','تعذر التوصيل'),cancelled:L('Cancelled','ملغي')})[a.status]||a.status)}</p>
        <p>${L('Assigned','وقت الإسناد')}: ${esc(a.assigned_at)}<br>${L('Departure','وقت الخروج')}: ${esc(a.dispatched_at||'—')}<br>${L('Delivered','وقت التسليم')}: ${esc(a.delivered_at||'—')}</p>
        ${canWrite&&['accepted','dispatched'].includes(a.status)?`<select data-rider-for="${esc(a.order_id)}">${riders.filter(r=>r.active&&r.branches?.includes(a.branch)).map(r=>`<option value="${esc(r.id)}" ${r.id===a.rider_id?'selected':''}>${esc(r.name)}</option>`).join('')}</select>${button('reassign',L('Reassign','تغيير السائق'),`data-id="${esc(a.order_id)}"`)}`:''}
        ${a.amount!=null?`<p>${L('Collected','النقد المستلم')}: ${money(a.amount)} · ${a.settled_at?L('Settled with branch','تم تسليمه للفرع'):L('Not yet handed back','لم يُسلّم للفرع بعد')}</p>${canWrite&&!a.settled_at?button('settle',L('Confirm cash handed back','تأكيد استلام الفرع للنقد'),`data-id="${esc(a.order_id)}"`):''}`:''}
      </section>`).join('')||`<p>${L('No assignments on this page.','لا توجد طلبات مسندة في هذه الصفحة.')}</p>`}
      <div>${button('previous',L('Previous page','الصفحة السابقة'),previous.length?'':'disabled')}
      ${button('next',L('Older assignments / cash','إسنادات ونقد أقدم'),assignments.length===100?'':'disabled')}</div>`;
  }
  launcher.addEventListener('click',()=>{visibility();if(launcher.hidden)return;cursor=null;previous=[];editing=null;render();dialog.showModal();void load()});
  dialog.addEventListener('close',()=>{generation++;model=null;editing=null;dialog.replaceChildren()});
  dialog.addEventListener('click',e=>{
    const el=e.target.closest('[data-action]');if(!el||busy)return;const action=el.dataset.action,id=el.dataset.id;
    if(action==='close'){dialog.close();return}if(action==='refresh'){cursor=null;previous=[];void load();return}
    if(action==='next'){const last=model.assignments.at(-1);if(last){previous.push(cursor);cursor={before:last.updated_at,beforeId:last.order_id};void load()}return}
    if(action==='previous'){cursor=previous.pop()||null;void load();return}
    if(action==='edit'){editing=model.riders.find(r=>r.id===id);render();return}if(action==='new'){editing={name:'',username:'',active:true,branches:[]};render();return}
    if(action==='enable'){if(confirm(L('Change the Staging pilot setting? Ensure the new branch app is installed first.','تغيير إعداد التجربة؟ تأكد من تثبيت نسخة الفرع الجديدة أولاً.')))void change('enable',{enabled:!model.enabled});return}
    const a=model.assignments.find(x=>x.order_id===id);if(!a)return;
    if(action==='settle'&&confirm(L('Confirm the branch physically received ','أكد أن الفرع استلم فعلياً ')+money(a.amount)))void change('settle',{orderId:id,assignmentVersion:a.version});
    if(action==='reassign'){
      const select=Array.from(dialog.querySelectorAll('[data-rider-for]')).find(x=>x.dataset.riderFor===id);
      if(select?.value&&select.value!==a.rider_id&&confirm(L('Reassign this order? Inform both riders before moving the order.','تغيير السائق؟ أبلغ السائقين قبل نقل الطلب.')))void change('reassign',{orderId:id,assignmentVersion:a.version,riderId:select.value});
    }
  });
  dialog.addEventListener('submit',e=>{if(!e.target.matches('[data-rider-form]'))return;e.preventDefault();if(busy)return;
    const form=new FormData(e.target);void change('save',{id:editing?.id||undefined,name:form.get('name'),username:form.get('username'),password:form.get('password'),active:form.has('active'),branches:form.getAll('branch')});
  });
})();
