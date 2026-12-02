/* City Center STAGING — isolated Customer Web channel administration. */
(()=>{
  'use strict';
  const API='https://crtaidddnnybksaupidx.supabase.co/functions/v1/city-center-customer-admin-api';
  const state={data:null,loading:false,error:'',tab:'overview',modifierGroupId:''};
  let pendingLoad=null;
  let lastLoadedAt=0;
  let timeoutRequest=null;
  let timeoutRevision=null;
  const deliveryTabs=new Set(['providers']);
  const embeddedHosts={modifiers:'modifierOnlineCatalog'};
  const channelHosts=['customerChannelAdminRoot','deliveryChannelHost','deliveryMinimumHost',...Object.values(embeddedHosts)];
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
  const validTabs=new Set(['overview','menu','modifiers','providers','history']);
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
        if(state.tab==='menu')renderAdminPos();
        document.dispatchEvent(new Event('cc:delivery-settings-loaded'));
      });
    pendingLoad=attempt;
    return attempt;
  }

  function localizedName(record,fallback=''){return isArabic()?(record?.name_ar||record?.name_en||fallback):(record?.name_en||record?.name_ar||fallback)}
  function branchName(id,fallback){const branch=state.data?.branches?.find(x=>String(x.branch_id||x.id)===String(id));return localizedName(branch,branch?.legacy_name||fallback||(isArabic()?'فرع غير معروف':'Unknown branch'))}
  function providerName(id){const provider=state.data?.providers?.find(x=>String(x.id)===String(id));return localizedName(provider,isArabic()?'لا توجد شركة توصيل':'No provider')}
  function branchOptions(value,blank=false){return `${blank?'<option value="">— None —</option>':''}${(state.data?.branches||[]).map(x=>`<option value="${esc(x.branch_id||x.id)}" ${selected(x.branch_id||x.id,value)}>${esc(localizedName(x,x.legacy_name))}</option>`).join('')}`}
  function providerOptions(value,blank=true){return `${blank?'<option value="">— Default / none —</option>':''}${(state.data?.providers||[]).map(x=>`<option value="${esc(x.id)}" ${selected(x.id,value)}>${esc(localizedName(x))}${x.active===false?' (disabled)':''}</option>`).join('')}`}
  function summary(){const d=state.data;return `<div class="cc-channel-summary">
    <div><b>${d.items?.filter(x=>x.is_active).length||0}</b><span>Active Products</span></div>
    <div><b>${d.areas?.filter(x=>x.active).length||0}</b><span>Delivery Areas</span></div>
    <div><b>${d.branches?.filter(x=>x.active).length||0}</b><span>Enabled Branches</span></div>
    <div><b>${d.providers?.filter(x=>x.active).length||0}</b><span>Providers</span></div>
  </div>`}

  function orderingRuleSwitch(id,title,description,enabled,detail=''){
    return `<div class="cc-ordering-rule">
      <label class="cc-switch-row">
        <input id="${id}" type="checkbox" role="switch" aria-labelledby="${id}Label" aria-describedby="${id}Description" ${enabled?'checked':''}>
        <span><strong id="${id}Label">${title}</strong><small id="${id}Description">${description}</small></span>
      </label>
      ${detail}
    </div>`;
  }
  function orderingStatusLabel(active){
    return active?L('Ordering is open','الطلبات مفتوحة'):L('Ordering is paused','الطلبات متوقفة');
  }
  function overview(){
    const settings=state.data.settings||{};
    const active=Boolean(settings.active);
    return `<form class="cc-channel-card" id="ccOnlineOrderingRulesForm">
      <fieldset>
        <div class="cc-ordering-rules-list">
          ${orderingRuleSwitch('ccChannelActive',L('Accept website orders','استقبال طلبات الموقع'),
            L('Let customers place new orders on the website.','يتيح للزبائن إرسال طلبات جديدة من الموقع.'),active,
            `<span id="ccOrderingRulesStatus" class="cc-channel-status ${active?'on':'off'}" aria-live="polite">${orderingStatusLabel(active)}</span>
             <small class="cc-ordering-rule-draft" hidden>${L('This change takes effect after saving.','يُطبّق هذا التغيير بعد الحفظ.')}</small>`)}
          ${orderingRuleSwitch('ccChannelSchedule',L('Allow delivery at a later time','السماح بالتوصيل لوقت لاحق'),
            L('Let customers schedule a delivery when ordering.','يتيح للزبون تحديد موعد للتوصيل عند الطلب.'),yes(settings.allow_scheduled_orders))}
          ${orderingRuleSwitch('ccChannelPhysicalAvail',L('Use the branch’s sold-out status','مراعاة نفاد الأصناف في الفرع'),
            L('Use the branch’s availability when checking if a menu item can be ordered online.','تُراعى حالة توفر الصنف في الفرع عند التحقق من إمكانية طلبه من الموقع.'),yes(settings.inherit_physical_item_availability))}
        </div>
        <section class="cc-ordering-channel-name" aria-labelledby="ccOrderingChannelNameTitle">
          <h2 id="ccOrderingChannelNameTitle">${L('Ordering channel name','اسم قناة الطلبات')}</h2>
          <div class="cc-channel-form two-col">
            ${recordField(L('Arabic name','الاسم العربي'),`<input id="ccChannelNameAr" dir="rtl" maxlength="120" value="${esc(settings.name_ar)}">`)}
            ${recordField(L('English name','الاسم الإنجليزي'),`<input id="ccChannelNameEn" dir="ltr" maxlength="120" value="${esc(settings.name_en||'Customer Web')}">`)}
          </div>
        </section>
        <div class="cc-channel-card-actions"><button class="cc-btn cc-btn-primary" type="submit">${L('Save Changes','حفظ التغييرات')}</button></div>
      </fieldset>
      <p class="cc-ordering-rule-feedback" role="status"></p>
    </form>`;
  }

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
  const operationalHosts = ['branchWebsiteSettings', 'areaWebsiteSettings'];
  const branchKey = branch => String(branch.branch_id || branch.id);
  const onlineBranch = name => state.data?.branches?.find(branch => branch.legacy_name === name);
  const linkedArea = id => state.data?.areas?.find(area => area.shared_area_key === id);
  const websiteArea = id => state.data?.areas?.find(area => area.id === id);
  const extraWebsiteAreas = activeRouteIds => (state.data?.areas || []).filter(area => !activeRouteIds.has(area.shared_area_key));
  const translation = (en, ar) => esc(L(en, ar));
  function onlineSwitch(name, en, ar, enabled) {
    return `<label class="cc-switch-row">
      <span>${translation(en, ar)}</span>
      <span class="cc-website-switch">
        <input data-field="${name}" type="checkbox" role="switch" ${enabled ? 'checked' : ''}>
        <span class="cc-website-switch-label" aria-hidden="true"><span class="cc-switch-on">${L('Enabled','مفعّل')}</span><span class="cc-switch-off">${L('Off','متوقف')}</span></span>
      </span>
    </label>`;
  }
  function websiteFields(body, buttonLabel = L('Save Website Settings', 'حفظ إعدادات الموقع')) {
    return `<form><fieldset class="cc-online-fields"><div class="cc-channel-record-grid">${body}</div>
      <footer class="cc-channel-card-actions"><button class="cc-btn cc-btn-primary" type="submit">${buttonLabel}</button></footer></fieldset>
      <p class="cc-website-record-message helper" role="status"></p></form>`;
  }
  function branchHasOnlineDeliveryAreas(branch) {
    const id=branchKey(branch);
    const online=(state.data.areas||[]).filter(area=>area.active);
    return online.some(area=>String(area.primary_branch_id)===id)
      || (state.data.backups||[]).some(backup=>backup.active!==false&&String(backup.branch_id)===id&&online.some(area=>area.id===backup.area_id));
  }
  function branchWebsiteFields(branch) {
    const status=!branch.active?'hidden':branch.accepting_orders?'accepting':'paused';
    const options=[
      ['accepting',L('Accepting orders','يستقبل الطلبات')],
      ['paused',L('Temporarily paused','متوقف مؤقتاً')],
      ['hidden',L('Hidden from website','مخفي من الموقع')],
    ];
    const statusOptions=options.map(([key,label])=>`<option value="${key}" ${selected(key,status)}>${label}</option>`).join('');
    const warning=branchHasOnlineDeliveryAreas(branch)?'':`<div class="cc-website-delivery-warning">
      <span>${L('This branch has no active website delivery areas.','لا توجد مناطق توصيل مفعّلة على الموقع لهذا الفرع.')}</span>
      <button class="cc-btn cc-btn-quiet" type="button" data-open-delivery-areas>${L('Open Delivery','فتح صفحة التوصيل')}</button>
    </div>`;
    return websiteFields(`
      <div class="cc-website-branch-services">
        ${recordField(L('Website Status','حالة الفرع على الموقع'),`<select data-field="websiteStatus">${statusOptions}</select>`)}
        <div class="cc-website-delivery-service">${onlineSwitch('deliveryEnabled','Website Delivery','التوصيل من الموقع',branch.delivery_enabled)}${warning}</div>
        ${onlineSwitch('pickupEnabled','Pickup','الاستلام من الفرع',branch.pickup_enabled)}
      </div>
      ${recordField(L('English branch name','اسم الفرع بالإنجليزية'),`<input data-field="nameEn" dir="ltr" required value="${esc(branch.name_en||branch.legacy_name)}">`)}
      ${recordField(L('Arabic branch name','اسم الفرع بالعربية'),`<input data-field="nameAr" dir="rtl" required value="${esc(branch.name_ar||'')}">`)}
      ${recordField(L('Public branch support number','رقم الفرع للاتصال من تتبّع الطلب'),`<input data-field="supportPhone" type="tel" dir="ltr" maxlength="32" value="${esc(branch.support_phone||'')}">`)}
      ${recordField(L('Provider','شركة التوصيل'),`<select data-field="providerId">${providerOptions(branch.provider_id)}</select>`)}
      <div class="cc-website-pickup-estimate">
        ${recordField(L('Base Pickup Time (minutes)','وقت الاستلام الأساسي بالدقائق'),`<input data-field="pickupEtaMinutes" type="number" min="1" max="1440" required value="${Number(branch.pickup_eta_minutes||30)}">`)}
        <p class="helper" data-pickup-estimate>${L('Estimated pickup time with current delay','وقت الاستلام المتوقع مع التأخير الحالي')} <b></b> ${L('min','دقيقة')}</p>
      </div>
    `);
  }
  function updateBranchPickupEstimate(form,branch) {
    if(!form||!branch)return;
    const base=field(form,'pickupEtaMinutes');
    const preview=form.querySelector('[data-pickup-estimate]');
    if(!base||!preview)return;
    preview.hidden=!base.validity.valid||!field(form,'pickupEnabled').checked;
    if(!preview.hidden)preview.querySelector('b').textContent=base.valueAsNumber+branchDelayMinutes(branch.legacy_name)+Number(branch.extra_delay_minutes||0);
  }
  function areaWebsiteFields(area, route) {
    const existing = Boolean(area);
    const onlineOnly = existing && !area.source_route_id;
    const defaults = area || {};
    const inherited = route ? `<p class="helper">${L('The website uses this delivery area’s routing, fee, and ETA.','يستخدم موقع الطلبات توجيه المنطقة ورسومها ووقتها المتوقع.')}</p>`
      : existing && area.source_route_id ? `<p class="helper">${L('This shared route is inactive. The area stays hidden until the shared route is active.','مسار المنطقة متوقف. تبقى المنطقة مخفية حتى تفعيل المسار.')}</p>` : '';
    return inherited + websiteFields(`
      ${onlineSwitch('active','Visible on Customer Web','إظهار المنطقة في موقع الطلبات',existing ? (area.online_enabled ?? area.active) : true)}
      ${onlineOnly ? recordField(L('Routing key','مفتاح التوجيه'),`<input data-field="area" value="${esc(area.area)}" required>`) : ''}
      ${recordField(L('English display name','اسم العرض بالإنجليزية'),`<input data-field="nameEn" dir="ltr" required value="${esc(defaults.name_en || route?.area || area?.area)}">`)}
      ${recordField(L('Arabic display name','اسم العرض بالعربية'),`<input data-field="nameAr" dir="rtl" required value="${esc(defaults.name_ar || (route && /[\u0600-\u06FF]/.test(route.area) ? route.area : ''))}">`)}
      ${recordField(L('Provider','شركة التوصيل'),`<select data-field="providerId">${providerOptions(defaults.provider_id)}</select>`)}
      ${recordField(L('Minimum order','الحد الأدنى للطلب (د.ع)'),`<input data-field="minimumOrder" type="number" min="0" required value="${Number(defaults.minimum_order||0)}">`)}
      ${onlineOnly ? recordField(L('Primary Branch','الفرع الأساسي'),`<select data-field="primaryBranchId">${branchOptions(area.primary_branch_id)}</select>`) : ''}
      ${onlineOnly ? recordField(L('Delivery fee (IQD)','أجرة التوصيل (د.ع)'),`<input data-field="deliveryFee" type="number" min="0" required value="${Number(area.delivery_fee||0)}">`) : ''}
      ${onlineOnly ? recordField(L('ETA (minutes)','الوقت المتوقع بالدقائق'),`<input data-field="baseEtaMinutes" type="number" min="1" max="1440" required value="${Number(area.base_eta_minutes||45)}">`) : ''}
    `, existing ? undefined : L('Add to Online Ordering','إضافة إلى موقع الطلبات'));
  }

  function operationalSection(hostId, action, key, route = null) {
    const host = document.getElementById(hostId);
    if (!host || currentRole() !== 'Admin' || !key) {
      host?.replaceChildren();
      if (host) delete host.dataset.settingsKey;
      return;
    }
    if (host.dataset.settingsKey === key && host.dataset.settingsAction === action
      && (host.querySelector('fieldset')?.disabled || host.dataset.dirty === 'true')) {
      if(action==='branch')updateBranchPickupEstimate(host.querySelector('form'),onlineBranch(key));
      return;
    }
    host.dataset.settingsKey = key;
    host.dataset.settingsAction = action;
    delete host.dataset.dirty;
    const record = action === 'branch' ? onlineBranch(key) : route ? linkedArea(key) : websiteArea(key);
    const sourceRoutes = route && !record ? (state.data?.sharedDeliveryRoutes || []).filter(entry => entry.area === route.area) : [];
    const sourceRoute = sourceRoutes.length === 1 ? sourceRoutes[0] : null;
    let body;
    if (state.error || !state.data) {
      body = state.error
        ? `<p class="helper">${L('Could not load website settings.','تعذّر تحميل إعدادات الموقع.')}</p><button class="cc-btn cc-btn-quiet" type="button" data-retry-website>${L('Retry','إعادة المحاولة')}</button>`
        : `<p class="helper" role="status">${L('Loading website settings…','جارٍ تحميل إعدادات الموقع…')}</p>`;
    } else if (action === 'branch' && record) {
      body = branchWebsiteFields(record);
    } else if (action === 'area' && (record || sourceRoute)) {
      body = areaWebsiteFields(record,route);
    } else {
      body = `<p class="helper">${action === 'branch'
        ? L('This branch has no website configuration.','لا توجد إعدادات للموقع لهذا الفرع.')
        : L('The shared route must be synced before website settings can be edited.','يجب مزامنة مسار المنطقة أولاً لتعديل إعدادات الموقع.')}</p>`;
    }
    host.innerHTML = `<section class="cc-channel-card"><div class="cc-channel-card-head"><h3>${L('Website Orders','طلبات الموقع')}</h3></div>${body}</section>`;
    host.querySelector('[data-retry-website]')?.addEventListener('click', () => load(true));
    if (!state.data && !state.error) void load();
    const form = host.querySelector('form');
    if (!form) return;
    if(action==='branch'){
      updateBranchPickupEstimate(form,record);
      form.querySelector('[data-open-delivery-areas]')?.addEventListener('click',()=>{
        activateAdminTab('areas');
        const filter=document.getElementById('areaManagementBranchFilter');
        const search=document.getElementById('areaManagementSearch');
        if(filter)filter.value='';
        if(search)search.value='';
        renderAreaRoutes();
        search?.focus();
      });
    }
    form.addEventListener('input', event => {
      host.dataset.dirty = 'true';
      if(action==='branch'){
        if(event.target.dataset.field==='supportPhone')event.target.removeAttribute('aria-invalid');
        updateBranchPickupEstimate(form,record);
        form.querySelector('.cc-website-record-message').textContent=L('Unsaved changes.','تغييرات غير محفوظة.');
      }
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const shared = Boolean(route || record?.source_route_id);
      const fields = action === 'branch'
        ? ['deliveryEnabled','pickupEnabled','nameEn','nameAr','supportPhone','providerId','pickupEtaMinutes']
        : ['active','nameEn','nameAr','providerId','minimumOrder',...(shared ? [] : ['area','primaryBranchId','deliveryFee','baseEtaMinutes'])];
      const values = Object.fromEntries(fields.map(name => [name,value(form,name)]));
      const statusValue = action==='branch'?value(form,'websiteStatus'):null;
      const payload = action === 'branch' ? {branchId:branchKey(record),active:statusValue!=='hidden',acceptingOrders:statusValue==='accepting',...values}
        : shared ? {id:record?.id,updatedAt:record?.updated_at,sourceRouteId:sourceRoute?.id,...values}
          : {id:record.id,city:record.city,backupMode:record.backup_mode,...values};
      const status = form.querySelector('[role="status"]');
      const fieldset = form.querySelector('fieldset');
      if (fieldset.disabled) return;
      fieldset.disabled = true;
      status.textContent = L('Saving…','جارٍ الحفظ…');
      const token = liveToken;
      try {
        const result = await request(action,'POST',payload);
        if (!result[action]) throw new Error('Missing settings response.');
        await pendingLoad;
        if (liveToken !== token) return;
        if (action === 'branch') {
          state.data.branches = state.data.branches.map(branch => branchKey(branch) === payload.branchId ? {...branch,...result.branch} : branch);
        } else {
          const saved = result.area;
          state.data.areas = state.data.areas.filter(area => area.id !== saved.id).concat(saved);
        }
        if (form.isConnected) {
          fieldset.disabled = false;
          delete host.dataset.dirty;
          operationalSection(hostId,action,key,route);
          const updatedStatus = host.querySelector('form [role="status"]');
          if (updatedStatus) updatedStatus.textContent = L('Website settings saved.','تم حفظ إعدادات الموقع.');
          host.querySelector('button[type="submit"]')?.focus({preventScroll:true});
        }
        document.dispatchEvent(new Event('cc:delivery-list-changed'));
      } catch (error) {
        if (action === 'branch' && error.details?.code === 'invalid_branch_phone') {
          status.textContent = L('Enter a branch phone number with 7 to 15 digits.','أدخل رقم هاتف للفرع من 7 إلى 15 رقماً.');
          field(form,'supportPhone')?.setAttribute('aria-invalid','true');
        } else status.textContent = error.status === 409
          ? L('Settings changed elsewhere. Reopen this area to review the latest settings.','تغيرت الإعدادات. أعد فتح المنطقة لمراجعة الإعدادات الحديثة.')
          : L('Could not save website settings. Your changes are still here.','تعذّر حفظ إعدادات الموقع. تبقى تغييراتك في الصفحة.');
        if (error.status === 409) void load(true);
      } finally {
        fieldset.disabled = false;
      }
    });
  }

  function minimumLabel(amount){
    return Number(amount) ? money(amount) : L('No minimum order','بدون حد أدنى');
  }
  function defaultMinimumOrder(settings){
    const amount=Number(settings?.default_min_order||0);
    return `<section class="cc-channel-card" aria-labelledby="ccDeliveryMinimumTitle">
      <h2 id="ccDeliveryMinimumTitle">${L('Minimum Order','الحد الأدنى للطلب')}</h2>
      <p class="cc-delivery-helper">${L('Default minimum for orders placed on the customer website.','الحد الأدنى الافتراضي لطلبات موقع الزبائن.')}</p>
      <p class="cc-delivery-current"><bdi id="ccDeliveryMinimumValue">${minimumLabel(amount)}</bdi></p>
      <form id="ccDeliveryMinimumForm" data-revision="${esc(settings?.updated_at)}">
        <fieldset class="cc-delivery-fields">
          <div class="cc-delivery-controls">
            ${recordField(L('Minimum order (IQD)','الحد الأدنى (د.ع)'),`<input id="ccChannelMinOrder" name="minimum" type="number" min="0" step="any" required value="${amount}">`)}
            <button class="cc-btn cc-btn-primary" type="submit">${L('Save Minimum','حفظ الحد الأدنى')}</button>
          </div>
        </fieldset>
        <p class="cc-delivery-helper" role="status"></p>
      </form>
    </section>`;
  }

  function providerTypes(){
    return {in_house:L('In-house','توصيل داخلي'),third_party:L('Third party','شركة خارجية'),pickup:L('Pickup','استلام من الفرع')};
  }
  function providerEditor(formId,provider){
    const options=Object.entries(providerTypes()).map(([type,label])=>`<option value="${type}" ${selected(type,provider?.provider_type)}>${label}</option>`).join('');
    return `<form id="${esc(formId)}" class="cc-provider-editor" hidden>
      <fieldset class="cc-delivery-fields">
        <div class="cc-channel-record-grid">
          ${recordField(L('Company code','رمز شركة التوصيل'),`<input data-field="code" dir="ltr" maxlength="40" value="${esc(provider?.code)}" ${provider?'readonly':'required'}>`)}
          ${recordField(L('English name','اسم الشركة بالإنجليزية'),`<input data-field="nameEn" dir="ltr" maxlength="120" required value="${esc(provider?.name_en)}">`)}
          ${recordField(L('Arabic name','اسم الشركة بالعربية'),`<input data-field="nameAr" dir="rtl" maxlength="120" required value="${esc(provider?.name_ar)}">`)}
          ${recordField(L('Type','النوع'),`<select data-field="providerType">${options}</select>`)}
          ${recordField(L('Company-specific extra time (minutes)','وقت إضافي خاص بشركة التوصيل (بالدقائق)'),`<input data-field="etaBufferMinutes" type="number" min="0" max="1440" required value="${Number(provider?.eta_buffer_minutes||0)}">`)}
          ${provider?`<label class="cc-delivery-toggle"><input data-field="active" type="checkbox" ${checked(provider.active)}><span>${L('Active','فعّالة')}</span></label>`:''}
        </div>
        <div class="cc-delivery-controls">
          <button class="cc-btn cc-btn-primary" type="submit">${provider?L('Save','حفظ'):L('Add Company','إضافة شركة')}</button>
          <button class="cc-btn cc-btn-quiet" type="button" data-cc-cancel-provider>${L('Cancel','إلغاء')}</button>
        </div>
      </fieldset>
      <p class="cc-delivery-helper" role="status"></p>
    </form>`;
  }
  function providerRow(provider){
    const formId='ccProviderEditor-'+provider.id;
    const active=yes(provider.active);
    return `<article class="cc-provider-row" data-cc-provider-row="${esc(provider.id)}">
      <div class="cc-provider-summary">
        <div class="cc-provider-name">
          <h3>${esc(localizedName(provider,provider.code))}</h3>
          <span>${providerTypes()[provider.provider_type]||L('Unknown type','نوع غير معروف')}</span>
        </div>
        <span class="cc-provider-status" data-active="${active}">${active?L('Active','فعّالة'):L('Inactive','متوقفة')}</span>
        <button class="cc-btn cc-btn-quiet" type="button" aria-controls="${esc(formId)}" aria-expanded="false">${L('Edit','تعديل')}</button>
      </div>
      ${providerEditor(formId,provider)}
    </article>`;
  }
  function providers(){
    const rows=state.data.providers||[];
    return `<section class="cc-channel-card" aria-labelledby="ccDeliveryProvidersTitle">
      <div class="cc-provider-header">
        <h2 id="ccDeliveryProvidersTitle">${L('Delivery Companies','شركات التوصيل')}</h2>
        <button class="cc-btn cc-btn-primary" type="button" aria-controls="ccNewProviderEditor" aria-expanded="false">${L('Add Company','إضافة شركة')}</button>
      </div>
      ${providerEditor('ccNewProviderEditor',null)}
      <p id="ccDeliveryProviderStatus" class="cc-delivery-helper" role="status"></p>
      <div class="cc-provider-list">${rows.map(providerRow).join('')}</div>
      <p class="cc-delivery-helper" data-cc-empty-providers ${rows.length?'hidden':''}>${L('No delivery companies have been added.','لم تُضف أي شركة توصيل بعد.')}</p>
    </section>`;
  }

  function auditLabel(value){const key=String(value||'').toLowerCase().replace(/[._-]+/g,' ');const ar={create:'إنشاء',created:'إنشاء',update:'تحديث',updated:'تحديث',delete:'حذف',deleted:'حذف',upload:'رفع',settings:'الإعدادات','home card':'بطاقة الصفحة الرئيسية',provider:'شركة التوصيل',category:'التصنيف',item:'المنتج','modifier group':'مجموعة الإضافات','modifier option':'خيار الإضافة',branch:'الفرع',area:'المنطقة'};return isArabic()?(ar[key]||key):String(value||'')}
  function history(){return `<section class="cc-channel-card"><div class="cc-channel-card-head"><div><span class="cc-channel-kicker">AUDIT</span><h2>Customer Web Changes</h2></div><span>Latest 100 changes</span></div><div class="cc-channel-history">${(state.data.audit||[]).map(entry=>`<div><time>${esc(new Date(entry.created_at).toLocaleString(isArabic()?'ar-IQ':'en-US'))}</time><b>${esc(entry.actor_label)}</b><span>${esc(auditLabel(entry.action))} ${esc(auditLabel(entry.resource_type))}</span><code>${esc(entry.resource_id||'')}</code></div>`).join('')||'<div class="cc-channel-empty">No customer-channel changes yet.</div>'}</div></section>`}

  function content(){return state.tab==='overview'?overview():state.tab==='modifiers'?modifiers():history()}

  function renderPageHeading(){
    const isHistory=state.tab==='history';
    document.getElementById('customerChannelPageTitle').textContent=isHistory
      ? L('Online settings history','سجل إعدادات الطلبات أونلاين')
      : L('Online Ordering Rules','قواعد الطلب أونلاين');
    const description=document.getElementById('customerChannelPageDescription');
    description.hidden=!isHistory;
    description.textContent=isHistory?L('Customer Web configuration change history.','سجل تغييرات إعدادات موقع الزبون.'):'';
    document.getElementById('customerChannelIsolationBadge').classList.toggle('hidden',!isHistory);
  }
  function renderShell(){
    if(state.tab==='menu'){window.CCCategoryManager?.render();return;}
    const el=root();
    if(!rootVisible())return;
    for(const hostId of channelHosts){
      const host=document.getElementById(hostId);
      if(host&&host!==el&&(state.tab!=='providers'||hostId!=='deliveryMinimumHost'))host.replaceChildren();
    }
    const embedded=Boolean(embeddedHosts[state.tab]);
    if(!embedded&&!deliveryTabs.has(state.tab)){
      renderPageHeading();
      document.getElementById('customerChannelRefresh').onclick=()=>load(true);
    }
    if(state.tab==='providers'&&state.data){
      const minimumHost=document.getElementById('deliveryMinimumHost');
      minimumHost.innerHTML=defaultMinimumOrder(state.data.settings);
      el.innerHTML=providers();
      bindDeliverySettings(minimumHost,el);
      return;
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
    el.innerHTML=`${state.tab==='history'?summary():''}<div id="ccChannelMessage" class="cc-channel-message"></div>${content()}`;
    bind();
  }
  function field(row,name){return row.querySelector(`[data-field="${name}"]`)}
  function value(row,name){const el=field(row,name);return el?.type==='checkbox'?el.checked:el?.value}
  function message(textValue,error=false){const el=document.getElementById('ccChannelMessage');if(!el)return;el.textContent=textValue;el.className='cc-channel-message '+(error?'error':'success');if(textValue)setTimeout(()=>{if(el.textContent===textValue)el.textContent=''},4500)}
  async function save(action,payload,button){const old=button?.textContent;if(button){button.disabled=true;button.textContent=L('Saving…','جارٍ الحفظ…')}try{await request(action,'POST',payload);message(L('Customer Web configuration saved.','تم حفظ إعدادات موقع الزبون.'));state.data=null;await load(true)}catch(error){message(error?.message||String(error),true);if(button){button.disabled=false;button.textContent=old}}}
  function bind(){const el=root();if(!el)return;
    const sharedLink=el.querySelector('[data-cc-open-shared-modifiers]');
    if(sharedLink)sharedLink.onclick=()=>{
      window.CCModifierChannelAdmin?.openCatalog();
    };
    const groupSelect=el.querySelector('#ccModifierGroupSelect');
    if(groupSelect)groupSelect.onchange=()=>{
      state.modifierGroupId=groupSelect.value;
      renderShell();
      root().querySelector('#ccModifierGroupSelect')?.focus();
    };
    const orderingRulesForm=el.querySelector('#ccOnlineOrderingRulesForm');
    if(orderingRulesForm)bindOrderingRules(orderingRulesForm);
    el.querySelectorAll('[data-cc-save-group]').forEach(button=>button.onclick=()=>{const row=button.closest('[data-cc-group-row]'),group=state.data.modifierGroups.find(x=>String(x.id)===button.dataset.ccSaveGroup);save('modifier-group',{id:group.id,itemId:group.item_id,nameEn:value(row,'nameEn'),nameAr:value(row,'nameAr'),selectionType:value(row,'selectionType'),required:group.required,minSelect:value(row,'minSelect'),maxSelect:value(row,'maxSelect'),sortOrder:group.sort_order,active:value(row,'active')},button)});
    el.querySelectorAll('[data-cc-save-option]').forEach(button=>button.onclick=()=>{const row=button.closest('[data-cc-option-row]'),option=state.data.modifierOptions.find(x=>String(x.id)===button.dataset.ccSaveOption);save('modifier-option',{id:option.id,groupId:option.group_id,nameEn:value(row,'nameEn'),nameAr:value(row,'nameAr'),priceDelta:value(row,'priceDelta'),sortOrder:option.sort_order,active:value(row,'active')},button)});
  }

  function bindOrderingRules(form){
    const acceptOrders=form.querySelector('#ccChannelActive');
    const scheduled=form.querySelector('#ccChannelSchedule');
    const useBranchAvailability=form.querySelector('#ccChannelPhysicalAvail');
    const nameEn=form.querySelector('#ccChannelNameEn');
    const nameAr=form.querySelector('#ccChannelNameAr');
    const status=form.querySelector('#ccOrderingRulesStatus');
    const draftNotice=form.querySelector('.cc-ordering-rule-draft');
    acceptOrders.onchange=()=>{
      draftNotice.hidden=acceptOrders.checked===Boolean(state.data.settings?.active);
    };
    form.onsubmit=event=>{
      event.preventDefault();
      saveChannelForm(form,'settings',{
        nameEn:nameEn.value,nameAr:nameAr.value,active:acceptOrders.checked,
        allowScheduledOrders:scheduled.checked,inheritPhysicalAvailability:useBranchAvailability.checked
      },({settings})=>{
        if(!settings)throw new Error('Missing saved online ordering settings.');
        state.data.settings=settings;
        renderHomeStatus();
        if(!form.isConnected){renderShell();return;}
        acceptOrders.checked=Boolean(settings.active);
        scheduled.checked=yes(settings.allow_scheduled_orders);
        useBranchAvailability.checked=yes(settings.inherit_physical_item_availability);
        nameEn.value=settings.name_en||'Customer Web';
        nameAr.value=settings.name_ar||'';
        status.classList.toggle('on',acceptOrders.checked);
        status.classList.toggle('off',!acceptOrders.checked);
        status.textContent=orderingStatusLabel(acceptOrders.checked);
        draftNotice.hidden=true;
        form.querySelector('[role="status"]').textContent=L('Changes saved.','تم حفظ التغييرات.');
      });
    };
  }

  async function saveChannelForm(form,action,payload,onSaved){
    const fieldset=form.querySelector('fieldset');
    if(fieldset.disabled)return;
    const status=form.querySelector('[role="status"]');
    const token=liveToken;
    fieldset.disabled=true;
    status.textContent=L('Saving…','جارٍ الحفظ…');
    status.classList.remove('error');
    try{
      const result=await request(action,'POST',payload);
      await pendingLoad;
      if(token!==liveToken||!state.data)return;
      onSaved(result);
    }catch(error){
      if(token!==liveToken)return;
      status.classList.add('error');
      status.textContent=action==='delivery-minimum'&&error.status===409
        ? L('The minimum changed elsewhere. Reopen Delivery Settings to review it.','تغيّر الحد الأدنى. أعد فتح إعدادات التوصيل لمراجعة القيمة الحالية.')
        : L('Unable to save. Check the entered details and try again.','تعذّر الحفظ. راجع البيانات وحاول مرة أخرى.');
      if(action==='delivery-minimum'&&error.status===409)lastLoadedAt=0;
    }finally{
      fieldset.disabled=false;
    }
  }

  function toggleProviderEditor(form,button,open){
    form.hidden=!open;
    button.setAttribute('aria-expanded',String(open));
    if(open){
      form.querySelector('input:not([readonly])').focus();
    }else{
      form.reset();
      form.querySelector('[role="status"]').textContent='';
      button.focus();
    }
  }

  function bindDeliverySettings(minimumHost,providerHost){
    const minimumForm=minimumHost.querySelector('form');
    minimumForm.onsubmit=event=>{
      event.preventDefault();
      saveChannelForm(minimumForm,'delivery-minimum',{
        defaultMinOrder:minimumForm.elements.minimum.value,updatedAt:minimumForm.dataset.revision
      },({settings})=>{
        state.data.settings=settings;
        if(!minimumForm.isConnected){renderShell();return;}
        minimumForm.dataset.revision=settings.updated_at;
        minimumForm.elements.minimum.value=settings.default_min_order;
        minimumHost.querySelector('#ccDeliveryMinimumValue').textContent=minimumLabel(settings.default_min_order);
        minimumForm.querySelector('[role="status"]').textContent=L('Minimum saved.','تم حفظ الحد الأدنى.');
      });
    };
    providerHost.onclick=event=>{
      const button=event.target.closest('button');
      const editorId=button?.getAttribute('aria-controls');
      const form=editorId?document.getElementById(editorId):button?.closest('.cc-provider-editor');
      if(!form||form.querySelector('fieldset').disabled)return;
      if(editorId)toggleProviderEditor(form,button,form.hidden);
      else if(button.hasAttribute('data-cc-cancel-provider')){
        toggleProviderEditor(form,providerHost.querySelector(`[aria-controls="${CSS.escape(form.id)}"]`),false);
      }
    };
    providerHost.onsubmit=event=>{
      event.preventDefault();
      const form=event.target;
      const row=form.closest('[data-cc-provider-row]');
      const provider=row&&state.data.providers.find(item=>String(item.id)===row.dataset.ccProviderRow);
      const toggle=providerHost.querySelector(`[aria-controls="${CSS.escape(form.id)}"]`);
      saveChannelForm(form,'provider',{
        id:provider?.id,code:provider?.code??value(form,'code'),
        nameEn:value(form,'nameEn'),nameAr:value(form,'nameAr'),providerType:value(form,'providerType'),
        etaBufferMinutes:value(form,'etaBufferMinutes'),active:provider?value(form,'active'):true,
        contactLabel:provider?.contact_label
      },({provider:saved})=>{
        const rows=state.data.providers||[];
        state.data.providers=provider?rows.map(item=>item.id===saved.id?saved:item):[...rows,saved];
        if(!form.isConnected){renderShell();return;}
        if(row){
          row.outerHTML=providerRow(saved);
          providerHost.querySelector(`[aria-controls="${CSS.escape(form.id)}"]`).focus();
        }else{
          providerHost.querySelector('.cc-provider-list').insertAdjacentHTML('beforeend',providerRow(saved));
          providerHost.querySelector('[data-cc-empty-providers]').hidden=true;
          toggleProviderEditor(form,toggle,false);
        }
        providerHost.querySelector('#ccDeliveryProviderStatus').textContent=L('Delivery company saved.','تم حفظ شركة التوصيل.');
      });
    };
  }

  window.CCCustomerChannelAdmin={
    render(){if(typeof currentRole==='function'&&currentRole()!=='Admin')return;load(!lastLoadedAt).then(()=>renderShell())},
    onlineBranch,
    inactiveBranchNames(){return (state.data?.coreBranches||[]).filter(branch=>branch.active===false).map(branch=>branch.legacy_name).filter(Boolean)},
    linkedArea,
    websiteArea,
    extraWebsiteAreas,
    onlineAreaRouting(area){
      return {primary:branchName(area.primary_branch_id),
        backups:(state.data?.backups||[]).filter(backup=>backup.area_id===area.id).map(backup=>branchName(backup.branch_id))};
    },
    renderWebsiteBranch(name){operationalSection('branchWebsiteSettings','branch',name)},
    renderWebsiteArea(key,route){operationalSection('areaWebsiteSettings','area',key,route)},
    catalog(){
      return {items:state.data?.items||[],categories:state.data?.categories||[],modifierGroups:state.data?.modifierGroups||[],
        coreCategories:state.data?.coreCategories||[],categoryManagement:state.data?.categoryManagement===true,
        ready:Boolean(state.data)&&!state.error,canWriteWebsite:state.data?.unifiedMenuWrites===true,error:state.error};
    },
    async saveCatalogCategory(action,body){
      const token=liveToken;
      const result=await request(action,'POST',body);
      await pendingLoad;
      if(token!==liveToken)return null;
      await load(true);
      return token===liveToken?result:null;
    },
    async saveCatalogItem(body){
      const token=liveToken;
      const {item}=await request('item','POST',body);
      if(!item)throw new Error('Could not read the saved website item.');
      await pendingLoad;
      if(token!==liveToken)return;
      if(state.data)state.data.items=[...state.data.items.filter(entry=>entry.id!==item.id),item];
      renderAdminPos();
    },
    focusItemModifiers(itemId){state.modifierGroupId=state.data?.modifierGroups?.find(group=>group.item_id===itemId)?.id||''},
    focusModifierGroup(groupId){state.modifierGroupId=groupId},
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
      if(state.tab==='menu'||rootVisible())load(true);
    },
    renderHome(){
      if(currentRole()!=='Admin')return;
      renderHomeStatus();
      return load(Date.now()-lastLoadedAt>30000);
    },
    clearSession(){
      pendingLoad=null;lastLoadedAt=0;
      window.CCCategoryManager?.reset();
      timeoutRequest=null;timeoutRevision=null;
      if(timeoutForm){
        timeoutForm.reset();timeoutFields.disabled=true;
        timeoutReload.hidden=true;timeoutStatus.textContent='';
      }
      Object.assign(state,{data:null,loading:false,error:'',tab:'overview',modifierGroupId:''});
      for(const hostId of channelHosts)document.getElementById(hostId)?.replaceChildren();
      for(const hostId of operationalHosts)operationalSection(hostId,'','');
      renderHomeStatus();
    },
    refresh(){return load(true)},
    setTab(tab){if(tab==='home'||tab==='design')tab='overview';if(!validTabs.has(tab))return;state.tab=tab;renderShell()},
    getTab(){return state.tab}
  };

  document.addEventListener('cc:languagechange',()=>{if(state.data)renderShell();renderHomeStatus()});
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&currentRole()==='Admin'&&!document.getElementById('adminHome')?.classList.contains('hidden')){
      load(true);
    }
  });
})();
