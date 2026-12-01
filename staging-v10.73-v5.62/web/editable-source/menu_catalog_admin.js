(()=> {
  'use strict';

  const customer = window.CCCustomerChannelAdmin;
  const call = $('editItemCallCenter');
  const website = $('editItemWebsite');
  const override = $('editItemWebsiteOverride');
  const websitePrice = $('editItemWebsitePrice');
  const button = $('saveMenuItem');
  const status = $('menuEditorStatus');
  const websiteNameFields = [
    { key: 'ar', input: 'editItemWebsiteNameAr', inherit: 'useMainNameAr', stored: 'use_main_name_ar', name: 'name_ar' },
    { key: 'en', input: 'editItemWebsiteNameEn', inherit: 'useMainNameEn', stored: 'use_main_name_en', name: 'name_en' }
  ];
  let editor = null;
  const bulkSkus = new Set();

  const isArabic = () => (window.CCI18N?.language || document.documentElement.lang) !== 'en';
  const tr = (en, ar) => isArabic() ? ar : en;
  const key = value => String(value ?? '').trim().toUpperCase();
  const websiteName = record => (isArabic() ? record?.name_ar || record?.name_en : record?.name_en || record?.name_ar) || '';
  const label = name => window.CCI18N?.t(name) || name;

  function linkedCallCategory(category, catalog) {
    if (!category?.source_category_id) return '';
    const core = catalog.coreCategories.find(entry => entry.id === category.source_category_id);
    const name = core?.legacy_name || '';
    return CATEGORIES.includes(name) ? name : '';
  }

  function callCenterCategory(item) {
    const catalog = customer.catalog();
    return linkedCallCategory(catalog.categories.find(entry => entry.id === item?.category_id), catalog);
  }

  function rows(catalog) {
    const result = MENU.map(item => ({ callItem: item, siteItem: null }));
    const bySku = new Map(result.map(row => [key(row.callItem.sku), row]));
    const categories = new Map(catalog.categories.map(category => [category.id, category]));
    for (const siteItem of catalog.items) {
      const linked = bySku.get(key(siteItem.base_sku || siteItem.sku));
      if (!linked || linked.siteItem) result.push({ callItem: null, siteItem });
      else linked.siteItem = siteItem;
    }
    return result.map(({ callItem, siteItem }) => {
      const siteCategory = categories.get(siteItem?.category_id);
      return {
        callItem, siteItem, siteCategory,
        name: callItem?.name || websiteName(siteItem),
        sku: callItem?.sku || siteItem?.sku
      };
    });
  }

  function callCategoryKey(name) { return name ? 'call:' + name : ''; }
  function websiteCategoryKey(category, channel, catalog) {
    if (!category) return '';
    const linked = channel === 'website' ? '' : linkedCallCategory(category, catalog);
    return linked ? callCategoryKey(linked) : 'website:' + category.id;
  }

  function categoryFilters(channel = $('adminMenuChannelFilter').value) {
    const catalog = customer.catalog();
    const pairs = new Map();
    if (channel !== 'website') {
      for (const name of CATEGORIES) pairs.set(callCategoryKey(name), { key: callCategoryKey(name), call: name, site: '' });
    }
    if (channel !== 'call') {
      for (const category of catalog.categories.filter(entry => entry.is_active)) {
        const id = websiteCategoryKey(category, channel, catalog);
        if (pairs.has(id)) pairs.get(id).site = websiteName(category);
        else pairs.set(id, { key: id, call: '', site: websiteName(category) });
      }
    }
    return [...pairs.values()].map(({ key, call: callName, site }) => ({
      key,
      name: callName && site && callName !== site ? callName + ' / ' + site : callName || site,
      scope: channel === 'all' || channel === 'both'
        ? callName && !site ? tr('Call Center only', 'مركز الاتصال فقط') : !callName && site ? tr('Website only', 'الموقع فقط') : ''
        : ''
    }));
  }

  function displayedCategory(row, channel) {
    const fallback = tr('Uncategorized', 'غير مصنف');
    if (channel === 'call') return row.callItem?.category || fallback;
    if (channel === 'website') return websiteName(row.siteCategory) || fallback;
    return row.callItem?.category || websiteName(row.siteCategory) || fallback;
  }

  function categoryCell(row, channel) {
    const name = displayedCategory(row, channel);
    const site = websiteName(row.siteCategory);
    if (channel === 'website' || channel === 'call' || !row.callItem || !row.siteItem || !site || name === site) {
      return escapeHtml(name);
    }
    return '<span>' + escapeHtml(name) + '</span><small>' + tr('Website', 'الموقع') + ' · ' + escapeHtml(site) + '</small>';
  }

  function statusCell(price, detail, tone) {
    const amount = price == null ? '' : '<b class="cc-ltr">' + escapeHtml(money(price)) + '</b>';
    return amount + '<small class="cc-menu-channel-' + tone + '">' + escapeHtml(detail) + '</small>';
  }

  function renderBulkSelection() {
    const count = bulkSkus.size;
    $('menuBulkSelection').classList.toggle('hidden', count === 0);
    $('menuBulkSelectionCount').textContent = tr(count + ' Call Center items selected', 'مواد مركز الاتصال المحددة: ' + count);
  }

  function clearBulkSelection() {
    bulkSkus.clear();
    $('adminProductGrid').querySelectorAll('[data-menu-bulk-sku]:checked').forEach(input => { input.checked = false; });
    renderBulkSelection();
  }

  function render() {
    if ($('adminPos').classList.contains('hidden') || currentRole() !== 'Admin') return;
    renderAdminCategories();
    const catalog = customer.catalog();
    const query = ($('adminProductSearch').value || '').trim().toLowerCase();
    const channel = $('adminMenuChannelFilter').value;
    const category = state.adminCategoryFilter || '';
    const stock = availability();
    const list = rows(catalog).filter(row => {
      if (channel === 'call' && !row.callItem) return false;
      if (channel === 'website' && !row.siteItem) return false;
      if (channel === 'both' && (!row.callItem || !row.siteItem)) return false;
      const matchesCall = channel !== 'website' && callCategoryKey(row.callItem?.category) === category;
      const matchesWebsite = channel !== 'call' && websiteCategoryKey(row.siteCategory, channel, catalog) === category;
      if (category && !matchesCall && !matchesWebsite) return false;
      return !query || [row.name,row.sku,row.callItem?.category,websiteName(row.siteCategory),row.siteItem?.sku,row.siteItem?.name_ar,row.siteItem?.name_en]
        .some(value => String(value || '').toLowerCase().includes(query));
    }).sort((a,b) => displayedCategory(a, channel).localeCompare(displayedCategory(b, channel))
      || (a.callItem ? itemLayout(a.callItem).pos : 9999) - (b.callItem ? itemLayout(b.callItem).pos : 9999)
      || a.name.localeCompare(b.name));
    const notice = $('menuCatalogStatus');
    notice.hidden = catalog.ready;
    notice.querySelector('[role="status"]').textContent = catalog.error
      ? tr('Website catalog could not be loaded.', 'تعذر تحميل قائمة الموقع.')
      : tr('Loading website items…', 'جارٍ تحميل مواد الموقع…');
    $('menuOnlineRefresh').hidden = !catalog.error;
    $('adminItemCount').textContent = tr(list.length + ' items', list.length + ' مادة');
    const validSkus = new Set(MENU.map(item => item.sku));
    for (const sku of bulkSkus) if (!validSkus.has(sku)) bulkSkus.delete(sku);
    renderBulkSelection();
    const table = $('adminProductGrid');
    const websiteModifiers = new Map();
    for (const group of catalog.modifierGroups) {
      if (group.is_active) websiteModifiers.set(group.item_id, (websiteModifiers.get(group.item_id) || 0) + 1);
    }
    table.innerHTML = list.map((row,index) => {
      const {callItem,siteItem,name,sku}=row;
      const soldOut = callItem ? BRANCHES.filter(branch => stock[branch]?.[callItem.sku] === false).length : 0;
      const modifierCounts = [
        callItem && tr('Call Center', 'مركز الاتصال') + ' · ' + itemMods(callItem).length,
        siteItem && catalog.ready && tr('Customer website', 'موقع الزبون') + ' · ' + (websiteModifiers.get(siteItem.id) || 0)
      ].filter(Boolean);
      const linkedPrice = callItem && siteItem && siteItem.price_override == null && key(siteItem.base_sku) === key(callItem.sku);
      const callCell = callItem
        ? statusCell(callItem.price, soldOut ? tr(soldOut + ' branches unavailable', 'غير متوفرة في ' + soldOut + ' فرع') : tr('Listed', 'معروضة'), soldOut ? 'muted' : 'active')
        : '<button type="button" class="cc-btn cc-btn-quiet" data-list-channel="call">' + tr('List here', 'اعرض هنا') + '</button>';
      const siteCell = !catalog.ready
        ? statusCell(null, tr('Unavailable', 'غير متاح'), 'muted')
        : siteItem?.is_active
          ? statusCell(linkedPrice ? callItem.price : siteItem.price, linkedPrice ? tr('Same price', 'نفس السعر') : tr('Listed', 'معروضة'), 'active')
          : statusCell(siteItem?.price, siteItem ? tr('Hidden', 'مخفية') : '', 'muted')
            + '<button type="button" class="cc-btn cc-btn-quiet" data-list-channel="website">' + tr('List here', 'اعرض هنا') + '</button>';
      return '<div class="cc-table-row cc-menu-catalog-row" data-menu-row="' + index + '">'
        + '<div class="cc-menu-row-item">'
        + (callItem ? '<input type="checkbox" data-menu-bulk-sku="' + escapeHtml(callItem.sku)
          + '" aria-label="' + escapeHtml(tr('Select item', 'تحديد المادة') + ' ' + name)
          + '"' + (bulkSkus.has(callItem.sku) ? ' checked' : '') + '>' : '')
        + '<span class="cc-cell-primary"><b>' + escapeHtml(name) + '</b><small class="cc-ltr cc-code">' + escapeHtml(sku) + '</small></span></div>'
        + '<span class="cc-menu-catalog-category">' + categoryCell(row, channel) + '</span>'
        + '<span class="cc-menu-channel-cell" data-mobile-label="' + tr('Call Center', 'مركز الاتصال') + '">' + callCell + '</span>'
        + '<span class="cc-menu-channel-cell" data-mobile-label="' + tr('Customer website', 'موقع الزبون') + '">' + siteCell + '</span>'
        + '<span class="cc-menu-catalog-modifiers" data-mobile-label="' + tr('Modifiers', 'الإضافات') + '">'
        + (modifierCounts.length ? modifierCounts.map(count => '<small>' + escapeHtml(count) + '</small>').join('') : '—') + '</span>'
        + '<span class="cc-row-actions"><button type="button" class="cc-btn cc-btn-quiet" data-edit-menu>' + tr('Edit','تعديل') + '</button></span></div>';
    }).join('') || '<div class="cc-empty-state">' + tr('No menu items match your filters.', 'لا توجد مواد مطابقة للفلاتر.') + '</div>';
    table.querySelectorAll('[data-menu-row] button').forEach(action => {
      action.onclick = () => {
        const row = list[Number(action.closest('[data-menu-row]').dataset.menuRow)];
        openMenuEditor(row.callItem?.sku || null, row.siteItem);
        if (action.dataset.listChannel === 'call') call.checked = true;
        if (action.dataset.listChannel === 'website' && !website.disabled) website.checked = true;
        refreshEditor();
      };
    });
  }

  function defaultWebsiteCategory() {
    const name = $('editItemCategory').value;
    const catalog = customer.catalog();
    return catalog.categories.find(category => category.is_active && linkedCallCategory(category,catalog) === name)?.id || '';
  }

  function refreshEditor() {
    if (!editor) return;
    const price = $('editItemPrice');
    const inherited = call.checked && !override.checked;
    const shownPrice = inherited ? price : websitePrice;
    const active = website.checked;
    $('menuOnlinePricing').classList.toggle('hidden', !active && !editor.site);
    $('editItemWebsiteOverrideRow').hidden = !active || !call.checked;
    $('editItemWebsitePriceRow').hidden = !active || inherited;
    websitePrice.disabled = !active || inherited;
    $('editItemWebsiteEffective').textContent = !active
      ? tr('Hidden on website', 'مخفية من الموقع')
      : shownPrice.checkValidity() && Number.isFinite(shownPrice.valueAsNumber) ? money(shownPrice.valueAsNumber) : '—';
    const name = $('editItemName').value.trim();
    for (const field of websiteNameFields) {
      const inherit = $(field.inherit);
      const inheritedName = call.checked && inherit.checked;
      inherit.closest('label').hidden = !call.checked;
      $(field.input).disabled = inheritedName;
      $(field.input).placeholder = name;
      $(field.input).value = inheritedName ? name : editor.customNames[field.key];
    }
    document.querySelectorAll('#menuEditorModal [data-call-center-field]').forEach(field => { field.hidden = !call.checked; });
    ['appearance','modifiers'].forEach(tab => {
      document.querySelector('[data-menu-editor-tab="' + tab + '"]').disabled = !call.checked;
    });
    if (!call.checked) setMenuEditorTab('details');
  }

  function openEditor(callItem, siteItem) {
    const catalog = customer.catalog();
    editor = {
      callItem, site: siteItem, requestId: null, ready: catalog.ready, canWriteWebsite: catalog.canWriteWebsite,
      openedWithCallCenter: Boolean(callItem),
      nameField: isArabic() ? 'editItemWebsiteNameAr' : 'editItemWebsiteNameEn',
      customNames: {}
    };
    call.checked = Boolean(callItem) || !siteItem;
    call.disabled = Boolean(callItem);
    website.checked = siteItem?.is_active === true;
    website.disabled = !catalog.ready || !catalog.canWriteWebsite;
    for (const field of websiteNameFields) {
      editor.customNames[field.key] = siteItem?.[field.name] || '';
      $(field.inherit).checked = siteItem ? siteItem[field.stored] === true : true;
    }
    $('editItemWebsiteCategory').innerHTML = '<option value="">' + tr('Uncategorized', 'غير مصنف') + '</option>'
      + catalog.categories.filter(category => category.is_active || category.id === siteItem?.category_id)
        .map(category => '<option value="' + escapeHtml(category.id) + '">' + escapeHtml(websiteName(category))
          + (category.is_active ? '' : ' (' + tr('inactive', 'غير نشط') + ')') + '</option>').join('');
    $('editItemWebsiteCategory').value = siteItem ? siteItem.category_id || '' : defaultWebsiteCategory();
    editor.categoryChanged = false;
    override.checked = siteItem?.price_override != null || Boolean(siteItem && !siteItem.base_sku);
    websitePrice.value = siteItem?.price ?? callItem?.price ?? '';
    $('editItemSku').readOnly = Boolean(siteItem && !callItem) || !catalog.ready;
    $('editItemWebsitePhotos').classList.toggle('hidden', !siteItem);
    $('editItemWebsiteModifiers').classList.toggle('hidden', !siteItem);
    $('deleteMenuItem').textContent = siteItem ? tr('Remove from Call Center', 'إزالة من مركز الاتصال') : tr('Delete item', 'حذف المادة');
    status.hidden = catalog.ready;
    status.textContent = catalog.ready ? '' : tr('Website settings are unavailable. Reopen the editor after the catalog loads.', 'إعدادات الموقع غير متاحة. أعد فتح المادة بعد تحميل القائمة.');
    editor.callSignature = callItem ? callSignature() : '';
    refreshEditor();
  }

  function callSignature() {
    const ids = ['editItemSku','editItemName','editItemPrice','editItemCategory','editItemPosition','editItemBg','editItemFg','editItemFont'];
    const selected = Array.from($('itemModifierGroupPicker').querySelectorAll('input:checked'), input => input.dataset.itemGroup).sort();
    return JSON.stringify([...ids.map(id => $(id).value), ...selected]);
  }

  function onlineDraft(sku) {
    const site = editor.site;
    if (!site && !website.checked) return null;
    const name = $('editItemName').value.trim();
    function websiteLabel(field) {
      const entered = $(field.input).value.trim();
      if (call.checked && $(field.inherit).checked) return name;
      if (site && !editor.openedWithCallCenter && editor.nameField === field.input && entered === (site[field.name] || '')) return name;
      return entered || name;
    }
    const useMainNameAr = call.checked && $('useMainNameAr').checked;
    const useMainNameEn = call.checked && $('useMainNameEn').checked;
    const nameAr = websiteLabel(websiteNameFields[0]);
    const nameEn = websiteLabel(websiteNameFields[1]);
    if (!useMainNameAr && !/\p{Script=Arabic}/u.test(nameAr)) throw new Error(tr('Enter an Arabic name for the website listing.', 'أدخل اسماً عربياً لمادة الموقع.'));
    const priceMode = call.checked ? (override.checked ? 'fixed' : 'inherit') : 'standalone';
    const needsPrice = priceMode !== 'inherit';
    const amount = websitePrice.valueAsNumber;
    if (needsPrice && (!Number.isFinite(amount) || amount < 0)) throw new Error(tr('Enter a valid website price.', 'أدخل سعراً صحيحاً للموقع.'));
    const categoryId = $('editItemWebsiteCategory').value || null;
    const sharedSku = call.checked ? sku : null;
    const baseSku = site?.base_sku || null;
    if (site && site.is_active === website.checked
      && (site.use_main_name_ar === true) === useMainNameAr && (useMainNameAr || site.name_ar === nameAr)
      && (site.use_main_name_en === true) === useMainNameEn && (useMainNameEn || site.name_en === nameEn)
      && (site.category_id || null) === categoryId && baseSku === sharedSku
      && (priceMode === 'inherit' ? site.price_override == null : Number(site.price) === amount
        && (priceMode === 'standalone' || site.price_override != null))) return null;
    editor.requestId ||= crypto.randomUUID();
    return {
      id: site?.id || editor.requestId,
      updatedAt: site?.updated_at,
      sku: site?.sku || sku,
      sharedSku, priceMode, price: needsPrice ? amount : null,
      nameAr, nameEn, useMainNameAr, useMainNameEn, categoryId, active: website.checked
    };
  }

  async function saveEditor() {
    if (currentRole() !== 'Admin' || !editor || button.disabled) return;
    setMenuEditorTab('details');
    const form = $('menuEditorModal').querySelector('.cc-menu-editor-body');
    const options = ['closeMenuEditor','cancelMenuEditor','deleteMenuItem'];
    status.hidden = false;
    let callSaved = false;
    try {
      const rawSku = $('editItemSku').value.trim();
      const sku = rawSku === editingMenuSku || rawSku === editor.site?.sku ? rawSku : key(rawSku);
      if (!sku || !$('editItemName').value.trim()) throw new Error(tr('Enter the item name and code.', 'أدخل اسم المادة ورمزها.'));
      if (!call.checked && !website.checked && !editor.site) throw new Error(tr('Select a sales channel.', 'اختر قناة بيع.'));
      if (!editor.ready && !editor.callItem) throw new Error(tr('Load the website catalog before creating an item.', 'حمّل قائمة الموقع قبل إضافة مادة.'));
      if (customer.catalog().items.some(item => item.id !== editor.site?.id && key(item.sku) === key(sku))) {
        throw new Error(tr('This code already exists on the website. Open that item to add it to the Call Center.', 'هذا الرمز موجود في الموقع. افتح المادة نفسها لإضافتها إلى مركز الاتصال.'));
      }
      const draft = editor.ready ? onlineDraft(sku) : null;
      if (draft && !editor.canWriteWebsite) throw new Error(tr('Website editing is temporarily unavailable.', 'تعديل مواد الموقع غير متاح مؤقتاً.'));
      button.disabled = true;
      form.inert = true;
      options.forEach(id => { $(id).disabled = true; });
      status.textContent = tr('Saving item…', 'جارٍ حفظ المادة…');
      if (call.checked && callSignature() !== editor.callSignature) {
        if (editor.callItem && JSON.stringify(editor.callItem) !== JSON.stringify(MENU.find(item => item.sku === editingMenuSku))) {
          throw new Error(tr('This item changed. Reopen it to review the current values.', 'تغيّرت المادة. أعد فتحها لمراجعة القيم الحالية.'));
        }
        await saveCallCenterMenuItem(sku);
        callSaved = true;
        call.disabled = true;
        editor.callSignature = callSignature();
        editor.callItem = MENU.find(item => item.sku === sku);
      }
      if (draft) await customer.saveCatalogItem(draft);
      $('menuEditorModal').classList.add('hidden');
      editingMenuSku = null;
      editor = null;
    } catch (error) {
      const detail = label(error.message);
      status.textContent = callSaved
        ? tr('Call Center saved. Website update failed. ', 'تم حفظ مركز الاتصال. تعذر تحديث الموقع. ') + detail
        : detail;
    } finally {
      form.inert = false;
      options.forEach(id => { $(id).disabled = false; });
      button.disabled = false;
    }
  }

  ['editItemCallCenter','editItemWebsite','editItemWebsiteOverride','editItemWebsitePrice','editItemPrice','editItemName'].forEach(id => {
    $(id).addEventListener('input', refreshEditor);
  });
  for (const field of websiteNameFields) {
    $(field.input).addEventListener('input', event => { if (editor) editor.customNames[field.key] = event.target.value; });
    $(field.inherit).addEventListener('change', refreshEditor);
  }
  $('editItemCategory').addEventListener('change', () => {
    if (editor && !editor.site && !editor.categoryChanged) $('editItemWebsiteCategory').value = defaultWebsiteCategory();
  });
  $('editItemWebsiteCategory').addEventListener('change', () => { if (editor) editor.categoryChanged = true; });
  $('editItemWebsitePhotos').onclick = openStorefrontEditor;
  $('editItemWebsiteModifiers').onclick = () => {
    if (!editor?.site) return;
    customer.focusItemModifiers(editor.site.id);
    $('closeMenuEditor').click();
    activateAdminTab('customer', 'modifiers');
  };
  $('adminMenuChannelFilter').onchange = () => { state.adminCategoryFilter = ''; render(); };
  $('menuOnlineRefresh').onclick = () => customer.refresh();
  document.addEventListener('cc:languagechange', render);
  $('adminProductGrid').addEventListener('change', event => {
    const input = event.target;
    if (!input.matches('[data-menu-bulk-sku]')) return;
    if (input.checked) bulkSkus.add(input.dataset.menuBulkSku);
    else bulkSkus.delete(input.dataset.menuBulkSku);
    renderBulkSelection();
  });
  $('bulkMenuManageBtn').onclick = () => window.CCMenuBulk?.openSelected(bulkSkus);
  $('clearMenuBulkSelection').onclick = () => {
    clearBulkSelection();
    $('adminProductSearch').focus();
  };
  window.CCMenuCatalogAdmin = { render, openEditor, saveEditor, categoryFilters, callCenterCategory, websiteName, clearBulkSelection };
})();
