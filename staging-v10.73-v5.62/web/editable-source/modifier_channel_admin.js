(() => {
  'use strict';

  const page = $('adminModifiers');
  const groups = window.CCModifierGroups;
  const tr = message => window.CCI18N?.t(message) || message;
  const en = () => window.CCI18N?.language === 'en';
  const name = entry => (en() ? entry?.nameEn || entry?.nameAr : entry?.nameAr || entry?.nameEn) || '';
  const normalize = value => String(value || '').normalize('NFKC').toLowerCase();
  const esc = escapeHtml;
  const createForm = $('modifierCreateForm');
  const rows = $('modifierChannelRows');
  const drafts = new Map();
  let catalog = null;
  let pending = null;
  let loadError = '';
  let visibleRows = [];
  let websiteGroup = null;
  let savingItem = null;
  let createRequest = null;
  let creating = false;

  function active() {
    return currentRole() === 'Admin' && !page.classList.contains('hidden');
  }

  function itemCount(count) {
    return new Intl.NumberFormat(en() ? 'en' : 'ar').format(count) + ' ' + tr(count === 1 ? 'item' : 'items');
  }

  function lookup() {
    return new Map((catalog?.websiteAssignments || []).map(entry => [entry.code + '/' + entry.itemId, entry.mode]));
  }

  function websiteMode(group, item, overrides) {
    return overrides.get(group.id + '/' + item.id) || 'inherit';
  }

  function onWebsite(group, item, mode) {
    return mode === 'include' || (mode === 'inherit' && group.salesChannels !== 'website'
      && Boolean(catalog.assignments[item.callSku]?.includes(group.id)));
  }

  function statusCell(channel, isEnabled, isActive, count, method) {
    const text = isActive ? 'Active' : 'Hidden';
    const badge = isEnabled
      ? '<span class="catalog-category-status" data-active="' + isActive + '">' + esc(tr(text)) + '</span>'
      : '<span class="catalog-category-unlisted">' + esc(tr('Not listed')) + '</span>';
    return '<td data-heading="' + esc(tr(channel)) + '">' + badge
      + (isEnabled ? '<small>' + esc([itemCount(count), method && tr(method)].filter(Boolean).join(' · ')) + '</small>' : '') + '</td>';
  }

  function rowButton(action, label) {
    return '<button type="button" class="catalog-category-secondary" data-modifier-action="' + action + '">' + esc(tr(label)) + '</button>';
  }

  function renderCatalog() {
    const feedback = $('modifierChannelFeedback');
    feedback.textContent = loadError ? tr(loadError) : !catalog ? tr('Loading modifier groups…') : '';
    $('newModifierGroupBtn').disabled = !catalog || Boolean(loadError);
    if (!catalog) {
      rows.replaceChildren();
      return;
    }

    const filter = $('modifierChannelFilter').value;
    const query = normalize($('modifierChannelSearch').value.trim());
    const callCounts = new Map();
    for (const codes of Object.values(catalog.assignments)) {
      for (const code of codes) callCounts.set(code, (callCounts.get(code) || 0) + 1);
    }
    const activeWebItems = catalog.websiteItems.filter(item => item.active);
    const webById = new Map(catalog.websiteItems.map(item => [item.id, item]));
    const overrides = lookup();
    visibleRows = [
      ...catalog.groups.map(group => ({ group, scope: group.salesChannels || 'both', legacy: false })),
      ...catalog.legacyWebsiteGroups.map(group => ({ group, scope: 'website', legacy: true, item: webById.get(group.itemId) }))
    ].filter(({ group, item, scope }) => {
      if (filter !== 'all' && scope !== filter && (scope !== 'both' || filter === 'both')) return false;
      return !query || [group.nameEn, group.nameAr, name(item), item?.sku,
        ...(group.options || []).flatMap(option => [option.nameEn, option.nameAr])]
        .some(value => normalize(value).includes(query));
    }).sort((a, b) => name(a.group).localeCompare(name(b.group)));

    rows.innerHTML = visibleRows.map(({ group, scope, legacy, item }, index) => {
      const call = scope !== 'website';
      const website = scope !== 'call';
      const count = legacy ? Number(Boolean(group.active && item?.active))
        : activeWebItems.filter(webItem => onWebsite(group, webItem, websiteMode(group, webItem, overrides))).length;
      return '<tr data-modifier-row="' + index + '"><th scope="row"><strong>' + esc(name(group)) + '</strong>'
        + (legacy && item ? '<small>' + esc(name(item)) + ' · ' + esc(item.sku) + '</small>' : '')
        + '</th>' + statusCell('Call Center', call, group.active, callCounts.get(group.id) || 0)
        + statusCell('Customer website', website, group.active, count, scope === 'both' ? 'Uses Call Center rules' : 'Own settings')
        + '<td class="catalog-category-row-actions">' + rowButton('edit', 'Edit group')
        + (call ? rowButton('call', 'Call Center items') : '')
        + (website && !legacy ? rowButton('website', 'Website items') : '') + '</td></tr>';
    }).join('') || '<tr class="catalog-category-empty"><td colspan="4">' + esc(tr('No matching modifier groups')) + '</td></tr>';
  }

  function status(group, item, mode) {
    if (mode === 'hide') return 'Hidden on website';
    if (mode === 'include') return 'Included on website';
    return onWebsite(group, item, mode) ? 'Inherited from Call Center' : 'Not assigned';
  }

  function renderWebsite() {
    const root = $('modifierWebsiteItems');
    const group = catalog?.groups.find(entry => entry.id === websiteGroup);
    if (!group) {
      root.replaceChildren();
      return;
    }
    $('modifierWebsiteGroupName').textContent = name(group);
    $('modifierWebsiteHelp').hidden = group.salesChannels === 'website';
    const filter = $('modifierWebsiteFilter').value;
    const query = normalize($('modifierWebsiteSearch').value.trim());
    const overrides = lookup();
    const items = catalog.websiteItems.filter(item => {
      const mode = websiteMode(group, item, overrides);
      if (filter === 'linked' && !onWebsite(group, item, mode) && !drafts.has(item.id)) return false;
      if (filter === 'hidden' && mode !== 'hide' && !drafts.has(item.id)) return false;
      return !query || [item.nameEn, item.nameAr, item.sku].some(value => normalize(value).includes(query));
    });
    root.innerHTML = items.map(item => {
      const mode = websiteMode(group, item, overrides);
      const choice = drafts.get(item.id) || mode;
      const labels = [
        ['inherit', group.salesChannels === 'website' ? 'Default assignment' : 'Follow Call Center'],
        ['include', 'Include on website'], ['hide', 'Hide on website']
      ];
      return '<article class="cc-modifier-website-row" data-website-item="' + esc(item.id) + '"><div><strong>'
        + esc(name(item)) + '</strong><small>' + esc(item.sku) + ' · ' + esc(tr(status(group, item, mode)))
        + (item.active ? '' : ' · ' + esc(tr('Inactive item'))) + '</small></div>'
        + '<label><span>' + esc(tr('Website assignment')) + '</span><select data-website-mode>'
        + labels.map(([value, label]) => '<option value="' + value + '"' + (choice === value ? ' selected' : '') + '>'
          + esc(tr(label)) + '</option>').join('') + '</select></label>'
        + '<button type="button" class="cc-btn cc-btn-secondary" data-website-save' + (choice === mode || savingItem ? ' disabled' : '')
        + '>' + esc(tr('Save')) + '</button></article>';
    }).join('') || '<div class="cc-empty-state">' + esc(tr('No matching menu items.')) + '</div>';
  }

  function render() {
    if (!active()) return;
    page.dir = en() ? 'ltr' : 'rtl';
    if (page.dataset.view === 'catalog') renderCatalog();
    if (page.dataset.view === 'website-assignments') renderWebsite();
  }

  function load() {
    if (!active()) return Promise.resolve(null);
    if (pending) return pending;
    const token = liveToken;
    loadError = '';
    const request = groups.readChannels().then(result => {
      if (pending !== request || token !== liveToken) return null;
      for (const key of ['groups', 'websiteItems', 'websiteAssignments', 'legacyWebsiteGroups']) {
        if (!Array.isArray(result[key])) throw new Error('Could not load modifier channels.');
      }
      if (!result.assignments) throw new Error('Could not load modifier channels.');
      catalog = result;
      groups.acceptChannelSnapshot(result);
      return result;
    }).catch(error => {
      if (pending === request && token === liveToken) loadError = error.message || 'Could not load modifier channels.';
      return null;
    }).finally(() => {
      if (pending === request) {
        pending = null;
        render();
      }
    });
    pending = request;
    render();
    return request;
  }

  function openCatalog() {
    setModifierSettingsView('catalog');
    $('modifierChannelSearch').focus();
  }

  function openWebsite(group) {
    websiteGroup = group.id;
    drafts.clear();
    $('modifierWebsiteSearch').value = '';
    $('modifierWebsiteFilter').value = 'all';
    $('modifierWebsiteFeedback').textContent = '';
    setModifierSettingsView('website-assignments');
    $('modifierWebsiteSearch').focus();
  }

  function openCreate() {
    if (!active() || !catalog) return;
    createForm.reset();
    $('modifierCreateFeedback').textContent = '';
    setModifierSettingsView('create');
    $('newModifierNameEn').focus();
  }

  async function createGroup(event) {
    event.preventDefault();
    if (creating || !active()) return;
    const body = {
      action: 'create-group',
      nameEn: $('newModifierNameEn').value.trim(),
      nameAr: $('newModifierNameAr').value.trim(),
      channels: createForm.elements.modifierChannels.value
    };
    if (!body.nameEn) {
      $('modifierCreateFeedback').textContent = tr('Enter a modifier group name.');
      return;
    }
    const signature = JSON.stringify(body);
    if (createRequest?.signature !== signature) createRequest = { signature, code: 'mg_' + crypto.randomUUID() };
    const token = liveToken;
    const submit = createForm.querySelector('button[type="submit"]');
    creating = true;
    submit.disabled = true;
    $('modifierCreateFeedback').textContent = tr('Saving…');
    try {
      const result = await groups.writeChannel({ ...body, code: createRequest.code });
      if (token !== liveToken) return;
      const fresh = await load();
      if (token !== liveToken) return;
      if (!fresh) throw new Error(loadError || 'Could not load modifier channels.');
      createRequest = null;
      if (active() && page.dataset.view === 'create') groups.openGroup(result.code);
    } catch (error) {
      if (token === liveToken) $('modifierCreateFeedback').textContent = tr(error.message);
    } finally {
      creating = false;
      submit.disabled = false;
    }
  }

  async function saveWebsite(row) {
    if (!active() || savingItem) return;
    const group = catalog?.groups.find(entry => entry.id === websiteGroup);
    const item = catalog?.websiteItems.find(entry => entry.id === row.dataset.websiteItem);
    if (!group || !item) return;
    const mode = row.querySelector('select').value;
    const expected = websiteMode(group, item, lookup());
    if (expected === mode) return;
    const token = liveToken;
    const feedback = $('modifierWebsiteFeedback');
    const editingSameGroup = () => active() && websiteGroup === group.id && page.dataset.view === 'website-assignments';
    savingItem = item.id;
    feedback.textContent = tr('Saving…');
    render();
    try {
      await groups.writeChannel({ action: 'website-assignment', code: group.id, itemId: item.id, mode, expected });
      if (token !== liveToken) return;
      catalog.websiteAssignments = catalog.websiteAssignments.filter(entry => entry.code !== group.id || entry.itemId !== item.id);
      if (mode !== 'inherit') catalog.websiteAssignments.push({ code: group.id, itemId: item.id, mode });
      window.CCCustomerChannelAdmin?.invalidateCatalog();
      if (editingSameGroup()) {
        drafts.delete(item.id);
        feedback.textContent = tr('Website assignment saved.');
      }
    } catch (error) {
      if (token !== liveToken) return;
      if (error.status === 409) {
        await load();
        if (editingSameGroup()) drafts.delete(item.id);
      }
      if (token === liveToken && editingSameGroup()) feedback.textContent = tr(error.message);
    } finally {
      savingItem = null;
      render();
    }
  }

  rows.onclick = event => {
    const button = event.target.closest('[data-modifier-action]');
    if (!button || !active()) return;
    const row = visibleRows[Number(button.closest('tr').dataset.modifierRow)];
    if (row.legacy) {
      window.CCCustomerChannelAdmin.focusModifierGroup(row.group.id);
      setModifierSettingsView('online');
    } else if (button.dataset.modifierAction === 'website') {
      openWebsite(row.group);
    } else {
      groups.openGroup(row.group.id, button.dataset.modifierAction === 'call' ? 'assign' : 'details');
    }
  };
  $('modifierWebsiteItems').onchange = event => {
    const select = event.target.closest('[data-website-mode]');
    if (!select) return;
    const row = select.closest('[data-website-item]');
    const itemId = row.dataset.websiteItem;
    const mode = lookup().get(websiteGroup + '/' + itemId) || 'inherit';
    if (mode === select.value) drafts.delete(itemId);
    else drafts.set(itemId, select.value);
    row.querySelector('[data-website-save]').disabled = Boolean(savingItem) || mode === select.value;
  };
  $('modifierWebsiteItems').onclick = event => {
    const button = event.target.closest('[data-website-save]');
    if (button) saveWebsite(button.closest('[data-website-item]'));
  };
  $('modifierChannelSearch').oninput = render;
  $('modifierChannelFilter').onchange = render;
  $('modifierWebsiteSearch').oninput = render;
  $('modifierWebsiteFilter').onchange = render;
  $('refreshModifierCatalogBtn').onclick = load;
  $('openCallModifierBulkAssignments').onclick = () => setModifierSettingsView('assignments');
  $('newModifierGroupBtn').onclick = openCreate;
  $('backToModifierGroups').onclick = openCatalog;
  createForm.onsubmit = createGroup;

  function reset() {
    pending = null;
    catalog = null;
    loadError = '';
    websiteGroup = null;
    createRequest = null;
    drafts.clear();
    rows.replaceChildren();
    $('modifierWebsiteItems').replaceChildren();
    $('modifierChannelSearch').value = '';
    $('modifierChannelFilter').value = 'all';
    createForm.reset();
    delete page.dataset.view;
  }

  window.CCModifierChannelAdmin = { load, render, reset, openCatalog };
})();
