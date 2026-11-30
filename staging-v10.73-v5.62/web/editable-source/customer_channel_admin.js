/* City Center STAGING — isolated Customer Web channel administration. */
(()=>{
  'use strict';
  const API='https://crtaidddnnybksaupidx.supabase.co/functions/v1/city-center-customer-admin-api';
  const state={data:null,loading:false,error:'',tab:'overview',menuSearch:'',modifierGroupId:''};
  let pendingLoad=null;
  let lastLoadedAt=0;
  let pricingEditor=null;
  let timeoutRequest=null;
  let timeoutRevision=null;
  const deliveryTabs=new Set(['delivery','branches','providers']);
  const embeddedHosts={menu:'menuOnlineCatalog',modifiers:'modifierOnlineCatalog'};
  const channelHosts=['customerChannelAdminRoot','deliveryChannelHost',...Object.values(embeddedHosts)];
  function root(){
    const host=embeddedHosts[state.tab]||(deliveryTabs.has(state.tab)?'deliveryChannelHost':'customerChannelAdminRoot');
    return document.getElementById(host);
  }
  const rootVisible=()=>{const el=root();return el&&!el.closest('.hidden')};
  const language=()=>window.CCI18N?.language||(localStorage.getItem('cc_ui_language')==='en'?'en':'ar');
  const isArabic=()=>language()==='ar';
  const L=(en,ar)=>isArabic()?ar:en;
  const esc=value=>String(value??'').replace(/[&<>'"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[ch]));
  const money=value=>Number(value||0).toLocaleString('en-US')+(isArabic()?' د.ع':' IQD');
  const yes=value=>value!==false;
  const checked=value=>yes(value)?'checked':'';
  const selected=(a,b)=>String(a??'')===String(b??'')?'selected':'';
  const validTabs=new Set(['overview','menu','modifiers','delivery','branches','providers','history']);
  async function request(action,method='GET',body=null,signal){
    if(typeof liveToken==='undefined'||!liveToken)throw new Error('Sign in again to manage Customer Web.');
    const form=body instanceof FormData;
    const headers={'Authorization':'Bearer '+liveToken};if(!form)headers['Content-Type']='application/json';
    const response=await fetch(`${API}/${action}`,{method,headers,signal,body:body==null?undefined:(form?body:JSON.stringify(body))});
    let payload={};try{payload=await response.json()}catch{payload={error:'Invalid server response'}}
    if(!response.ok)throw Object.assign(new Error(payload.error||`Request failed (${response.status})`),{details:payload,status:response.status});
    return payload;
  }

  const timeoutForm=document.getElementById('branchResponseTimeoutForm');
  const timeoutFields=timeoutForm?.querySelector('fieldset');
  const timeoutEnabled=document.getElementById('branchResponseTimeoutEnabled');
  const timeoutMinutes=document.getElementById('branchResponseTimeoutMinutes');
  const timeoutStatus=document.getElementById('branchResponseTimeoutStatus');
  const timeoutReload=document.getElementById('reloadBranchResponseTimeout');

  async function updateBranchResponseTimeout(settings=null){
    if(!timeoutForm||currentRole()!=='Admin'||!liveToken||timeoutRequest)return;
    const activeRequest={};
    timeoutRequest=activeRequest;
    const token=liveToken;
    const saving=Boolean(settings);
    timeoutFields.disabled=true;
    timeoutReload.hidden=true;
    timeoutStatus.textContent=saving?'Saving settings…':'Loading settings…';
    try{
      const result=await request('branch-response-timeout',saving?'POST':'GET',settings);
      if(timeoutRequest!==activeRequest||token!==liveToken)return;
      timeoutEnabled.checked=result.enabled;
      timeoutMinutes.value=result.waitMinutes;
      timeoutRevision=result.revision;
      timeoutStatus.textContent=saving?'Settings saved.':'';
    }catch(error){
      if(timeoutRequest!==activeRequest||token!==liveToken)return;
      const needsReload=!saving||error.status===409;
      if(needsReload)timeoutRevision=null;
      timeoutReload.hidden=!needsReload;
      timeoutStatus.textContent=error.status===409?'Settings changed. Reload to see the latest values.'
        :saving?'Could not save the timeout settings. Try again.':'Could not load the timeout settings.';
    }finally{
      if(timeoutRequest===activeRequest){
        timeoutRequest=null;
        timeoutFields.disabled=timeoutRevision===null;
      }
    }
  }
  timeoutForm?.addEventListener('submit',event=>{
    event.preventDefault();
    if(timeoutRevision===null||!timeoutForm.reportValidity())return;
    updateBranchResponseTimeout({enabled:timeoutEnabled.checked,waitMinutes:timeoutMinutes.valueAsNumber,revision:timeoutRevision});
  });
  timeoutReload?.addEventListener('click',()=>updateBranchResponseTimeout());

  function renderHomeStatus(){
    const status=document.getElementById('adminOrderingStatus');
    const draft=document.getElementById('adminStorefrontDraft');
    if(!status||!draft)return;
    const active=state.data?.settings?.active;
    const theme=state.data?.theme;
    const hasDraft=Boolean(theme?.draft_config&&theme.draft_updated_at
      &&(!theme.published_at||Date.parse(theme.draft_updated_at)>Date.parse(theme.published_at))
      &&JSON.stringify(theme.draft_config)!==JSON.stringify(theme.published_config));
    const variant=state.error?'unknown':active===true?'open':active===false?'paused':state.loading||!state.data?'loading':'unknown';
    const labels={
      open:L('Online Ordering open','الطلبات أونلاين متاحة'),
      paused:L('Online Ordering paused','الطلبات أونلاين متوقفة'),
      loading:L('Checking Online Ordering…','جارٍ التحقق من حالة الطلبات أونلاين…'),
      unknown:L('Online Ordering status unavailable','تعذر التحقق من حالة الطلبات أونلاين')
    };
    status.dataset.state=variant;
    status.textContent=labels[variant];
    draft.classList.toggle('hidden',!hasDraft||Boolean(state.error));
  }

  function load(force=false){
    if(pendingLoad)return pendingLoad;
    if(!force&&state.data)return Promise.resolve();
    state.loading=true;state.error='';renderShell();renderHomeStatus();
    const attempt=request('bootstrap')
      .then(data=>{
        if(pendingLoad!==attempt)return;
        state.data=data;lastLoadedAt=Date.now();
        if(!state.modifierGroupId)state.modifierGroupId=data.modifierGroups?.find(x=>x.is_active)?.id||data.modifierGroups?.[0]?.id||'';
      })
      .catch(error=>{if(pendingLoad===attempt)state.error=error?.message||String(error)})
      .finally(()=>{
        if(pendingLoad!==attempt)return;
        pendingLoad=null;state.loading=false;renderShell();renderHomeStatus();
      });
    pendingLoad=attempt;
    return attempt;
  }

  function localizedName(record,fallback=''){return isArabic()?(record?.name_ar||record?.name_en||fallback):(record?.name_en||record?.name_ar||fallback)}
  function onlinePriceCell(item){
    if(!item.base_sku)return `<input data-field="price" type="number" min="0" step="any" value="${Number(item.price)}" aria-label="${L('Online-only price','سعر الصنف للطلبات أونلاين فقط')}">`;
    const source=item.price_override==null?L('Shared base price','السعر الأساسي المشترك'):L('Online price override','سعر خاص للطلبات أونلاين');
    return `<div class="cc-channel-price-link"><b>${money(item.price)}</b><small>${source}</small><button type="button" class="cc-btn cc-btn-quiet" data-cc-edit-pricing="${esc(item.base_sku)}">${L('Edit item pricing','تعديل سعر الصنف')}</button></div>`;
  }

  function updatePricingPreview(){
    const panel=document.getElementById('menuOnlinePricing');
    const form=panel?.querySelector('form');
    if(!form)return;
    const override=field(form,'override'),onlinePrice=field(form,'overridePrice'),base=document.getElementById('editItemPrice');
    const shown=override.checked?onlinePrice:base;
    form.querySelector('[data-pricing-override-row]').hidden=!override.checked;
    onlinePrice.disabled=!override.checked;
    form.querySelector('[data-pricing-effective]').textContent=field(form,'active').checked
      ? shown.value.trim()&&shown.checkValidity()?money(shown.valueAsNumber):'—'
      : L('Hidden online','مخفي عن الطلبات أونلاين');
  }

  async function openItemPricing(sku){
    if(currentRole()!=='Admin')return;
    const panel=document.getElementById('menuOnlinePricing');
    if(!panel)return;
    const editor={sku};
    pricingEditor=editor;
    panel.classList.toggle('hidden',!sku);
    if(!sku){panel.replaceChildren();return}
    panel.textContent=L('Loading online pricing…','جارٍ تحميل سعر الطلبات أونلاين…');
    let item;
    try{
      ({item}=await request('item-pricing?sku='+encodeURIComponent(sku)));
    }catch{
      if(pricingEditor===editor)panel.textContent=L('Could not load online pricing. Reopen the item to retry.','تعذر تحميل سعر الطلبات أونلاين. افتح الصنف مجدداً للمحاولة.');
      return;
    }
    if(pricingEditor!==editor)return;
    if(!item){panel.textContent=L('To list this item online, add the same SKU under Menu & Prices → Online catalog.','لعرض هذا الصنف أونلاين، أضف رمز الصنف نفسه في القائمة والأسعار ← قائمة الطلبات أونلاين.');return}
    panel.innerHTML=`<h3>${L('Online Ordering','الطلبات أونلاين')}</h3>
      <form class="cc-menu-online-pricing-form">
        <label class="cc-editor-field"><span>${L('Online English name','الاسم الإنجليزي على الموقع')}</span><input data-field="nameEn" value="${esc(item.name_en)}" maxlength="200" required></label>
        <label class="cc-editor-field"><span>${L('Online Arabic name','الاسم العربي على الموقع')}</span><input data-field="nameAr" value="${esc(item.name_ar)}" dir="rtl" lang="ar" maxlength="200" required></label>
        <label class="cc-channel-check"><input data-field="active" type="checkbox" ${checked(item.is_active)}> <span>${L('Show item online','عرض الصنف أونلاين')}</span></label>
        <label class="cc-channel-check"><input data-field="override" type="checkbox" ${item.price_override==null?'':'checked'}> <span>${L('Set a different price online','تحديد سعر مختلف للطلبات أونلاين')}</span></label>
        <label class="cc-editor-field" data-pricing-override-row><span>${L('Online price (IQD)','سعر الطلبات أونلاين (د.ع)')}</span><input data-field="overridePrice" type="number" step="any" min="0" value="${Number(item.price_override??item.price)}" required></label>
        <div class="cc-menu-online-pricing-summary"><span>${L('Online price preview','معاينة سعر الطلبات أونلاين')}</span><output data-pricing-effective aria-live="polite"></output></div>
        <div class="cc-menu-online-pricing-actions">
          <button type="button" class="secondary" data-pricing-photos>${L('Edit storefront photos','تعديل صور الموقع')}</button>
          <button type="submit" class="cc-btn cc-btn-primary">${L('Save Online Ordering','حفظ إعدادات الطلبات أونلاين')}</button>
        </div>
        <p class="cc-channel-message" role="status"></p>
      </form>`;
    const form=panel.querySelector('form');
    form.querySelector('[data-pricing-photos]').onclick=()=>openStorefrontEditor();
    form.addEventListener('input',updatePricingPreview);
    form.onsubmit=async event=>{
      event.preventDefault();
      const status=form.querySelector('[role="status"]'),submit=form.querySelector('button[type="submit"]');
      submit.disabled=true;status.textContent='';
      try{
        const saved=await request('item-pricing','POST',{
          id:item.id,updatedAt:item.updated_at,nameEn:value(form,'nameEn'),nameAr:value(form,'nameAr'),
          active:value(form,'active'),priceOverride:value(form,'override')?field(form,'overridePrice').valueAsNumber:null
        });
        if(pricingEditor!==editor)return;
        item=saved.item;
        if(state.data?.items){
          state.data.items=state.data.items.map(row=>row.id===item.id?item:row);
          renderShell();
        }
        status.textContent=L('Online settings saved.','تم حفظ إعدادات الطلبات أونلاين.');
      }catch(error){
        if(pricingEditor===editor)status.textContent=window.CCI18N?.t?.(error.message)||error.message;
      }finally{submit.disabled=false}
    };
    updatePricingPreview();
  }
  function branchName(id,fallback){const branch=state.data?.branches?.find(x=>String(x.branch_id||x.id)===String(id));return localizedName(branch,branch?.legacy_name||fallback||(isArabic()?'فرع غير معروف':'Unknown branch'))}
  function providerName(id){const provider=state.data?.providers?.find(x=>String(x.id)===String(id));return localizedName(provider,isArabic()?'لا توجد شركة توصيل':'No provider')}
  function categoryName(id){const category=state.data?.categories?.find(x=>String(x.id)===String(id));return localizedName(category,isArabic()?'غير مصنف':'Uncategorized')}
  function branchOptions(value,blank=false){return `${blank?'<option value="">— None —</option>':''}${(state.data?.branches||[]).map(x=>`<option value="${esc(x.branch_id||x.id)}" ${selected(x.branch_id||x.id,value)}>${esc(localizedName(x,x.legacy_name))}</option>`).join('')}`}
  function providerOptions(value,blank=true){return `${blank?'<option value="">— Default / none —</option>':''}${(state.data?.providers||[]).map(x=>`<option value="${esc(x.id)}" ${selected(x.id,value)}>${esc(localizedName(x))}${x.active===false?' (disabled)':''}</option>`).join('')}`}
  function categoryOptions(value,blank=true){return `${blank?'<option value="">— Uncategorized —</option>':''}${(state.data?.categories||[]).map(x=>`<option value="${esc(x.id)}" ${selected(x.id,value)}>${esc(localizedName(x))}${x.is_active===false?' (hidden)':''}</option>`).join('')}`}
  function summary(){const d=state.data;return `<div class="cc-channel-summary">
    <div><b>${d.items?.filter(x=>x.is_active).length||0}</b><span>Active Products</span></div>
    <div><b>${d.areas?.filter(x=>x.active).length||0}</b><span>Delivery Areas</span></div>
    <div><b>${d.branches?.filter(x=>x.active).length||0}</b><span>Enabled Branches</span></div>
    <div><b>${d.providers?.filter(x=>x.active).length||0}</b><span>Providers</span></div>
  </div>`}

  function overview(){const s=state.data.settings||{};return `<div class="cc-channel-panel-grid">
    <section class="cc-channel-card"><div class="cc-channel-card-head"><div><span class="cc-channel-kicker">CHANNEL SETTINGS</span><h2>Customer Web Rules</h2></div><span class="cc-channel-status ${s.active?'on':'off'}">${s.active?'ACTIVE':'PAUSED'}</span></div>
      <div class="cc-channel-form two-col">
        <label><span>English Name</span><input id="ccChannelNameEn" value="${esc(s.name_en||'Customer Web')}"></label>
        <label><span>Arabic Name</span><input id="ccChannelNameAr" value="${esc(s.name_ar||'')}"></label>
        <label class="cc-channel-check"><input id="ccChannelActive" type="checkbox" ${checked(s.active)}><span>Channel accepting customer orders</span></label>
        <label class="cc-channel-check"><input id="ccChannelSchedule" type="checkbox" ${checked(s.allow_scheduled_orders)}><span>Allow scheduled delivery</span></label>
        <label class="cc-channel-check"><input id="ccChannelPhysicalAvail" type="checkbox" ${checked(s.inherit_physical_item_availability)}><span>Also respect physical branch sold-out status</span></label>
      </div><div class="cc-channel-card-actions"><span class="cc-channel-help">These settings apply only to Customer Web.</span><button class="cc-btn cc-btn-primary" data-cc-save-settings>Save Customer Settings</button></div>
    </section>
    <section class="cc-channel-card cc-channel-explainer"><span class="cc-channel-kicker">ISOLATION</span><h2>Call Center remains unchanged</h2><div class="cc-channel-flow"><span>Call Center Configuration</span><i>separate</i><span>Customer Web Configuration</span></div><p>Products, prices, areas, fees, ETA, providers and enabled branches on this page are stored independently. Orders still enter the shared branch order pipeline.</p></section>
  </div>`}

  function categoriesBlock(){return `<section class="cc-channel-card"><div class="cc-channel-card-head"><div><span class="cc-channel-kicker">CUSTOMER CATEGORIES</span><h2>Categories</h2></div></div>
    <div class="cc-channel-inline-create"><input id="ccNewCategoryEn" placeholder="New category name"><input id="ccNewCategoryAr" placeholder="Arabic name"><button class="cc-btn cc-btn-primary" data-cc-add-category>+ Add</button></div>
    <div class="cc-channel-compact-list">${(state.data.categories||[]).map(category=>`<div class="cc-channel-compact-row" data-cc-category-row="${esc(category.id)}"><input data-field="nameEn" value="${esc(category.name_en)}"><input data-field="nameAr" value="${esc(category.name_ar||'')}" placeholder="Arabic"><label><input data-field="active" type="checkbox" ${checked(category.is_active)}> Visible</label><button class="cc-btn cc-btn-quiet" data-cc-save-category="${esc(category.id)}">Save</button></div>`).join('')}</div>
  </section>`}

  function menu(){const query=state.menuSearch.trim().toLowerCase();const items=(state.data.items||[]).filter(item=>!query||[item.sku,item.name_en,item.name_ar,categoryName(item.category_id)].join(' ').toLowerCase().includes(query));return `${categoriesBlock()}<section class="cc-channel-card"><div class="cc-channel-card-head"><div><span class="cc-channel-kicker">CUSTOMER CATALOG</span><h2>Products & Prices</h2></div><span>${items.length} products</span></div>
    <div class="cc-channel-inline-create cc-channel-new-item"><input id="ccNewItemSku" placeholder="SKU"><input id="ccNewItemName" placeholder="English product name"><input id="ccNewItemNameAr" placeholder="Arabic product name"><select id="ccNewItemCategory">${categoryOptions('',true)}</select><input id="ccNewItemPrice" type="number" min="0" step="any" placeholder="Online-only price"><button class="cc-btn cc-btn-primary" data-cc-add-item>+ Add Product</button></div>
    <div class="cc-channel-toolbar"><input id="ccChannelMenuSearch" value="${esc(state.menuSearch)}" placeholder="Search customer product, SKU or category..."><span>Linked items use the shared price unless you set an online override. Enter a price here for online-only items.</span></div>
    <div class="cc-channel-table cc-channel-menu-table"><div class="cc-channel-table-head"><span>Product</span><span>Category</span><span>Customer Price</span><span>Status</span><span></span></div>
      ${items.map(item=>`<div class="cc-channel-table-row" data-cc-item-row="${esc(item.id)}"><div><b>${esc(item.sku)}</b><input data-field="nameEn" value="${esc(item.name_en)}"><input data-field="nameAr" value="${esc(item.name_ar||'')}" placeholder="Arabic name"></div><select data-field="categoryId">${categoryOptions(item.category_id,true)}</select>${onlinePriceCell(item)}<label class="cc-channel-check"><input data-field="active" type="checkbox" ${checked(item.is_active)}><span>${item.is_active?'Visible':'Hidden'}</span></label><button class="cc-btn cc-btn-quiet" data-cc-save-item="${esc(item.id)}">Save</button></div>`).join('')||'<div class="cc-channel-empty">No products match the search.</div>'}
    </div></section>`}

  function inheritedModifierSummary(group,options){
    const summary=group.min_select===group.max_select
      ? L('Choose exactly '+group.max_select,'اختر '+group.max_select+' بالضبط')
      : L('Choose '+group.min_select+' to '+group.max_select,'اختر من '+group.min_select+' إلى '+group.max_select);
    return `<div class="cc-channel-toolbar"><strong>${summary}</strong><button type="button" class="cc-btn cc-btn-quiet" data-cc-open-shared-modifiers>${L('Open shared Modifiers','فتح الإضافات المشتركة')}</button></div>
      <div class="cc-channel-table cc-channel-option-table"><div class="cc-channel-table-head"><span>${L('Option','الخيار')}</span><span>${L('English','الإنجليزية')}</span><span>${L('Extra Price','السعر الإضافي')}</span><span>${L('Maximum per option','الحد لكل خيار')}</span><span>${L('Status','الحالة')}</span></div>
      ${options.map(option=>`<div class="cc-channel-table-row"><span>${esc(option.name_ar||option.name_en)}</span><span>${esc(option.name_en)}</span><span>${money(option.price_delta)}</span><span>${Number(option.max_quantity||1)}</span><span>${option.is_active?L('Active','نشط'):L('Hidden','مخفي')}</span></div>`).join('')}</div>`;
  }

  function modifiers(){
    const groups=state.data.modifierGroups||[];
    const current=groups.find(group=>String(group.id)===String(state.modifierGroupId))||groups[0];
    if(current)state.modifierGroupId=current.id;
    const options=(state.data.modifierOptions||[]).filter(option=>String(option.group_id)===String(current?.id));
    const groupedOptions=[
      [L('Shared rules','القواعد المشتركة'),groups.filter(group=>group.uses_shared_rules)],
      [L('Online-only groups','مجموعات الطلبات أونلاين فقط'),groups.filter(group=>!group.uses_shared_rules)],
    ].filter(([,entries])=>entries.length).map(([label,entries])=>{
      const groupOptions=entries.map(group=>{
        const item=state.data.items?.find(row=>String(row.id)===String(group.item_id));
        return `<option value="${esc(group.id)}" ${selected(group.id,current.id)}>${esc(localizedName(group))} — ${esc(localizedName(item,L('Product','المنتج')))}</option>`;
      }).join('');
      return `<optgroup label="${esc(label)}">${groupOptions}</optgroup>`;
    }).join('');
    return `<section class="cc-channel-card"><div class="cc-channel-card-head"><h2>Modifier Groups & Extra Prices</h2></div>
    ${current?`<div class="cc-channel-toolbar"><select id="ccModifierGroupSelect" aria-label="Modifier group">${groupedOptions}</select><span>${current.uses_shared_rules?L('Uses shared limits, repeat quantities, and prices.','يستخدم حدود الاختيار والكميات والأسعار المشتركة.'):L('Online-only modifier group','مجموعة إضافات للطلبات أونلاين فقط')}</span></div>
    ${current.uses_shared_rules?inheritedModifierSummary(current,options):`<div class="cc-channel-group-editor" data-cc-group-row="${esc(current.id)}"><input data-field="nameEn" value="${esc(current.name_en)}"><input data-field="nameAr" value="${esc(current.name_ar||'')}" placeholder="Arabic group name"><select data-field="selectionType"><option value="single" ${selected(current.selection_type,'single')}>Single choice</option><option value="multi" ${selected(current.selection_type,'multi')}>Multiple choice</option></select><input data-field="minSelect" aria-label="Minimum Selections" type="number" min="0" value="${Number(current.min_select||0)}"><input data-field="maxSelect" aria-label="Maximum Selections" type="number" min="0" value="${Number(current.max_select||0)}"><label class="cc-channel-check"><input data-field="active" type="checkbox" ${checked(current.is_active)}><span>Active</span></label><button class="cc-btn cc-btn-quiet" data-cc-save-group="${esc(current.id)}">Save Group</button></div>
    <div class="cc-channel-table cc-channel-option-table"><div class="cc-channel-table-head"><span>Option</span><span>Arabic</span><span>Extra Price</span><span>Status</span><span></span></div>${options.map(option=>`<div class="cc-channel-table-row" data-cc-option-row="${esc(option.id)}"><input data-field="nameEn" value="${esc(option.name_en)}"><input data-field="nameAr" value="${esc(option.name_ar||'')}" placeholder="Arabic"><input data-field="priceDelta" aria-label="Extra Price" type="number" step="250" value="${Number(option.price_delta||0)}"><label class="cc-channel-check"><input data-field="active" type="checkbox" ${checked(option.is_active)}><span>${option.is_active?'Active':'Hidden'}</span></label><button class="cc-btn cc-btn-quiet" data-cc-save-option="${esc(option.id)}">Save</button></div>`).join('')||'<div class="cc-channel-empty">No options in this group.</div>'}</div>`}`:'<div class="cc-channel-empty">No modifier groups configured.</div>'}
  </section>`}

  function recordField(label,control){return `<label class="cc-channel-record-field"><span>${esc(label)}</span>${control}</label>`}
  function delivery(){
    const areas=state.data.areas||[];
    const existing=new Set(areas.map(area=>area.source_route_id));
    const available=(state.data.sharedDeliveryRoutes||[]).filter(area=>!existing.has(area.id));
    const inherits=L('From Shared Areas & Map','من المناطق المشتركة والخريطة');
    return `<section class="cc-channel-card"><div class="cc-channel-card-head"><div><h2>${L('Online Delivery Areas','مناطق التوصيل أونلاين')}</h2><p>${L('Set the online display names, delivery provider, minimum order, and visibility.','حدد أسماء العرض وشركة التوصيل والحد الأدنى وحالة الظهور أونلاين.')}</p></div></div>
    <div class="cc-channel-toolbar"><label for="ccChannelMinOrder">${L('Default Minimum Order','الحد الأدنى الافتراضي للطلب')}</label>
      <input id="ccChannelMinOrder" type="number" min="0" step="250" value="${Number(state.data.settings?.default_min_order||0)}">
      <button class="cc-btn cc-btn-quiet" data-cc-save-delivery-minimum>${L('Save Minimum','حفظ الحد الأدنى')}</button>
    </div>
    ${available.length?`<div class="cc-channel-inline-create delivery-new-online-area">
      <select id="ccNewAreaSource" aria-label="${L('Shared delivery area','منطقة التوصيل المشتركة')}"><option value="">${L('Select a shared area','اختر منطقة مشتركة')}</option>${available.map(area=>`<option value="${esc(area.id)}">${esc(area.area)}</option>`).join('')}</select>
      <input id="ccNewAreaNameEn" placeholder="${L('English display name','اسم العرض بالإنجليزية')}"><input id="ccNewAreaNameAr" placeholder="${L('Arabic display name','اسم العرض بالعربية')}"><select id="ccNewAreaProvider">${providerOptions('',true)}</select><button class="cc-btn cc-btn-primary" data-cc-add-area>${L('Add to Online Ordering','إضافة للطلبات أونلاين')}</button>
    </div>`:''}
    <div class="cc-channel-records">
    ${areas.map(area=>{
      const linked=Boolean(area.source_route_id);
      return `<article class="cc-channel-record" data-cc-area-row="${esc(area.id)}">
        <header><h3>${esc(localizedName(area,area.area))}</h3>${linked?`<span class="cc-badge brand" title="${inherits}">${L('Primary Branch','الفرع الرئيسي')} · ${esc(branchName(area.primary_branch_id))}</span>`:''}</header>
        <div class="cc-channel-record-grid">
          ${recordField(L('Routing key','مفتاح التوجيه'),`<input data-field="area" dir="ltr" value="${esc(area.area)}" ${linked?'readonly':''}>`)}
          ${recordField(L('English display name','اسم العرض بالإنجليزية'),`<input data-field="nameEn" dir="ltr" value="${esc(area.name_en||area.area)}">`)}
          ${recordField(L('Arabic display name','اسم العرض بالعربية'),`<input data-field="nameAr" dir="rtl" value="${esc(area.name_ar||'')}">`)}
          ${linked?'':recordField(L('Primary Branch','الفرع الرئيسي'),`<select data-field="primaryBranchId">${branchOptions(area.primary_branch_id,false)}</select>`)}
          ${recordField(L('Provider','شركة التوصيل'),`<select data-field="providerId">${providerOptions(area.provider_id,true)}</select>`)}
          ${recordField(L('Delivery fee (IQD)','أجرة التوصيل (د.ع)'),`<input data-field="deliveryFee" type="number" min="0" step="250" value="${Number(area.delivery_fee||0)}" ${linked?`readonly title="${inherits}"`:''}>`)}
          ${recordField(L('ETA (minutes)','الوقت المتوقع بالدقائق'),`<input data-field="baseEtaMinutes" type="number" min="1" value="${Number(area.base_eta_minutes||45)}" ${linked?`readonly title="${inherits}"`:''}>`)}
          ${recordField(L('Minimum order','الحد الأدنى للطلب'),`<input data-field="minimumOrder" type="number" min="0" step="250" value="${Number(area.minimum_order||0)}">`)}
          <label class="cc-channel-check"><input data-field="active" type="checkbox" ${checked(area.online_enabled??area.active)}><span>${area.active?L('Visible','ظاهرة'):L('Hidden','مخفية')}</span></label>
        </div>
        <footer><button class="cc-btn cc-btn-primary" data-cc-save-area="${esc(area.id)}">Save</button></footer>
      </article>`;
    }).join('')}</div></section>`;
  }

  function branches(){return `<section class="cc-channel-card"><div class="cc-channel-card-head"><div><span class="cc-channel-kicker">CUSTOMER BRANCHES</span><h2>Branch Access & Timing</h2></div><span>Physical operational safety still applies</span></div>
    <div class="cc-channel-records">${(state.data.branches||[]).map(branch=>`<article class="cc-channel-record" data-cc-branch-row="${esc(branch.branch_id||branch.id)}">
      <header><h3>${esc(localizedName(branch,branch.legacy_name))}</h3></header>
      <div class="cc-channel-record-grid">
        ${recordField(L('English branch name','اسم الفرع بالإنجليزية'),`<input data-field="nameEn" dir="ltr" value="${esc(branch.name_en||branch.legacy_name)}">`)}
        ${recordField(L('Arabic branch name','اسم الفرع بالعربية'),`<input data-field="nameAr" dir="rtl" value="${esc(branch.name_ar||'')}">`)}
        ${recordField(L('Provider','شركة التوصيل'),`<select data-field="providerId">${providerOptions(branch.provider_id,true)}</select>`)}
        <label class="cc-channel-check"><input data-field="active" type="checkbox" ${checked(branch.active)}><span>Enabled on Customer Web</span></label>
        <fieldset><legend>${L('Services','الخدمات')}</legend><label class="cc-channel-check"><input data-field="deliveryEnabled" type="checkbox" ${checked(branch.delivery_enabled)}><span>Delivery</span></label><label class="cc-channel-check"><input data-field="pickupEnabled" type="checkbox" ${checked(branch.pickup_enabled)}><span>Pickup</span></label></fieldset>
        ${recordField(L('Pickup ETA (minutes)','وقت الاستلام المتوقع بالدقائق'),`<input data-field="pickupEtaMinutes" type="number" min="1" value="${Number(branch.pickup_eta_minutes||30)}">`)}
        ${recordField(L('Extra delay (minutes)','التأخير الإضافي بالدقائق'),`<input data-field="extraDelayMinutes" type="number" min="0" value="${Number(branch.extra_delay_minutes||0)}">`)}
        <label class="cc-channel-check"><input data-field="acceptingOrders" type="checkbox" ${checked(branch.accepting_orders)}><span>Accepting</span></label>
      </div>
      <footer><button class="cc-btn cc-btn-primary" data-cc-save-branch="${esc(branch.branch_id||branch.id)}">Save</button></footer>
    </article>`).join('')}</div>
  </section>`}

  function providers(){return `<section class="cc-channel-card"><div class="cc-channel-card-head"><div><span class="cc-channel-kicker">DELIVERY PROVIDERS</span><h2>Customer Delivery Providers</h2></div></div>
    <div class="cc-channel-inline-create cc-channel-new-provider"><input id="ccNewProviderCode" placeholder="provider_code"><input id="ccNewProviderName" placeholder="Provider name"><input id="ccNewProviderNameAr" placeholder="Arabic name"><select id="ccNewProviderType"><option value="in_house">In-house</option><option value="third_party">Third party</option><option value="pickup">Pickup</option></select><input id="ccNewProviderBuffer" type="number" min="0" value="0" placeholder="ETA buffer"><button class="cc-btn cc-btn-primary" data-cc-add-provider>+ Add Provider</button></div>
    <div class="cc-channel-records">${(state.data.providers||[]).map(provider=>`<article class="cc-channel-record" data-cc-provider-row="${esc(provider.id)}">
      <header><h3>${esc(localizedName(provider,provider.code))}</h3><code dir="ltr">${esc(provider.code)}</code></header>
      <div class="cc-channel-record-grid">
        ${recordField(L('English provider name','اسم شركة التوصيل بالإنجليزية'),`<input data-field="nameEn" dir="ltr" value="${esc(provider.name_en)}">`)}
        ${recordField(L('Arabic provider name','اسم شركة التوصيل بالعربية'),`<input data-field="nameAr" dir="rtl" value="${esc(provider.name_ar||'')}">`)}
        ${recordField(L('Type','النوع'),`<select data-field="providerType"><option value="in_house" ${selected(provider.provider_type,'in_house')}>In-house</option><option value="third_party" ${selected(provider.provider_type,'third_party')}>Third party</option><option value="pickup" ${selected(provider.provider_type,'pickup')}>Pickup</option></select>`)}
        ${recordField(L('ETA buffer (minutes)','الوقت الإضافي بالدقائق'),`<input data-field="etaBufferMinutes" type="number" min="0" value="${Number(provider.eta_buffer_minutes||0)}">`)}
        <label class="cc-channel-check"><input data-field="active" type="checkbox" ${checked(provider.active)}><span>${provider.active?'Active':'Disabled'}</span></label>
      </div>
      <footer><button class="cc-btn cc-btn-primary" data-cc-save-provider="${esc(provider.id)}">Save</button></footer>
    </article>`).join('')}</div>
  </section>`}

  function auditLabel(value){const key=String(value||'').toLowerCase().replace(/[._-]+/g,' ');const ar={create:'إنشاء',created:'إنشاء',update:'تحديث',updated:'تحديث',delete:'حذف',deleted:'حذف',upload:'رفع',settings:'الإعدادات','home card':'بطاقة الصفحة الرئيسية',provider:'شركة التوصيل',category:'التصنيف',item:'المنتج','modifier group':'مجموعة الإضافات','modifier option':'خيار الإضافة',branch:'الفرع',area:'المنطقة'};return isArabic()?(ar[key]||key):String(value||'')}
  function history(){return `<section class="cc-channel-card"><div class="cc-channel-card-head"><div><span class="cc-channel-kicker">AUDIT</span><h2>Customer Web Changes</h2></div><span>Latest 100 changes</span></div><div class="cc-channel-history">${(state.data.audit||[]).map(entry=>`<div><time>${esc(new Date(entry.created_at).toLocaleString(isArabic()?'ar-IQ':'en-US'))}</time><b>${esc(entry.actor_label)}</b><span>${esc(auditLabel(entry.action))} ${esc(auditLabel(entry.resource_type))}</span><code>${esc(entry.resource_id||'')}</code></div>`).join('')||'<div class="cc-channel-empty">No customer-channel changes yet.</div>'}</div></section>`}

  function content(){return state.tab==='overview'?overview():state.tab==='menu'?menu():state.tab==='modifiers'?modifiers():state.tab==='delivery'?delivery():state.tab==='branches'?branches():state.tab==='providers'?providers():history()}

  function renderPageHeading(){const headings={overview:[L('Ordering Rules','قواعد الطلب'),L('Customer Web channel rules and separation.','قواعد وإعدادات موقع الزبون المستقلة.')],branches:[L('Branches','الفروع'),L('Customer Web branch access, services and timing.','فروع وخدمات وأوقات موقع الزبون.')],delivery:[L('Delivery Areas','مناطق التوصيل'),L('Customer Web areas, fees, providers and delivery times.','مناطق ورسوم وشركات وأوقات توصيل موقع الزبون.')],menu:[L('Menu & Prices','القائمة والأسعار'),L('Customer Web products, categories and prices.','منتجات وتصنيفات وأسعار موقع الزبون.')],modifiers:[L('Modifiers','الإضافات'),L('Customer Web choices, extras and additional prices.','خيارات وإضافات وأسعار موقع الزبون.')],history:[L('Online settings history','سجل إعدادات الطلبات أونلاين'),L('Customer Web configuration change history.','سجل تغييرات إعدادات موقع الزبون.')],providers:[L('Providers','شركات التوصيل'),L('Customer Web delivery providers and timing buffers.','شركات التوصيل والوقت الإضافي لموقع الزبون.')]};const current=headings[state.tab]||headings.overview;const title=document.getElementById('customerChannelPageTitle'),description=document.getElementById('customerChannelPageDescription');if(title)title.textContent=current[0];if(description)description.textContent=current[1]}
  function renderShell(){
    const el=root();
    if(!rootVisible())return;
    for(const hostId of channelHosts){
      const host=document.getElementById(hostId);
      if(host&&host!==el)host.replaceChildren();
    }
    const embedded=Boolean(embeddedHosts[state.tab]);
    if(!embedded&&!deliveryTabs.has(state.tab)){
      renderPageHeading();
      document.getElementById('customerChannelRefresh').onclick=()=>load(true);
    }
    if(state.loading&&!state.data){
      el.innerHTML='<div class="cc-channel-loading">Loading independent Customer Web configuration…</div>';
      return;
    }
    if(state.error&&!state.data){
      el.innerHTML=`<div class="cc-channel-error"><b>Could not load Customer Web settings</b><span>${esc(state.error)}</span><button class="cc-btn cc-btn-primary" data-cc-retry>Retry</button></div>`;
      el.querySelector('[data-cc-retry]').onclick=()=>load(true);
      return;
    }
    if(!state.data){el.innerHTML='';return}
    el.innerHTML=`${embedded?'':summary()}<div id="ccChannelMessage" class="cc-channel-message"></div>${content()}`;
    bind();
  }
  function field(row,name){return row.querySelector(`[data-field="${name}"]`)}
  function value(row,name){const el=field(row,name);return el?.type==='checkbox'?el.checked:el?.value}
  function message(textValue,error=false){const el=document.getElementById('ccChannelMessage');if(!el)return;el.textContent=textValue;el.className='cc-channel-message '+(error?'error':'success');if(textValue)setTimeout(()=>{if(el.textContent===textValue)el.textContent=''},4500)}
  async function save(action,payload,button){const old=button?.textContent;if(button){button.disabled=true;button.textContent=L('Saving…','جارٍ الحفظ…')}try{await request(action,'POST',payload);message(L('Customer Web configuration saved.','تم حفظ إعدادات موقع الزبون.'));state.data=null;await load(true)}catch(error){message(error?.message||String(error),true);if(button){button.disabled=false;button.textContent=old}}}
  function bind(){const el=root();if(!el)return;
    const search=el.querySelector('#ccChannelMenuSearch');if(search)search.oninput=event=>{state.menuSearch=event.target.value;renderShell();const next=root().querySelector('#ccChannelMenuSearch');next?.focus();next?.setSelectionRange(state.menuSearch.length,state.menuSearch.length)};
    el.querySelectorAll('[data-cc-edit-pricing]').forEach(button=>button.onclick=()=>openMenuEditor(button.dataset.ccEditPricing));
    const sharedLink=el.querySelector('[data-cc-open-shared-modifiers]');
    if(sharedLink)sharedLink.onclick=()=>{
      setModifierSettingsView('shared');
      document.querySelector('[data-modifier-view="shared"]')?.focus();
    };
    el.querySelector('[data-cc-save-delivery-minimum]')?.addEventListener('click',event=>save('delivery-minimum',{
      defaultMinOrder:el.querySelector('#ccChannelMinOrder').value,updatedAt:state.data.settings?.updated_at
    },event.currentTarget));
    const groupSelect=el.querySelector('#ccModifierGroupSelect');
    if(groupSelect)groupSelect.onchange=()=>{
      state.modifierGroupId=groupSelect.value;
      renderShell();
      root().querySelector('#ccModifierGroupSelect')?.focus();
    };
    el.querySelector('[data-cc-save-settings]')?.addEventListener('click',event=>save('settings',{nameEn:document.getElementById('ccChannelNameEn').value,nameAr:document.getElementById('ccChannelNameAr').value,active:document.getElementById('ccChannelActive').checked,allowScheduledOrders:document.getElementById('ccChannelSchedule').checked,inheritPhysicalAvailability:document.getElementById('ccChannelPhysicalAvail').checked},event.currentTarget));
    el.querySelector('[data-cc-add-category]')?.addEventListener('click',event=>save('category',{nameEn:document.getElementById('ccNewCategoryEn').value,nameAr:document.getElementById('ccNewCategoryAr').value,active:true},event.currentTarget));
    el.querySelectorAll('[data-cc-save-category]').forEach(button=>button.onclick=()=>{const row=button.closest('[data-cc-category-row]'),category=state.data.categories.find(x=>String(x.id)===button.dataset.ccSaveCategory);save('category',{id:category.id,nameEn:value(row,'nameEn'),nameAr:value(row,'nameAr'),code:category.code,legacyName:category.legacy_name,descriptionEn:category.description_en,descriptionAr:category.description_ar,imageUrl:category.image_url,sortOrder:category.sort_order,active:value(row,'active')},button)});
    el.querySelector('[data-cc-add-item]')?.addEventListener('click',event=>save('item',{sku:document.getElementById('ccNewItemSku').value,nameEn:document.getElementById('ccNewItemName').value,nameAr:document.getElementById('ccNewItemNameAr').value,categoryId:document.getElementById('ccNewItemCategory').value,price:document.getElementById('ccNewItemPrice').value,active:true},event.currentTarget));
    el.querySelectorAll('[data-cc-save-item]').forEach(button=>button.onclick=()=>{const row=button.closest('[data-cc-item-row]'),item=state.data.items.find(x=>String(x.id)===button.dataset.ccSaveItem);save('item',{id:item.id,sku:item.sku,nameEn:value(row,'nameEn'),nameAr:value(row,'nameAr'),categoryId:value(row,'categoryId'),updatedAt:item.updated_at,price:item.base_sku?undefined:value(row,'price'),descriptionEn:item.description_en,descriptionAr:item.description_ar,imageUrl:item.image_url,allowItemNotes:item.allow_item_notes,sortOrder:item.sort_order,active:value(row,'active')},button)});
    el.querySelectorAll('[data-cc-save-group]').forEach(button=>button.onclick=()=>{const row=button.closest('[data-cc-group-row]'),group=state.data.modifierGroups.find(x=>String(x.id)===button.dataset.ccSaveGroup);save('modifier-group',{id:group.id,itemId:group.item_id,nameEn:value(row,'nameEn'),nameAr:value(row,'nameAr'),selectionType:value(row,'selectionType'),required:group.required,minSelect:value(row,'minSelect'),maxSelect:value(row,'maxSelect'),sortOrder:group.sort_order,active:value(row,'active')},button)});
    el.querySelectorAll('[data-cc-save-option]').forEach(button=>button.onclick=()=>{const row=button.closest('[data-cc-option-row]'),option=state.data.modifierOptions.find(x=>String(x.id)===button.dataset.ccSaveOption);save('modifier-option',{id:option.id,groupId:option.group_id,nameEn:value(row,'nameEn'),nameAr:value(row,'nameAr'),priceDelta:value(row,'priceDelta'),sortOrder:option.sort_order,active:value(row,'active')},button)});
    el.querySelector('[data-cc-add-area]')?.addEventListener('click',event=>{
      const sourceRouteId=el.querySelector('#ccNewAreaSource').value;
      if(!sourceRouteId){message(L('Select a shared area.','اختر منطقة مشتركة.'),true);return;}
      save('area',{sourceRouteId,nameEn:el.querySelector('#ccNewAreaNameEn').value,nameAr:el.querySelector('#ccNewAreaNameAr').value,providerId:el.querySelector('#ccNewAreaProvider').value,active:true},event.currentTarget);
    });
    el.querySelectorAll('[data-cc-save-area]').forEach(button=>button.onclick=()=>{const row=button.closest('[data-cc-area-row]'),area=state.data.areas.find(x=>String(x.id)===button.dataset.ccSaveArea);save('area',{id:area.id,updatedAt:area.updated_at,area:value(row,'area'),nameEn:value(row,'nameEn'),nameAr:value(row,'nameAr'),city:area.city,primaryBranchId:value(row,'primaryBranchId'),providerId:value(row,'providerId'),deliveryFee:value(row,'deliveryFee'),baseEtaMinutes:value(row,'baseEtaMinutes'),minimumOrder:value(row,'minimumOrder'),backupMode:area.backup_mode,active:value(row,'active')},button)});
    el.querySelectorAll('[data-cc-save-branch]').forEach(button=>button.onclick=()=>{const row=button.closest('[data-cc-branch-row]');save('branch',{branchId:button.dataset.ccSaveBranch,nameEn:value(row,'nameEn'),nameAr:value(row,'nameAr'),providerId:value(row,'providerId'),active:value(row,'active'),deliveryEnabled:value(row,'deliveryEnabled'),pickupEnabled:value(row,'pickupEnabled'),acceptingOrders:value(row,'acceptingOrders'),pickupEtaMinutes:value(row,'pickupEtaMinutes'),extraDelayMinutes:value(row,'extraDelayMinutes')},button)});
    el.querySelector('[data-cc-add-provider]')?.addEventListener('click',event=>save('provider',{code:document.getElementById('ccNewProviderCode').value,nameEn:document.getElementById('ccNewProviderName').value,nameAr:document.getElementById('ccNewProviderNameAr').value,providerType:document.getElementById('ccNewProviderType').value,etaBufferMinutes:document.getElementById('ccNewProviderBuffer').value,active:true},event.currentTarget));
    el.querySelectorAll('[data-cc-save-provider]').forEach(button=>button.onclick=()=>{const row=button.closest('[data-cc-provider-row]'),provider=state.data.providers.find(x=>String(x.id)===button.dataset.ccSaveProvider);save('provider',{id:provider.id,code:provider.code,nameEn:value(row,'nameEn'),nameAr:value(row,'nameAr'),providerType:value(row,'providerType'),etaBufferMinutes:value(row,'etaBufferMinutes'),contactLabel:provider.contact_label,active:value(row,'active')},button)});
  }

  window.CCCustomerChannelAdmin={
    render(){if(typeof currentRole==='function'&&currentRole()!=='Admin')return;load(!lastLoadedAt).then(()=>renderShell())},
    openItemPricing,
    loadDeliveryBoundary(areaKey){return request('delivery-boundary?areaKey='+encodeURIComponent(areaKey))},
    saveDeliveryBoundary(body){return request('delivery-boundary','POST',body)},
    checkDeliveryBoundary(body){return request('delivery-boundary-check','POST',body,AbortSignal.timeout(8000))},
    async previewDeliveryBoundaryRoute(body){
      const result=await request('delivery-boundary-route','POST',body,AbortSignal.timeout(8000));
      return result.status==='available' ? {...result,branch:branchName(result.branchId,result.branch),
        primaryBranch:branchName(result.primaryBranchId,result.primaryBranch)} : result;
    },
    publishDeliveryBoundary(body){return request('delivery-boundary-publication','POST',body)},
    loadBranchResponseTimeout(){return updateBranchResponseTimeout()},
    invalidateCatalog(){
      lastLoadedAt=0;
      if(rootVisible())load(true);
    },
    renderHome(){
      if(currentRole()!=='Admin')return;
      renderHomeStatus();
      return load(Date.now()-lastLoadedAt>30000);
    },
    clearSession(){
      pendingLoad=null;lastLoadedAt=0;
      pricingEditor=null;
      timeoutRequest=null;timeoutRevision=null;
      if(timeoutForm){
        timeoutForm.reset();timeoutFields.disabled=true;
        timeoutReload.hidden=true;timeoutStatus.textContent='';
      }
      Object.assign(state,{data:null,loading:false,error:'',tab:'overview',menuSearch:'',modifierGroupId:''});
      for(const hostId of channelHosts)document.getElementById(hostId)?.replaceChildren();
      renderHomeStatus();
    },
    refresh(){return load(true)},
    setTab(tab){if(tab==='home'||tab==='design')tab='overview';if(!validTabs.has(tab))return;state.tab=tab;renderShell()},
    getTab(){return state.tab}
  };

  document.getElementById('editItemPrice')?.addEventListener('input',updatePricingPreview);
  document.addEventListener('cc:languagechange',()=>{if(state.data)renderShell();renderHomeStatus()});
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&currentRole()==='Admin'&&!document.getElementById('adminHome')?.classList.contains('hidden')){
      load(true);
    }
  });
})();
