(() => {
  'use strict';

  const page = $('adminCategories');
  const actions = $('categoryPageActions');
  const browseView = $('categoryManagerBrowse');
  const formView = $('categoryManagerFormView');
  const list = $('categoryManagerList');
  const search = $('categoryManagerSearch');
  const createForm = $('categoryCreateForm');
  const editForm = $('categoryEditForm');
  const customerAdmin = window.CCCustomerChannelAdmin;
  const tr = message => window.CCI18N?.t(message) || message;
  const escape = escapeHtml;
  const normalized = value => String(value ?? '').normalize('NFKC').trim().toLowerCase();
  let filter = 'all';
  let visibleRows = [];
  let edit = null;
  let createRequest = null;
  let busy = false;
  let success = '';
  const isVisible = () => currentRole() === 'Admin' && !page.classList.contains('hidden');

  function feedback(element, message, kind = '') {
    element.textContent = message;
    element.hidden = !message;
    element.dataset.kind = kind;
  }

  function joinedCategories(catalog) {
    const staff = new Map(CATEGORIES.map(name => [name, { staff: name }]));
    const coreById = new Map(catalog.coreCategories.map(entry => [entry.id, entry.legacy_name]));
    const websiteOnly = [];
    const websiteCategories = [...catalog.categories].sort((a, b) => Number(Boolean(b.is_active)) - Number(Boolean(a.is_active)));
    for (const website of websiteCategories) {
      const row = staff.get(coreById.get(website.source_category_id));
      if (row && !row.website) row.website = website;
      else websiteOnly.push({ website });
    }
    return [...staff.values(), ...websiteOnly];
  }

  function countLabel(count, singular, plural) {
    const locale = page.dir === 'rtl' ? 'ar' : 'en';
    return new Intl.NumberFormat(locale).format(count) + ' ' + tr(count === 1 ? singular : plural);
  }

  function channelStatus(active, count) {
    const label = active ? 'Active' : 'Hidden';
    return '<span class="catalog-category-status" data-active="' + active + '">' + escape(tr(label)) + '</span>'
      + '<small>' + escape(countLabel(count, 'item', 'items')) + '</small>';
  }

  function render() {
    if (!isVisible()) return;
    page.dir = (window.CCI18N?.language || document.documentElement.lang) === 'ar' ? 'rtl' : 'ltr';
    const catalog = customerAdmin.catalog();
    const query = normalized(search.value);
    const websiteName = category => window.CCMenuCatalogAdmin.websiteName(category);
    const staffCounts = new Map();
    const websiteCounts = new Map();
    for (const item of MENU) staffCounts.set(item.category, 1 + (staffCounts.get(item.category) || 0));
    for (const item of catalog.items) websiteCounts.set(item.category_id, 1 + (websiteCounts.get(item.category_id) || 0));

    visibleRows = joinedCategories(catalog).filter(({ staff, website }) => {
      if (filter === 'call' && !staff) return false;
      if (filter === 'website' && !website?.is_active) return false;
      if (filter === 'inactive' && (!website || website.is_active)) return false;
      if (filter === 'all' && !staff && !website?.is_active) return false;
      return !query || [staff, website?.name_ar, website?.name_en].some(name => normalized(name).includes(query));
    });
    $('categoryManagerCount').textContent = countLabel(visibleRows.length, 'category', 'categories');
    $('retryCategoryLoad').hidden = !catalog.error;
    $('openCategoryCreate').disabled = !catalog.categoryManagement;
    const message = catalog.error ? tr('Could not load Customer Web settings')
      : !catalog.ready ? tr('Loading website categories…') : success;
    feedback($('categoryManagerFeedback'), message, catalog.error ? 'error' : catalog.ready ? 'success' : '');

    const unlisted = '<span class="catalog-category-unlisted">' + escape(tr('Not listed')) + '</span>';
    list.innerHTML = visibleRows.map(({ staff, website }, index) => {
      const name = staff || websiteName(website);
      const websiteLabel = websiteName(website);
      const subtitle = staff && websiteLabel && normalized(name) !== normalized(websiteLabel)
        ? '<small>' + escape(websiteLabel) + '</small>' : '';
      const missing = catalog.ready ? unlisted : '…';
      return '<tr data-category-row="' + index + '"><th scope="row"><strong>' + escape(name) + '</strong>' + subtitle + '</th>'
        + '<td data-heading="' + escape(tr('Call Center')) + '">' + (staff ? channelStatus(true, staffCounts.get(staff) || 0) : unlisted) + '</td>'
        + '<td data-heading="' + escape(tr('Customer website')) + '">' + (website ? channelStatus(Boolean(website.is_active), websiteCounts.get(website.id) || 0) : missing) + '</td>'
        + '<td class="catalog-category-row-actions">'
        + (staff ? '<button class="catalog-category-secondary" type="button" data-edit-category="call">' + escape(tr('Edit Call Center')) + '</button>' : '')
        + (website ? '<button class="catalog-category-secondary" type="button" data-edit-category="website">' + escape(tr('Edit website')) + '</button>' : '')
        + '</td></tr>';
    }).join('') || '<tr class="catalog-category-empty"><td colspan="4">'
      + escape(tr(catalog.ready ? 'No matching categories' : 'Loading website categories…')) + '</td></tr>';

    if (edit?.channel === 'call') updateOrder();
  }

  function showForm(form, title, focus) {
    browseView.hidden = true;
    actions.hidden = true;
    formView.hidden = false;
    $('categoryEditorTitle').textContent = tr(title);
    createForm.hidden = form !== createForm;
    editForm.hidden = form !== editForm;
    feedback($('categoryEditorStatus'), '');
    focus.focus();
  }

  function showList() {
    edit = null;
    formView.hidden = true;
    browseView.hidden = false;
    actions.hidden = false;
  }

  function browse(message = '') {
    showList();
    success = message;
    render();
    if (isVisible()) $('adminCategoriesHeading').focus({ preventScroll: true });
  }

  function updateWebsiteFields() {
    const name = $('newCategoryName').value.trim();
    $('categoryWebsiteNames').hidden = createForm.elements.categoryChannel.value === 'call';
    $('newCategoryWebsiteAr').placeholder = name;
    $('newCategoryWebsiteEn').placeholder = name;
  }

  function updateOrder() {
    const position = CATEGORIES.indexOf(edit.staff);
    $('categoryCallPosition').textContent = tr('Display position') + ' ' + (position + 1);
    $('moveCategoryUp').disabled = position <= 0;
    $('moveCategoryDown').disabled = position < 0 || position === CATEGORIES.length - 1;
  }

  function openEditor(row, channel) {
    edit = { ...row, channel };
    const call = channel === 'call';
    $('categoryCallFields').hidden = !call;
    $('categorySiteFields').hidden = call;
    $('deleteCallCategory').hidden = !call;
    if (call) {
      $('editCallCategoryName').value = row.staff;
      updateOrder();
    } else {
      $('editSiteCategoryAr').value = row.website.name_ar || '';
      $('editSiteCategoryEn').value = row.website.name_en || '';
      $('editSiteCategoryActive').checked = Boolean(row.website.is_active);
    }
    showForm(editForm, call ? 'Edit Call Center category' : 'Edit website category',
      call ? $('editCallCategoryName') : $('editSiteCategoryAr'));
  }

  async function submit(form, work) {
    if (busy || currentRole() !== 'Admin') return;
    const status = $('categoryEditorStatus');
    busy = true;
    form.inert = true;
    feedback(status, tr('Saving category…'));
    try {
      if (!customerAdmin.catalog().categoryManagement) throw new Error('Category settings are temporarily unavailable.');
      if (await work() && currentRole() === 'Admin') {
        browse(tr('Category saved.'));
      }
    } catch (error) {
      feedback(status, tr(error.message), 'error');
    } finally {
      busy = false;
      form.inert = false;
      if (!formView.hidden && !form.hidden && isVisible()) form.querySelector('[type="submit"]').focus();
    }
  }

  createForm.onsubmit = event => {
    event.preventDefault();
    submit(createForm, async () => {
      const name = $('newCategoryName').value.trim();
      const channels = createForm.elements.categoryChannel.value;
      const details = { name, channels, nameAr: $('newCategoryWebsiteAr').value.trim(), nameEn: $('newCategoryWebsiteEn').value.trim() };
      if (!name) throw new Error('Enter a category name.');
      const signature = JSON.stringify(details);
      if (createRequest?.signature !== signature) createRequest = { signature, id: crypto.randomUUID() };
      const result = await customerAdmin.saveCatalogCategory('category-create', { ...details, id: createRequest.id });
      if (!result) return false;
      if (result.callCategories) applyRemoteKey('cc76_categories', result.callCategories.value, result.callCategories.updated_at);
      audit('Category added', name + ' · ' + channels);
      createRequest = null;
      filter = channels === 'both' ? 'all' : channels;
      search.value = '';
      updateFilterButtons();
      renderAdminPos();
      renderCategories();
      return true;
    });
  };

  editForm.onsubmit = event => {
    event.preventDefault();
    submit(editForm, async () => {
      if (edit.channel === 'call') {
        return renameCategory(edit.staff, $('editCallCategoryName').value.trim());
      }
      const category = edit.website;
      const latest = customerAdmin.catalog().categories.find(entry => entry.id === category.id);
      if (!latest || latest.updated_at !== category.updated_at) throw new Error('Category changed. Reload before editing.');
      return customerAdmin.saveCatalogCategory('category', {
        id: latest.id, code: latest.code, legacyName: latest.legacy_name, descriptionEn: latest.description_en,
        descriptionAr: latest.description_ar, imageUrl: latest.image_url, sortOrder: latest.sort_order,
        nameAr: $('editSiteCategoryAr').value.trim(), nameEn: $('editSiteCategoryEn').value.trim(), active: $('editSiteCategoryActive').checked
      });
    });
  };

  function updateFilterButtons() {
    page.querySelectorAll('[data-category-filter]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.categoryFilter === filter));
    });
  }

  function reset() {
    showList();
    filter = 'all';
    success = '';
    createRequest = null;
    visibleRows = [];
    search.value = '';
    createForm.reset();
    editForm.reset();
    list.replaceChildren();
    updateFilterButtons();
  }

  $('openCategoryCreate').onclick = () => {
    createForm.reset();
    updateWebsiteFields();
    showForm(createForm, 'Add category', $('newCategoryName'));
  };
  $('backToCategoryList').onclick = () => { if (!busy) browse(); };
  $('newCategoryName').oninput = updateWebsiteFields;
  createForm.onchange = updateWebsiteFields;
  $('retryCategoryLoad').onclick = () => customerAdmin.refresh();
  $('moveCategoryUp').onclick = () => moveCategory(edit.staff, -1);
  $('moveCategoryDown').onclick = () => moveCategory(edit.staff, 1);
  $('deleteCallCategory').onclick = () => {
    deleteCategory(edit.staff);
    if (!CATEGORIES.includes(edit.staff)) browse();
  };
  search.oninput = render;
  page.querySelectorAll('[data-category-cancel]').forEach(button => { button.onclick = () => browse(); });
  page.querySelectorAll('[data-category-filter]').forEach(button => {
    button.onclick = () => {
      filter = button.dataset.categoryFilter;
      success = '';
      updateFilterButtons();
      render();
    };
  });
  list.onclick = event => {
    const button = event.target.closest('[data-edit-category]');
    if (button) openEditor(visibleRows[Number(button.closest('tr').dataset.categoryRow)], button.dataset.editCategory);
  };
  window.CCCategoryManager = { render, reset };
})();
