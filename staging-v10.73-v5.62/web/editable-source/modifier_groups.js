/* City Center Windows v10.35 — Modifier Editor Stability + Normalized Shared Modifier Groups */
(() => {
  'use strict';

  const VERSION_KEY='__modifier_groups_version';
  const GROUPS_KEY='__modifier_groups';
  const ASSIGN_KEY='__modifier_assignments';
  const SCHEMA_VERSION=3;
  const MODIFIER_API='https://crtaidddnnybksaupidx.supabase.co/functions/v1/city-center-modifier-admin-api';
  let backendLoaded=false,backendLoading=false;
  const $m=id=>document.getElementById(id);
  const clone=v=>JSON.parse(JSON.stringify(v));
  const esc=v=>String(v??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  const tr=message=>window.CCI18N?.t(message)||message;
  const uid=prefix=>`${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`;
  const isAr=()=>window.CCI18N?.language==='ar'||document.documentElement.lang==='ar';
  const groupLabel=g=>isAr()?(g.nameAr||g.nameEn||g.name||''):(g.nameEn||g.nameAr||g.name||'');
  const optionLabel=o=>isAr()?(o.nameAr||o.nameEn||o.name||''):(o.nameEn||o.nameAr||o.name||'');
  const moneyText=n=>typeof money==='function'?money(Number(n)||0):`${Number(n||0).toLocaleString('en-US')} IQD`;

  let selectedGroupId=null;
  let assignmentDraft=new Set();
  let assignmentDraftGroupId=null;
  let itemPickerSelection=new Set();
  const bulkSelection=new Set();
  let bulkSaving=false;
  let editorDirty=false;
  let editorTab='details';
  let persistDepth=0;
  let selectionGraceUntil=0;

  function editorHasFocus(){
    const root=$m('modifierGroupEditorPanel'),active=document.activeElement;
    return !!(root&&active&&root.contains(active)&&(/^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)||active.isContentEditable));
  }
  function markEditorDirty(){editorDirty=true}
  function clearEditorDirty(){editorDirty=false}
  function selectModifierGroup(groupId,raw=ensureSystem()){
    selectedGroupId=groupId||null;
    assignmentDraft=new Set(selectedGroupId?currentAssignedSkus(selectedGroupId,raw):[]);
    assignmentDraftGroupId=selectedGroupId;
    clearEditorDirty();
  }

  function rawState(){
    let raw;
    try{raw=itemModifierMap()}catch{raw={}}
    if(!raw||typeof raw!=='object'||Array.isArray(raw))raw={};
    return raw;
  }
  function groups(raw=rawState()){
    return Array.isArray(raw[GROUPS_KEY])?raw[GROUPS_KEY]:[];
  }
  function assignments(raw=rawState()){
    return raw[ASSIGN_KEY]&&typeof raw[ASSIGN_KEY]==='object'&&!Array.isArray(raw[ASSIGN_KEY])?raw[ASSIGN_KEY]:{};
  }
  function legacyGroupToGlobal(g,sort=0){
    const opts=Array.isArray(g?.options)?g.options:[];
    return{
      id:uid('mg'),
      nameEn:String(g?.name||'Modifier Group'),nameAr:'',
      type:g?.type==='single'?'single':'multi',required:!!g?.required,
      minSelect:Math.max(0,Number(g?.minSelect??(g?.required?1:0))||0),
      maxSelect:g?.type==='single'?1:Math.max(0,Number(g?.maxSelect||opts.length||99)||99),
      active:g?.active!==false,sort,
      options:opts.map((o,i)=>({id:uid('mo'),nameEn:String(Array.isArray(o)?o[0]:o?.name||'Option'),nameAr:'',price:Math.max(0,Number(Array.isArray(o)?o[1]:o?.price)||0),repeatable:!Array.isArray(o)&&o?.repeatable===true,maxQuantity:!Array.isArray(o)&&o?.repeatable===true?Math.max(2,Math.min(99,Number(o?.maxQuantity)||2)):1,active:true,sort:i}))
    };
  }
  function signature(g){
    return JSON.stringify({n:String(g?.name||'').trim().toLowerCase(),t:g?.type==='single'?'single':'multi',r:!!g?.required,o:(g?.options||[]).map(o=>[String(Array.isArray(o)?o[0]:o?.name||'').trim().toLowerCase(),Number(Array.isArray(o)?o[1]:o?.price)||0])});
  }
  function ensureSystem(){
    const raw=rawState();
    if(Number(raw[VERSION_KEY])>=2&&Array.isArray(raw[GROUPS_KEY])&&raw[ASSIGN_KEY]&&typeof raw[ASSIGN_KEY]==='object')return raw;
    const catalog=[],sigMap=new Map(),asgn={};
    for(const item of (typeof MENU!=='undefined'?MENU:[])){
      const legacy=Array.isArray(raw[item.sku])?raw[item.sku]:clone((typeof MODS!=='undefined'&&(MODS[item.category]||MODS.default))||[]);
      const ids=[];
      for(const lg of legacy){
        const sig=signature(lg);let id=sigMap.get(sig);
        if(!id){const ng=legacyGroupToGlobal(lg,catalog.length);id=ng.id;catalog.push(ng);sigMap.set(sig,id)}
        ids.push(id);
      }
      asgn[item.sku]=ids;
    }
    raw[VERSION_KEY]=SCHEMA_VERSION;raw[GROUPS_KEY]=catalog;raw[ASSIGN_KEY]=asgn;raw.__modifier_backend='local_compat_until_server_load';
    localStorage.setItem('cc74_item_mods',JSON.stringify(raw));
    return raw;
  }
  function snapshotToRaw(snapshot){
    const raw=rawState();raw[VERSION_KEY]=SCHEMA_VERSION;raw[GROUPS_KEY]=clone(snapshot?.groups||[]);raw[ASSIGN_KEY]=clone(snapshot?.assignments||{});raw.__modifier_backend='normalized_shared_v1';
    localStorage.setItem('cc74_item_mods',JSON.stringify(raw));return raw;
  }
  async function modifierApi(method='GET',body=null){
    const headers={'Content-Type':'application/json'};if(typeof liveToken!=='undefined'&&liveToken)headers.Authorization='Bearer '+liveToken;
    const r=await fetch(MODIFIER_API,{method,headers,body:body==null?undefined:JSON.stringify(body)});let data={};try{data=await r.json()}catch{}
    if(r.status===401||r.status===403)throw new Error(data.error||'Admin permission required.');if(!r.ok)throw new Error(data.error||'Modifier server request failed.');return data;
  }
  async function loadBackendCatalog(force=false){
    if((backendLoaded&&!force)||backendLoading)return;backendLoading=true;
    const token=liveToken;
    try{
      const snap=await modifierApi('GET');
      if(token!==liveToken)return;
      snapshotToRaw(snap);
      backendLoaded=true;
    }
    catch(e){console.error('Modifier catalog load failed',e);if(force)alert(e.message)}
    finally{
      backendLoading=false;
      if(token===liveToken)renderBulkAssignments();
    }
  }
  function sortedGroups(raw=ensureSystem()){return groups(raw).slice().sort((a,b)=>(Number(a.sort)||0)-(Number(b.sort)||0)||groupLabel(a).localeCompare(groupLabel(b)))}
  function usageCount(groupId,raw=ensureSystem()){
    const a=assignments(raw);let n=0;for(const item of (typeof MENU!=='undefined'?MENU:[]))if((a[item.sku]||[]).includes(groupId))n++;return n;
  }
  function resolveItemMods(item){
    const raw=rawState();
    if(Number(raw[VERSION_KEY])>=SCHEMA_VERSION&&Array.isArray(raw[GROUPS_KEY])){
      const a=assignments(raw),has=Object.prototype.hasOwnProperty.call(a,item.sku);
      if(has){
        const byId=new Map(groups(raw).map(g=>[g.id,g]));
        return (a[item.sku]||[]).map(id=>byId.get(id)).filter(g=>g&&g.active!==false).sort((x,y)=>(Number(x.sort)||0)-(Number(y.sort)||0)).map(g=>{
          const opts=(g.options||[]).filter(o=>o.active!==false).sort((x,y)=>(Number(x.sort)||0)-(Number(y.sort)||0));
          return{id:g.id,name:groupLabel(g),type:g.type==='single'?'single':'multi',required:!!g.required,minSelect:Number(g.minSelect??(g.required?1:0)),maxSelect:g.type==='single'?1:Number(g.maxSelect||opts.length||99),options:opts.map(o=>{const row=[optionLabel(o),Math.max(0,Number(o.price)||0)];row.id=String(o.id||'');row.repeatable=g.type!=='single'&&o.repeatable===true;row.maxQuantity=row.repeatable?Math.max(2,Math.min(99,Number(o.maxQuantity)||2)):1;return row})};
        });
      }
    }
    if(Array.isArray(raw[item.sku]))return raw[item.sku];
    return clone((typeof MODS!=='undefined'&&(MODS[item.category]||MODS.default))||[]);
  }
  async function persist(raw,action='',detail=''){
    if(typeof currentRole==='function'&&currentRole()!=='Admin')throw new Error('Admin permission required.');
    const token=liveToken;
    raw[VERSION_KEY]=SCHEMA_VERSION;
    const snap=await modifierApi('PUT',{groups:groups(raw),assignments:assignments(raw)});
    if(token!==liveToken)return false;
    snapshotToRaw(snap);backendLoaded=true;
    window.CCCustomerChannelAdmin?.invalidateCatalog?.();
    if(action&&typeof audit==='function')audit(action,detail);
    if(typeof renderPos==='function')renderPos();
    if(typeof renderAdminPos==='function')renderAdminPos();
    return true;
  }

  function renderAdmin(forceEditor=false){
    if(!$m('adminModifiers')||currentRole()!=='Admin')return;
    if(!backendLoaded&&!backendLoading)loadBackendCatalog().then(()=>{if(backendLoaded)renderAdmin();});
    const raw=ensureSystem(),list=sortedGroups(raw);
    const selectedStillExists=!!selectedGroupId&&list.some(g=>g.id===selectedGroupId);
    if(!selectedStillExists&&persistDepth===0&&!editorDirty&&!editorHasFocus()&&Date.now()>selectionGraceUntil)selectModifierGroup(list[0]?.id||null,raw);
    else if(selectedStillExists&&assignmentDraftGroupId!==selectedGroupId){assignmentDraft=new Set(currentAssignedSkus(selectedGroupId,raw));assignmentDraftGroupId=selectedGroupId}
    const totalOpts=list.reduce((n,g)=>n+(g.options||[]).length,0),usedItems=new Set();
    const a=assignments(raw);Object.entries(a).forEach(([sku,ids])=>{if(Array.isArray(ids)&&ids.length)usedItems.add(sku)});
    $m('modifierAdminSummary').innerHTML=`<div><b>${list.length}</b><span>Groups</span></div><div><b>${totalOpts}</b><span>Options</span></div><div><b>${usedItems.size}</b><span>Menu Items Using Groups</span></div><div><b>${list.filter(g=>g.active!==false).length}</b><span>Active Groups</span></div>`;
    renderGroupList();
    // Realtime/poll updates may arrive while an Admin is typing. Never rebuild the editor
    // while it contains unsaved input; doing so used to snap names/options back to server values.
    if(forceEditor||(!editorDirty&&!editorHasFocus()))renderGroupEditor();
    renderBulkAssignments(raw);
  }
  function renderGroupList(){
    const raw=ensureSystem(),q=($m('modifierGroupSearch')?.value||'').trim().toLowerCase();
    const list=sortedGroups(raw).filter(g=>!q||groupLabel(g).toLowerCase().includes(q)||(g.options||[]).some(o=>optionLabel(o).toLowerCase().includes(q)));
    const root=$m('modifierGroupList');if(!root)return;
    const t=(en,ar)=>isAr()?ar:en;
    root.innerHTML=list.length?list.map(g=>`<button class="modifier-group-card ${g.id===selectedGroupId?'selected':''} ${g.active===false?'inactive':''}" data-mod-group="${esc(g.id)}"><div class="modifier-card-main"><b>${esc(groupLabel(g))}</b><span>${(g.options||[]).length} ${t('options','خيارات')} · ${usageCount(g.id,raw)} ${t('items','مواد')}</span></div><em>${g.type==='single'?t('Single','اختيار واحد'):t('Multiple','اختيارات متعددة')}${g.required?' · '+t('Required','إجباري'):''}</em></button>`).join(''):`<div class="cc-empty-state"><b>${t('No modifier groups found','لا توجد مجموعات تعديلات')}</b><span>${t('Create a group or change your search.','أنشئ مجموعة جديدة أو غيّر البحث.')}</span></div>`;
    root.querySelectorAll('[data-mod-group]').forEach(b=>b.onclick=()=>{selectModifierGroup(b.dataset.modGroup);renderGroupList();renderGroupEditor()});
  }
  function currentAssignedSkus(groupId,raw=ensureSystem()){
    const a=assignments(raw);return (typeof MENU!=='undefined'?MENU:[]).filter(i=>(a[i.sku]||[]).includes(groupId)).map(i=>i.sku);
  }
  function renderGroupEditor(){
    const raw=ensureSystem(),g=groups(raw).find(x=>x.id===selectedGroupId),root=$m('modifierGroupEditorPanel');if(!root)return;
    const t=(en,ar)=>isAr()?ar:en;
    if(!g){root.innerHTML=`<div class="modifier-empty-editor"><h3>${t('Select a modifier group','اختر مجموعة تعديلات')}</h3><p>${t('Choose a group from the list or create a new one.','اختر مجموعة من القائمة أو أنشئ مجموعة جديدة.')}</p></div>`;return}
    if(assignmentDraftGroupId!==g.id){assignmentDraft=new Set(currentAssignedSkus(g.id,raw));assignmentDraftGroupId=g.id}
    const useCount=usageCount(g.id,raw);
    root.innerHTML=`
      <div class="modifier-editor-toolbar">
        <div class="modifier-editor-heading"><span class="modifier-editor-eyebrow">${t('MODIFIER GROUP','مجموعة تعديلات')}</span><h2>${esc(groupLabel(g))}</h2><p>${useCount} ${t(useCount===1?'menu item uses this group':'menu items use this group','مادة مرتبطة بهذه المجموعة')}</p></div>
        <button id="duplicateModifierGroupBtn" class="cc-btn cc-btn-quiet">${t('Duplicate','نسخ')}</button>
      </div>
      <div class="modifier-editor-tabs" role="tablist">
        <button type="button" data-mod-editor-tab="details" class="${editorTab==='details'?'active':''}">${t('Details','التفاصيل')}</button>
        <button type="button" data-mod-editor-tab="options" class="${editorTab==='options'?'active':''}">${t('Options','الخيارات')} <span>${(g.options||[]).length}</span></button>
        <button type="button" data-mod-editor-tab="assign" class="${editorTab==='assign'?'active':''}">${t('Assigned Items','المواد المرتبطة')} <span>${assignmentDraft.size}</span></button>
      </div>
      <div class="modifier-editor-scroll">
        <section class="modifier-tab-panel ${editorTab==='details'?'active':''}" data-mod-panel="details">
          <div class="modifier-section-head"><div><h3>${t('Group Details','تفاصيل المجموعة')}</h3><p>${t('Names and selection rules for this modifier group.','الأسماء وقواعد الاختيار الخاصة بهذه المجموعة.')}</p></div></div>
          <div class="modifier-details-grid">
            <label class="cc-field"><span>${t('Arabic Name','الاسم بالعربية')}</span><input id="modGroupNameAr" dir="rtl" value="${esc(g.nameAr||'')}"></label>
            <label class="cc-field"><span>${t('English Name','الاسم بالإنجليزية')}</span><input id="modGroupNameEn" dir="ltr" value="${esc(g.nameEn||'')}"></label>
            <label class="cc-field"><span>${t('Choice Type','نوع الاختيار')}</span><select id="modGroupType"><option value="multi" ${g.type!=='single'?'selected':''}>${t('Multiple Choice','اختيارات متعددة')}</option><option value="single" ${g.type==='single'?'selected':''}>${t('Single Choice','اختيار واحد')}</option></select></label>
            <label class="modifier-switch-card"><div><b>${t('Required','إجباري')}</b><span>${t('Customer/agent must make a selection.','يجب اختيار أحد الخيارات قبل المتابعة.')}</span></div><input id="modGroupRequired" type="checkbox" ${g.required?'checked':''}></label>
            <label class="cc-field"><span>${t('Minimum Selections','الحد الأدنى للاختيارات')}</span><input id="modGroupMin" type="number" min="0" value="${Number(g.minSelect??(g.required?1:0))}"></label>
            <label class="cc-field"><span>${t('Maximum Selections','الحد الأعلى للاختيارات')}</span><input id="modGroupMax" type="number" min="1" value="${g.type==='single'?1:Number(g.maxSelect||Math.max(1,(g.options||[]).length))}"></label>
            <label class="modifier-switch-card modifier-active-card"><div><b>${t('Active','فعال')}</b><span>${t('Available for menu-item assignment and ordering.','متاح للربط بالمواد والطلبات.')}</span></div><input id="modGroupActive" type="checkbox" ${g.active!==false?'checked':''}></label>
          </div>
        </section>
        <section class="modifier-tab-panel ${editorTab==='options'?'active':''}" data-mod-panel="options">
          <div class="modifier-section-head"><div><h3>${t('Options','الخيارات')}</h3><p>${t('Set names, price difference and availability.','حدد الاسم والسعر الإضافي وحالة الخيار.')}</p></div><button id="addModifierOptionBtn" class="cc-btn cc-btn-primary">+ ${t('Add Option','إضافة خيار')}</button></div>
          <div class="modifier-option-table">
            <div class="modifier-option-table-head"><span>${t('Order','الترتيب')}</span><span>${t('Arabic Name','الاسم بالعربية')}</span><span>${t('English Name','الاسم بالإنجليزية')}</span><span>${t('Price','السعر')}</span><span>${t('Repeat','تكرار')}</span><span>${t('Maximum','الحد')}</span><span>${t('Status','الحالة')}</span><span></span></div>
            <div id="modifierOptionRows" class="modifier-option-rows">${(g.options||[]).slice().sort((a,b)=>(a.sort||0)-(b.sort||0)).map(optionRow).join('')}</div>
          </div>
        </section>
        <section class="modifier-tab-panel ${editorTab==='assign'?'active':''}" data-mod-panel="assign">
          <div class="modifier-section-head"><div><h3>${t('Assigned Menu Items','المواد المرتبطة')}</h3><p>${t('Choose which menu items use this modifier group.','اختر المواد التي تستخدم مجموعة التعديلات هذه.')}</p></div><b class="modifier-selected-pill" id="modifierAssignSelectedCount"></b></div>
          <div class="modifier-assign-toolbar"><div class="cc-searchbox"><span>⌕</span><input id="modifierAssignSearch" placeholder="${t('Search item or SKU...','ابحث عن مادة أو رمز...')}"></div><select id="modifierAssignCategory"><option value="">${t('All Categories','كل الأقسام')}</option>${(typeof CATEGORIES!=='undefined'?CATEGORIES:[]).map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('')}</select><button id="modifierAssignSelectVisible" class="cc-btn cc-btn-quiet">${t('Select Visible','تحديد الظاهر')}</button><button id="modifierAssignClearVisible" class="cc-btn cc-btn-quiet">${t('Clear Visible','إلغاء تحديد الظاهر')}</button></div>
          <div class="modifier-assignment-table"><div class="modifier-assignment-head"><span>${t('Select','تحديد')}</span><span>${t('Item','المادة')}</span><span>${t('Category / SKU','القسم / الرمز')}</span><span>${t('Price','السعر')}</span></div><div id="modifierAssignmentList" class="modifier-assignment-list"></div></div>
        </section>
      </div>
      <div class="modifier-editor-actionbar">
        <button id="deleteModifierGroupBtn" class="cc-btn cc-btn-danger-quiet">${t('Delete Group','حذف المجموعة')}</button>
        <div class="modifier-actionbar-spacer"></div>
        <button id="cancelModifierChangesBtn" class="cc-btn cc-btn-quiet">${t('Cancel Changes','إلغاء التغييرات')}</button>
        <button id="saveModifierGroupAllBtn" class="cc-btn cc-btn-primary">${t('Save Group','حفظ المجموعة')}</button>
      </div>`;
    bindGroupEditor();renderAssignmentList();
  }
  function optionRow(o){const t=(en,ar)=>isAr()?ar:en,repeatable=o.repeatable===true,maxQuantity=repeatable?Math.max(2,Math.min(99,Number(o.maxQuantity)||2)):1;return `<div class="modifier-option-row" data-option-id="${esc(o.id||uid('mo'))}"><div class="modifier-order-control"><button class="modifier-order-btn" data-opt-move="up" title="${t('Move up','تحريك للأعلى')}">↑</button><button class="modifier-order-btn" data-opt-move="down" title="${t('Move down','تحريك للأسفل')}">↓</button></div><input data-opt="nameAr" dir="rtl" value="${esc(o.nameAr||'')}" placeholder="${t('Arabic option name','اسم الخيار بالعربية')}"><input data-opt="nameEn" dir="ltr" value="${esc(o.nameEn||o.name||'')}" placeholder="${t('English option name','اسم الخيار بالإنجليزية')}"><div class="modifier-price-input"><input data-opt="price" type="number" min="0" step="250" value="${Math.max(0,Number(o.price)||0)}" placeholder="0"><span>${t('IQD','د.ع')}</span></div><label class="modifier-option-repeat"><input data-opt="repeatable" type="checkbox" ${repeatable?'checked':''}><span>${t('Repeatable','متكرر')}</span></label><input class="modifier-option-max" data-opt="maxQuantity" type="number" min="2" max="99" step="1" value="${maxQuantity}" ${repeatable?'':'disabled'} aria-label="${t('Maximum quantity','الحد الأعلى للكمية')}"><label class="modifier-option-active"><input data-opt="active" type="checkbox" ${o.active!==false?'checked':''}><span>${t('Active','فعال')}</span></label><button class="modifier-remove-icon" data-opt-remove title="${t('Remove','حذف')}">×</button></div>`}
  function bindGroupEditor(){
    const editor=$m('modifierGroupEditorPanel');
    editor?.querySelectorAll('[data-mod-editor-tab]').forEach(b=>b.onclick=()=>{editorTab=b.dataset.modEditorTab||'details';editor.querySelectorAll('[data-mod-editor-tab]').forEach(x=>x.classList.toggle('active',x===b));editor.querySelectorAll('[data-mod-panel]').forEach(x=>x.classList.toggle('active',x.dataset.modPanel===editorTab))});
    editor?.querySelectorAll('#modGroupNameEn,#modGroupNameAr,#modGroupMin,#modGroupMax').forEach(el=>el.addEventListener('input',markEditorDirty));
    editor?.querySelectorAll('#modGroupType,#modGroupRequired,#modGroupActive').forEach(el=>el.addEventListener('change',markEditorDirty));
    $m('modGroupType').onchange=()=>{markEditorDirty();if($m('modGroupType').value==='single'){$m('modGroupMax').value=1;if($m('modGroupRequired').checked)$m('modGroupMin').value=1}};
    $m('modGroupRequired').onchange=()=>{markEditorDirty();if($m('modGroupRequired').checked&&Number($m('modGroupMin').value)<1)$m('modGroupMin').value=1};
    $m('modGroupActive').onchange=markEditorDirty;
    $m('addModifierOptionBtn')?.addEventListener('click',()=>{markEditorDirty();const wrap=$m('modifierOptionRows'),row=document.createElement('div');row.innerHTML=optionRow({id:uid('mo'),nameEn:'',nameAr:'',price:0,repeatable:false,maxQuantity:1,active:true,sort:wrap.children.length});wrap.appendChild(row.firstElementChild);bindOptionRows()});
    bindOptionRows();
    $m('deleteModifierGroupBtn').onclick=deleteCurrentGroup;
    $m('duplicateModifierGroupBtn').onclick=duplicateCurrentGroup;
    $m('cancelModifierChangesBtn').onclick=()=>{clearEditorDirty();assignmentDraft=new Set(currentAssignedSkus(selectedGroupId,ensureSystem()));assignmentDraftGroupId=selectedGroupId;renderGroupEditor()};
    $m('saveModifierGroupAllBtn').onclick=saveCurrentGroupAll;
    $m('modifierAssignSearch')?.addEventListener('input',renderAssignmentList);$m('modifierAssignCategory')?.addEventListener('change',renderAssignmentList);
    $m('modifierAssignSelectVisible')?.addEventListener('click',()=>{visibleAssignmentItems().forEach(i=>assignmentDraft.add(i.sku));renderAssignmentList()});
    $m('modifierAssignClearVisible')?.addEventListener('click',()=>{visibleAssignmentItems().forEach(i=>assignmentDraft.delete(i.sku));renderAssignmentList()});
  }
  function bindOptionRows(){
    const wrap=$m('modifierOptionRows');
    wrap?.querySelectorAll('[data-opt]').forEach(el=>{el.oninput=markEditorDirty;el.onchange=markEditorDirty});
    wrap?.querySelectorAll('[data-opt="repeatable"]').forEach(el=>el.addEventListener('change',()=>{const max=el.closest('.modifier-option-row')?.querySelector('[data-opt="maxQuantity"]');if(max){max.disabled=!el.checked;if(el.checked&&Number(max.value)<2)max.value=2}}));
    wrap?.querySelectorAll('[data-opt-remove]').forEach(b=>b.onclick=()=>{markEditorDirty();b.closest('.modifier-option-row').remove()});
    wrap?.querySelectorAll('[data-opt-move]').forEach(b=>b.onclick=()=>{markEditorDirty();const row=b.closest('.modifier-option-row'),wrap=row.parentElement;if(b.dataset.optMove==='up'&&row.previousElementSibling)wrap.insertBefore(row,row.previousElementSibling);if(b.dataset.optMove==='down'&&row.nextElementSibling)wrap.insertBefore(row.nextElementSibling,row)});
  }
  function collectCurrentGroup(){
    const raw=ensureSystem(),old=groups(raw).find(x=>x.id===selectedGroupId);if(!old)return null;
    const type=$m('modGroupType').value==='single'?'single':'multi',required=$m('modGroupRequired').checked;
    let min=Math.max(0,Number($m('modGroupMin').value)||0),max=Math.max(1,Number($m('modGroupMax').value)||1);
    if(type==='single'){max=1;if(required)min=1;else min=Math.min(min,1)}else if(required&&min<1)min=1;
    if(max<min)max=min;
    const opts=[...$m('modifierOptionRows').querySelectorAll('.modifier-option-row')].map((row,i)=>{const repeatable=type==='multi'&&row.querySelector('[data-opt="repeatable"]').checked;return{id:row.dataset.optionId||uid('mo'),nameEn:row.querySelector('[data-opt="nameEn"]').value.trim(),nameAr:row.querySelector('[data-opt="nameAr"]').value.trim(),price:Math.max(0,Number(row.querySelector('[data-opt="price"]').value)||0),repeatable,maxQuantity:repeatable?Math.max(2,Math.min(99,Number(row.querySelector('[data-opt="maxQuantity"]').value)||2)):1,active:row.querySelector('[data-opt="active"]').checked,sort:i}}).filter(o=>o.nameEn||o.nameAr);
    return{...old,nameEn:$m('modGroupNameEn').value.trim(),nameAr:$m('modGroupNameAr').value.trim(),type,required,minSelect:min,maxSelect:max,active:$m('modGroupActive').checked,options:opts};
  }
  async function saveCurrentGroupAll(){
    const t=(en,ar)=>isAr()?ar:en;
    if(currentRole()!=='Admin')return alert(t('Admin login required.','يتطلب تسجيل الدخول كمدير.'));
    const next=collectCurrentGroup();if(!next)return;
    if(!next.nameEn&&!next.nameAr)return alert(t('Enter a modifier group name.','أدخل اسم مجموعة التعديلات.'));
    const names=new Set();for(const o of next.options){const key=(o.nameEn||o.nameAr).toLowerCase();if(names.has(key))return alert(t('Option names in a group must be unique.','يجب ألا تتكرر أسماء الخيارات داخل المجموعة.'));names.add(key)}
    const raw=ensureSystem(),arr=groups(raw),idx=arr.findIndex(x=>x.id===next.id);if(idx<0)return;arr[idx]=next;raw[GROUPS_KEY]=arr;
    const a=assignments(raw);for(const item of MENU){const ids=Array.isArray(a[item.sku])?a[item.sku].slice():[];const has=ids.includes(next.id),want=assignmentDraft.has(item.sku);if(want&&!has)ids.push(next.id);if(!want&&has)ids.splice(ids.indexOf(next.id),1);a[item.sku]=ids;delete raw[item.sku]}raw[ASSIGN_KEY]=a;
    const btn=$m('saveModifierGroupAllBtn');if(btn)btn.disabled=true;
    try{persistDepth++;await persist(raw,'Modifier group updated',`${next.nameEn||next.nameAr} · ${next.options.length} options · ${assignmentDraft.size} items`);clearEditorDirty();renderAdmin(true);alert(t('Modifier group saved.','تم حفظ مجموعة التعديلات.'))}catch(e){alert(e.message)}finally{persistDepth=Math.max(0,persistDepth-1);if(btn)btn.disabled=false}
  }
  async function saveCurrentGroup(){
    if(currentRole()!=='Admin')return alert('Admin login required.');const next=collectCurrentGroup();if(!next)return;if(!next.nameEn&&!next.nameAr)return alert('Enter a modifier group name.');
    const names=new Set();for(const o of next.options){const key=(o.nameEn||o.nameAr).toLowerCase();if(names.has(key))return alert('Option names in a group must be unique.');names.add(key)}
    const raw=ensureSystem(),arr=groups(raw),idx=arr.findIndex(x=>x.id===next.id);if(idx<0)return;arr[idx]=next;raw[GROUPS_KEY]=arr;
    try{persistDepth++;await persist(raw,'Modifier group updated',`${next.nameEn||next.nameAr} · ${next.options.length} options · ${usageCount(next.id,raw)} items`);clearEditorDirty();renderAdmin(true)}catch(e){alert(e.message)}finally{persistDepth=Math.max(0,persistDepth-1)}
  }
  async function deleteCurrentGroup(){
    const raw=ensureSystem(),g=groups(raw).find(x=>x.id===selectedGroupId);if(!g)return;const used=usageCount(g.id,raw);if(!confirm(`Delete modifier group "${groupLabel(g)}"?${used?` It is currently applied to ${used} menu item${used===1?'':'s'} and will be removed from all of them.`:''}`))return;
    raw[GROUPS_KEY]=groups(raw).filter(x=>x.id!==g.id);const a=assignments(raw);for(const sku of Object.keys(a))a[sku]=(a[sku]||[]).filter(id=>id!==g.id);raw[ASSIGN_KEY]=a;
    try{persistDepth++;await persist(raw,'Modifier group deleted',`${g.nameEn||g.nameAr} · removed from ${used} items`);selectModifierGroup(sortedGroups(ensureSystem())[0]?.id||null);renderAdmin(true)}catch(e){alert(e.message)}finally{persistDepth=Math.max(0,persistDepth-1)}
  }
  async function duplicateCurrentGroup(){
    const raw=ensureSystem(),g=groups(raw).find(x=>x.id===selectedGroupId);if(!g)return;const ng=clone(g);ng.id=uid('mg');ng.nameEn=(g.nameEn||g.nameAr||'Modifier Group')+' Copy';ng.nameAr=g.nameAr?g.nameAr+' - نسخة':'';ng.sort=groups(raw).length;ng.options=(g.options||[]).map((o,i)=>({...o,id:uid('mo'),sort:i}));raw[GROUPS_KEY]=[...groups(raw),ng];
    try{persistDepth++;await persist(raw,'Modifier group duplicated',`${g.nameEn||g.nameAr} → ${ng.nameEn}`);selectModifierGroup(ng.id);selectionGraceUntil=Date.now()+3000;renderAdmin(true)}catch(e){alert(e.message)}finally{persistDepth=Math.max(0,persistDepth-1)}
  }
  async function createGroup(){
    if(currentRole()!=='Admin')return alert('Admin login required.');const raw=ensureSystem(),g={id:uid('mg'),nameEn:'New Modifier Group',nameAr:'',type:'multi',required:false,minSelect:0,maxSelect:5,active:true,sort:groups(raw).length,options:[{id:uid('mo'),nameEn:'Option',nameAr:'',price:0,repeatable:false,maxQuantity:1,active:true,sort:0}]};raw[GROUPS_KEY]=[...groups(raw),g];
    const b=$m('newModifierGroupBtn');if(b)b.disabled=true;
    try{persistDepth++;await persist(raw,'Modifier group created',g.nameEn);selectModifierGroup(g.id);selectionGraceUntil=Date.now()+3000;renderAdmin(true);setTimeout(()=>$m('modGroupNameEn')?.select(),20)}catch(e){alert(e.message)}finally{persistDepth=Math.max(0,persistDepth-1);if(b)b.disabled=false}
  }
  function visibleAssignmentItems(){
    const q=($m('modifierAssignSearch')?.value||'').trim().toLowerCase(),cat=$m('modifierAssignCategory')?.value||'';
    return (typeof MENU!=='undefined'?MENU:[]).filter(i=>(!cat||i.category===cat)&&(!q||String(i.name).toLowerCase().includes(q)||String(i.sku).toLowerCase().includes(q)||String(i.category).toLowerCase().includes(q))).slice().sort((a,b)=>a.category.localeCompare(b.category)||a.name.localeCompare(b.name));
  }
  function renderAssignmentList(){
    const root=$m('modifierAssignmentList');if(!root)return;const items=visibleAssignmentItems();
    root.innerHTML=items.length?items.map(i=>`<label class="modifier-assignment-row ${assignmentDraft.has(i.sku)?'selected':''}"><span class="modifier-assign-check"><input type="checkbox" data-assign-sku="${esc(i.sku)}" ${assignmentDraft.has(i.sku)?'checked':''}></span><div class="modifier-assign-name"><b>${esc(i.name)}</b></div><div class="modifier-assign-meta"><span>${esc(i.category)}</span><small>${esc(i.sku)}</small></div><strong>${moneyText(i.price)}</strong></label>`).join(''):`<div class="cc-empty-state"><b>${isAr()?'لا توجد مواد مطابقة':'No matching menu items'}</b></div>`;
    root.querySelectorAll('[data-assign-sku]').forEach(cb=>cb.onchange=()=>{cb.checked?assignmentDraft.add(cb.dataset.assignSku):assignmentDraft.delete(cb.dataset.assignSku);cb.closest('.modifier-assignment-row').classList.toggle('selected',cb.checked);updateAssignmentCount()});
    if($m('modifierAssignSelectedCount'))$m('modifierAssignSelectedCount').textContent=isAr()?`${assignmentDraft.size} محدد`:`${assignmentDraft.size} selected`;
  }
  function updateAssignmentCount(){if($m('modifierAssignSelectedCount'))$m('modifierAssignSelectedCount').textContent=isAr()?`${assignmentDraft.size} محدد`:`${assignmentDraft.size} selected`}
  async function saveCurrentAssignments(){
    const raw=ensureSystem(),g=groups(raw).find(x=>x.id===selectedGroupId);if(!g)return;const a=assignments(raw);
    for(const item of MENU){const ids=Array.isArray(a[item.sku])?a[item.sku].slice():[];const has=ids.includes(g.id),want=assignmentDraft.has(item.sku);if(want&&!has)ids.push(g.id);if(!want&&has)ids.splice(ids.indexOf(g.id),1);a[item.sku]=ids;delete raw[item.sku]}
    raw[ASSIGN_KEY]=a;
    try{persistDepth++;await persist(raw,'Modifier group assignments updated',`${g.nameEn||g.nameAr} · ${assignmentDraft.size} items`);renderAdmin();alert(`Modifier group applied to ${assignmentDraft.size} item${assignmentDraft.size===1?'':'s'}.`)}catch(e){alert(e.message)}finally{persistDepth=Math.max(0,persistDepth-1)}
  }

  function renderItemPicker(sku='',category='',useCategoryDefaults=true){
    const root=$m('itemModifierGroupPicker');if(!root)return;const raw=ensureSystem(),a=assignments(raw);let ids=[];
    if(sku&&Object.prototype.hasOwnProperty.call(a,sku))ids=(a[sku]||[]).slice();
    else if(useCategoryDefaults){const ref=(typeof MENU!=='undefined'?MENU:[]).find(i=>i.category===category&&Object.prototype.hasOwnProperty.call(a,i.sku));if(ref)ids=(a[ref.sku]||[]).slice()}
    itemPickerSelection=new Set(ids);
    const list=sortedGroups(raw).filter(g=>g.active!==false);
    root.innerHTML=list.length?`<div class="item-modifier-picker-summary"><b>${itemPickerSelection.size} group${itemPickerSelection.size===1?'':'s'} attached</b><span>Check or uncheck groups. Prices and options remain centrally managed.</span></div><div class="item-modifier-picker-list">${list.map(g=>`<label class="item-modifier-picker-row ${itemPickerSelection.has(g.id)?'selected':''}"><input type="checkbox" data-item-group="${esc(g.id)}" ${itemPickerSelection.has(g.id)?'checked':''}><div><b>${esc(groupLabel(g))}</b><span>${(g.options||[]).filter(o=>o.active!==false).map(o=>`${esc(optionLabel(o))}${Number(o.price)>0?' +'+moneyText(o.price):''}`).join(' · ')||'No options yet'}</span></div><em>${g.type==='single'?'Single':'Multiple'}${g.required?' · Required':''}</em></label>`).join('')}</div>`:'<div class="info-box">No shared modifier groups exist yet. Create one from the Modifier Groups tab.</div>';
    root.querySelectorAll('[data-item-group]').forEach(cb=>cb.onchange=()=>{cb.checked?itemPickerSelection.add(cb.dataset.itemGroup):itemPickerSelection.delete(cb.dataset.itemGroup);renderItemPickerSelectionClasses()});
  }
  function renderItemPickerSelectionClasses(){
    $m('itemModifierGroupPicker')?.querySelectorAll('[data-item-group]').forEach(cb=>cb.closest('.item-modifier-picker-row').classList.toggle('selected',cb.checked));const b=$m('itemModifierGroupPicker')?.querySelector('.item-modifier-picker-summary b');if(b)b.textContent=`${itemPickerSelection.size} group${itemPickerSelection.size===1?'':'s'} attached`;
  }
  function persistWithRetry(raw,action,detail,tries=3){
    persist(raw,action,detail).catch(e=>{if(tries>0&&/Unknown menu SKU/i.test(e.message||''))setTimeout(()=>persistWithRetry(raw,action,detail,tries-1),700);else alert(e.message)});
  }
  async function saveItemAssignments(oldSku,newSku){
    const raw=ensureSystem(),a=assignments(raw),ids=[...itemPickerSelection].filter(id=>groups(raw).some(g=>g.id===id));
    if(oldSku&&oldSku!==newSku){delete a[oldSku];delete raw[oldSku]}
    a[newSku]=ids;delete raw[newSku];raw[ASSIGN_KEY]=a;
    await persist(raw,'Menu item modifier assignments updated',`${newSku} · ${ids.length} groups`);
  }
  function migrateItemSku(oldSku,newSku){
    if(!oldSku||!newSku||oldSku===newSku)return;const raw=ensureSystem(),a=assignments(raw);if(Object.prototype.hasOwnProperty.call(a,oldSku)){a[newSku]=a[oldSku];delete a[oldSku]}if(Object.prototype.hasOwnProperty.call(raw,oldSku)){raw[newSku]=raw[oldSku];delete raw[oldSku]}raw[ASSIGN_KEY]=a;localStorage.setItem('cc74_item_mods',JSON.stringify(raw));
  }
  function removeItemRefs(sku){
    const raw=ensureSystem(),a=assignments(raw);delete a[sku];delete raw[sku];raw[ASSIGN_KEY]=a;localStorage.setItem('cc74_item_mods',JSON.stringify(raw));setTimeout(()=>persistWithRetry(raw,'Modifier assignments removed for deleted item',sku),500);
  }

  function openBulkAssignments(){
    if(currentRole()!=='Admin')return;
    if(!backendLoaded)loadBackendCatalog();
    renderBulkAssignments();
  }

  function renderBulkAssignments(raw=ensureSystem()){
    const panel=$m('modifierAssignmentsPanel');
    if(panel.classList.contains('hidden')||$m('adminModifiers').classList.contains('hidden')||currentRole()!=='Admin')return;
    const groupSelect=$m('bulkModifierGroupSelect'),category=$m('bulkModifierCategory');
    const groupId=groupSelect.value,categoryName=category.value,list=backendLoaded?sortedGroups(raw):[];
    groupSelect.replaceChildren(...list.map(group=>new Option(groupLabel(group),group.id)));
    if(list.some(group=>group.id===groupId))groupSelect.value=groupId;
    else bulkSelection.clear();
    groupSelect.disabled=!list.length||bulkSaving;
    $m('retryModifierAssignments').classList.toggle('hidden',backendLoaded||backendLoading);
    category.replaceChildren(new Option(tr('All Categories'),''),...CATEGORIES.map(name=>new Option(name,name)));
    if(CATEGORIES.includes(categoryName))category.value=categoryName;
    const currentSkus=new Set(MENU.map(item=>item.sku));
    for(const sku of bulkSelection)if(!currentSkus.has(sku))bulkSelection.delete(sku);
    renderBulkAssignList(raw);
  }

  function bulkVisibleItems(raw){
    const group=$m('bulkModifierGroupSelect').value;
    if(!group)return [];
    const query=$m('bulkModifierItemSearch').value.trim().toLowerCase();
    const category=$m('bulkModifierCategory').value,filter=$m('bulkModifierStatus').value;
    const assigned=assignments(raw);
    return MENU.filter(item=>{
      if(category&&item.category!==category)return false;
      const linked=Boolean(assigned[item.sku]?.includes(group));
      if(filter==='assigned'&&!linked||filter==='unassigned'&&linked)return false;
      return !query||[item.name,item.sku,item.category].some(value=>String(value||'').toLowerCase().includes(query));
    }).sort((a,b)=>a.category.localeCompare(b.category)||a.name.localeCompare(b.name));
  }

  function renderBulkAssignList(raw=ensureSystem()){
    const root=$m('bulkModifierItemList'),group=$m('bulkModifierGroupSelect').value;
    const items=bulkVisibleItems(raw),assigned=assignments(raw);
    root.innerHTML=items.map(item=>{
      const selected=bulkSelection.has(item.sku),linked=Boolean(assigned[item.sku]?.includes(group));
      return `<label class="cc-bulk-assignment-row ${selected?'selected':''}">
        <input type="checkbox" data-bulk-mod-sku="${esc(item.sku)}" ${selected?'checked':''} ${bulkSaving?'disabled':''}>
        <span><b>${esc(item.name)}</b><small>${esc(item.sku)} · ${esc(item.category)}</small></span>
        <strong data-assigned="${linked}">${esc(tr(linked?'Linked to group':'Unlinked to group'))}</strong>
      </label>`;
    }).join('');
    if(!items.length){
      const message=group?'No matching menu items.':backendLoaded?'Create a modifier group first.'
        :backendLoading?'Loading modifier groups…':'Could not load modifier groups.';
      root.innerHTML='<div class="cc-empty-state">'+esc(tr(message))+'</div>';
    }
    $m('bulkModifierVisibleCount').textContent=items.length+' '+tr('visible');
    $m('bulkModifierSelectVisible').disabled=!items.length||bulkSaving;
    updateBulkCount();
  }

  function updateBulkCount(){
    const count=bulkSelection.size;
    $m('bulkModifierSelectedCount').textContent=count+' '+tr('selected');
    $m('bulkModifierClear').disabled=!count||bulkSaving;
    $m('applyBulkModifierAssign').disabled=!count||bulkSaving;
  }

  function bulkFeedback(message='',error=false){
    const feedback=$m('bulkModifierFeedback');
    feedback.hidden=!message;
    feedback.textContent=tr(message);
    feedback.classList.toggle('error',error);
  }

  function resetBulkAssignments(){
    backendLoaded=false;
    bulkSelection.clear();
    $m('bulkModifierGroupSelect').replaceChildren();
    $m('bulkModifierCategory').replaceChildren();
    $m('bulkModifierItemList').replaceChildren();
    $m('bulkModifierItemSearch').value='';
    $m('bulkModifierStatus').value='all';
    $m('bulkModifierAction').value='add';
    bulkFeedback();
  }

  async function applyBulkAssign(){
    if(bulkSaving||!backendLoaded||!bulkSelection.size||currentRole()!=='Admin')return;
    const raw=ensureSystem(),a=assignments(raw),groupId=$m('bulkModifierGroupSelect').value;
    const action=$m('bulkModifierAction').value,group=groups(raw).find(entry=>entry.id===groupId);
    if(!group)return;
    const selected=MENU.filter(item=>bulkSelection.has(item.sku));
    for(const {sku} of selected){
      const ids=new Set(Array.isArray(a[sku])?a[sku]:[]);
      if(action==='add')ids.add(groupId);
      if(action==='remove')ids.delete(groupId);
      a[sku]=action==='replace'?[groupId]:[...ids];
      delete raw[sku];
    }
    raw[ASSIGN_KEY]=a;
    bulkSaving=true;
    bulkFeedback();
    renderBulkAssignments();
    const token=liveToken;
    try{
      if(await persist(raw,'Bulk modifier assignment',`${group.nameEn||group.nameAr} · ${action} · ${selected.length} items`)){
        bulkSelection.clear();
        bulkFeedback('Modifier assignments saved.');
      }
    }catch(error){
      if(token===liveToken)bulkFeedback(error.message,true);
    }finally{
      bulkSaving=false;
      renderBulkAssignments();
    }
  }

  function normHeader(v){return String(v??'').trim().toLowerCase().replace(/[\s_\-\/()]+/g,'')}
  function boolCell(v,def=true){if(v===true||v===1)return true;if(v===false||v===0)return false;const x=String(v??'').trim().toLowerCase();if(!x)return def;return !['no','false','0','inactive','disabled','off'].includes(x)}
  function sheetRows(ws){if(!window.XLSX)throw new Error('Excel reader is still loading. Please wait a few seconds and try again.');return XLSX.utils.sheet_to_json(ws,{defval:'',raw:false})}
  function pickCol(row,names){const wanted=names.map(normHeader);for(const [k,v] of Object.entries(row||{}))if(wanted.includes(normHeader(k)))return v;return''}
  function buildImportPlan(wb,mode){
    const gws=wb.Sheets['Groups']||wb.Sheets['Modifier Groups']||wb.Sheets[wb.SheetNames.find(n=>/group/i.test(n))];
    const ows=wb.Sheets['Options']||wb.Sheets['Modifications']||wb.Sheets[wb.SheetNames.find(n=>/option|modification/i.test(n))];
    const aws=wb.Sheets['Assignments']||wb.Sheets[wb.SheetNames.find(n=>/assign/i.test(n))];
    if(!gws||!ows)throw new Error('Workbook must contain Groups and Options sheets.');
    const gr=sheetRows(gws),or=sheetRows(ows),ar=aws?sheetRows(aws):[];
    const errors=[],warnings=[];
    const importedGroups=[];const byCode=new Map();
    gr.forEach((r,i)=>{
      const code=String(pickCol(r,['Group Code','Code','Group ID'])).trim();const nameEn=String(pickCol(r,['Group Name EN','Name EN','English Name','Group Name'])).trim();const nameAr=String(pickCol(r,['Group Name AR','Name AR','Arabic Name'])).trim();
      if(!code){errors.push(`Groups row ${i+2}: Group Code is required.`);return}if(!nameEn){errors.push(`Groups row ${i+2}: Group Name EN is required.`);return}if(byCode.has(code)){errors.push(`Groups row ${i+2}: duplicate Group Code ${code}.`);return}
      const type=String(pickCol(r,['Choice Type','Selection Type','Type'])||'multi').trim().toLowerCase().startsWith('single')?'single':'multi';const required=boolCell(pickCol(r,['Required']),false);let min=Math.max(0,Number(pickCol(r,['Min Select','Minimum Selections','Min']))||0);let max=Math.max(1,Number(pickCol(r,['Max Select','Maximum Selections','Max']))||(type==='single'?1:99));if(required&&min<1)min=1;if(type==='single'){max=1;min=Math.min(min,1)}if(min>max)errors.push(`Groups row ${i+2}: Min Select cannot exceed Max Select.`);
      const g={id:code,nameEn,nameAr,type,required,minSelect:min,maxSelect:max,active:boolCell(pickCol(r,['Active','Status']),true),sort:Number(pickCol(r,['Sort Order','Sort','Position']))||i,options:[]};importedGroups.push(g);byCode.set(code,g);
    });
    const optionCodes=new Set();or.forEach((r,i)=>{
      const gc=String(pickCol(r,['Group Code','Group ID'])).trim(),code=String(pickCol(r,['Option Code','Modification Code','Code','Option ID'])).trim(),nameEn=String(pickCol(r,['Option Name EN','Modification Name EN','Name EN','English Name','Option Name'])).trim(),nameAr=String(pickCol(r,['Option Name AR','Modification Name AR','Name AR','Arabic Name'])).trim();
      if(!gc||!byCode.has(gc)){errors.push(`Options row ${i+2}: unknown Group Code ${gc||'(blank)'}.`);return}if(!code){errors.push(`Options row ${i+2}: Option Code is required.`);return}const key=gc+'|'+code;if(optionCodes.has(key)){errors.push(`Options row ${i+2}: duplicate Option Code ${code} in ${gc}.`);return}optionCodes.add(key);if(!nameEn){errors.push(`Options row ${i+2}: Option Name EN is required.`);return}
      const repeatable=boolCell(pickCol(r,['Repeatable','Allow Repeats','متكرر']),false);
      byCode.get(gc).options.push({id:code,nameEn,nameAr,price:Math.max(0,Number(String(pickCol(r,['Price IQD','Price','Additional Price'])).replace(/,/g,''))||0),repeatable,maxQuantity:repeatable?Math.max(2,Math.min(99,Number(pickCol(r,['Max Quantity','Maximum Quantity','الحد الأعلى']))||2)):1,active:boolCell(pickCol(r,['Active','Status']),true),sort:Number(pickCol(r,['Sort Order','Sort','Position']))||byCode.get(gc).options.length});
    });
    const importedAssignments={};ar.forEach((r,i)=>{const gc=String(pickCol(r,['Group Code','Group ID'])).trim(),sku=String(pickCol(r,['Item SKU','SKU','Item Code'])).trim();if(!gc&&!sku)return;if(!byCode.has(gc)){errors.push(`Assignments row ${i+2}: unknown Group Code ${gc||'(blank)'}.`);return}if(!(typeof MENU!=='undefined'?MENU:[]).some(x=>x.sku===sku)){errors.push(`Assignments row ${i+2}: unknown Item SKU ${sku||'(blank)'}.`);return}(importedAssignments[sku]??=[]).push(gc)});
    const raw=ensureSystem(),existing=clone(groups(raw)),existingA=clone(assignments(raw));let nextGroups,nextA;
    if(mode==='replace'){nextGroups=importedGroups;nextA={};for(const item of MENU)nextA[item.sku]=[];for(const [sku,ids] of Object.entries(importedAssignments))nextA[sku]=[...new Set(ids)];}
    else{
      nextGroups=existing;const idx=new Map(nextGroups.map((g,i)=>[g.id,i]));for(const ig of importedGroups){if(idx.has(ig.id)){if(mode==='add'){warnings.push(`Group ${ig.id} already exists and was skipped in Add Only mode.`);continue}nextGroups[idx.get(ig.id)]={...nextGroups[idx.get(ig.id)],...ig};}else{idx.set(ig.id,nextGroups.length);nextGroups.push(ig)}}
      nextA=existingA;for(const item of MENU)if(!Array.isArray(nextA[item.sku]))nextA[item.sku]=[];for(const [sku,ids] of Object.entries(importedAssignments))nextA[sku]=[...new Set([...(nextA[sku]||[]),...ids])];
    }
    return{mode,groups:nextGroups,assignments:nextA,importedGroups,importedAssignments,errors,warnings,groupRows:gr.length,optionRows:or.length,assignmentRows:ar.length};
  }
  let modifierImportPlan=null;
  function openModifierImport(){$m('modifierImportFile').value='';$m('modifierImportMode').value='merge';$m('modifierImportPreview').innerHTML='<div class="info-box">Choose the Excel workbook. Nothing changes until you review the preview and click IMPORT TO LIVE.</div>';$m('modifierImportMsg').textContent='';$m('applyModifierImport').disabled=true;modifierImportPlan=null;$m('modifierImportModal').classList.remove('hidden')}
  function closeModifierImport(){$m('modifierImportModal')?.classList.add('hidden');modifierImportPlan=null}
  async function readModifierImport(){const file=$m('modifierImportFile')?.files?.[0];if(!file)return;try{if(!window.XLSX)throw new Error('Excel reader is still loading. Please wait a few seconds and try again.');const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});modifierImportPlan=buildImportPlan(wb,$m('modifierImportMode').value);renderModifierImportPreview()}catch(e){modifierImportPlan=null;$m('applyModifierImport').disabled=true;$m('modifierImportMsg').textContent=e.message;$m('modifierImportPreview').innerHTML=''}}
  function renderModifierImportPreview(){const p=modifierImportPlan;if(!p)return;const assigned=Object.values(p.importedAssignments).reduce((n,a)=>n+a.length,0);$m('modifierImportPreview').innerHTML=`<div class="menu-import-stats"><div><b>${p.importedGroups.length}</b><span>Groups in File</span></div><div><b>${p.importedGroups.reduce((n,g)=>n+g.options.length,0)}</b><span>Options</span></div><div><b>${assigned}</b><span>Assignments</span></div><div><b>${p.errors.length}</b><span>Errors</span></div></div>${p.errors.length?`<div class="modifier-import-errors"><b>Fix these errors before importing:</b>${p.errors.map(x=>`<div>• ${esc(x)}</div>`).join('')}</div>`:''}${p.warnings.length?`<div class="modifier-import-warnings"><b>Warnings:</b>${p.warnings.map(x=>`<div>• ${esc(x)}</div>`).join('')}</div>`:''}<div class="modifier-import-groups">${p.importedGroups.slice(0,12).map(g=>`<div><b>${esc(g.id)} · ${esc(g.nameEn)}</b><span>${g.options.length} options · ${g.type==='single'?'Single':'Multiple'}${g.required?' · Required':''}</span></div>`).join('')}${p.importedGroups.length>12?`<small>+ ${p.importedGroups.length-12} more groups</small>`:''}</div>`;$m('applyModifierImport').disabled=!!p.errors.length;$m('modifierImportMsg').textContent=p.errors.length?'Import blocked until errors are fixed.':'Preview ready. No live changes yet.'}
  async function applyModifierImport(){const p=modifierImportPlan;if(!p||p.errors.length)return;const msg=p.mode==='replace'?'This will replace the entire shared modifier catalog and assignments in LIVE with the workbook. Continue?':`Import ${p.importedGroups.length} modifier groups to the LIVE shared catalog?`;if(!confirm(msg))return;const b=$m('applyModifierImport');b.disabled=true;b.textContent='IMPORTING...';try{const raw=ensureSystem();raw[GROUPS_KEY]=p.groups;raw[ASSIGN_KEY]=p.assignments;await persist(raw,'Modifier Excel import',`${p.importedGroups.length} groups · ${p.importedGroups.reduce((n,g)=>n+g.options.length,0)} options · ${p.mode}`);closeModifierImport();renderAdmin();alert('Modifier workbook imported successfully.')}catch(e){alert(e.message)}finally{b.disabled=false;b.textContent='IMPORT TO LIVE'}}
  function downloadModifierTemplate(){const a=document.createElement('a');a.href='City_Center_Modifier_Import_Template.xlsx';a.download='City_Center_Modifier_Import_Template.xlsx';document.body.appendChild(a);a.click();a.remove()}

  function removeItemRefsFromRaw(raw,sku){if(!raw||typeof raw!=='object')return raw;const a=raw[ASSIGN_KEY];if(a&&typeof a==='object')delete a[sku];delete raw[sku];return raw}

  function bind(){
    $m('newModifierGroupBtn')?.addEventListener('click',createGroup);
    $m('importModifierExcelBtn')?.addEventListener('click',openModifierImport);$m('downloadModifierTemplateBtn')?.addEventListener('click',downloadModifierTemplate);$m('refreshModifierCatalogBtn')?.addEventListener('click',()=>{clearEditorDirty();loadBackendCatalog(true).then(()=>renderAdmin(true))});
    $m('closeModifierImport')?.addEventListener('click',closeModifierImport);$m('cancelModifierImport')?.addEventListener('click',closeModifierImport);$m('modifierImportFile')?.addEventListener('change',readModifierImport);$m('modifierImportMode')?.addEventListener('change',()=>{if($m('modifierImportFile')?.files?.length)readModifierImport()});$m('applyModifierImport')?.addEventListener('click',applyModifierImport);
    $m('modifierGroupSearch')?.addEventListener('input',renderGroupList);
    $m('bulkModifierGroupSelect').addEventListener('change',()=>{
      bulkSelection.clear();
      bulkFeedback();
      renderBulkAssignList();
    });
    $m('retryModifierAssignments').addEventListener('click',openBulkAssignments);
    $m('bulkModifierItemSearch').addEventListener('input',()=>renderBulkAssignList());
    for(const id of ['bulkModifierCategory','bulkModifierStatus']){
      $m(id).addEventListener('change',()=>renderBulkAssignList());
    }
    $m('bulkModifierItemList').addEventListener('change',event=>{
      const input=event.target;
      if(!input.matches('[data-bulk-mod-sku]'))return;
      if(input.checked)bulkSelection.add(input.dataset.bulkModSku);
      else bulkSelection.delete(input.dataset.bulkModSku);
      input.closest('label').classList.toggle('selected',input.checked);
      updateBulkCount();
    });
    $m('bulkModifierSelectVisible').addEventListener('click',()=>{
      for(const item of bulkVisibleItems(ensureSystem()))bulkSelection.add(item.sku);
      renderBulkAssignList();
    });
    $m('bulkModifierClear').addEventListener('click',()=>{bulkSelection.clear();renderBulkAssignList();});
    $m('applyBulkModifierAssign').addEventListener('click',applyBulkAssign);
    $m('openModifierGroupsFromItem')?.addEventListener('click',()=>{$m('menuEditorModal')?.classList.add('hidden');document.querySelector('[data-atab="modifiers"]')?.click()});
  }

  window.CCModifierGroups={ensureSystem,resolveItemMods,renderAdmin,renderItemPicker,saveItemAssignments,migrateItemSku,removeItemRefs,removeItemRefsFromRaw,openBulkAssignments,resetBulkAssignments,loadBackendCatalog};
  bind();
})();
