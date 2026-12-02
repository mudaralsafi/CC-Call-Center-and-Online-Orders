// Exercise local or hosted Staging assets with synthetic API responses.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');

const web = path.resolve(__dirname, '../../staging-v10.73-v5.62/web/editable-source');
const editorUrl = 'https://city-center-customer-web-staging.netlify.app/admin';
const roleByName = { admin: 'Admin', agent: 'Call Center Agent', supervisor: 'Supervisor' };
const users = Object.fromEntries(Object.entries(roleByName).map(([key, role]) => [
  'qa-' + key, { id: 'qa-' + key, username: key, full_name: 'Test ' + key, role }
]));
const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png' };

async function verifyRejectedEditNotice(page) {
  const now = Date.now();
  const order = {
    id: 'qa-rejected-edit', orderNo: '900001', firstName: 'Synthetic', branch: 'Naseem',
    status: 'accepted', contentVersion: 1, createdAt: new Date(now).toISOString(),
    stateUpdatedAt: new Date(now).toISOString(), address: {}, finalTotal: 5000,
    items: [{ sku: 'CC-1001', name: 'Synthetic Burger', qty: 1, unitPrice: 5000 }]
  };
  const apply = value => page.evaluate(next => applyAtomicOrder(next), value);
  const reason = 'QA reason & <em>literal</em>';
  const notice = '.pending-branch-event.rejected';
  const tile = page.locator('#todayLiveOrders [data-v9-order="' + order.id + '"]');
  await page.locator('[data-call-nav="dashboard"]').click();
  await apply(order);
  await tile.locator('.mini-order-number').click();
  const details = page.locator('#orderDetailsModal');
  await details.waitFor();
  assert.equal(await details.locator(notice).count(), 0);

  const rejected = { ...order, stateUpdatedAt: new Date(now + 1000).toISOString(),
    modificationRejectionNotice: { reason, at: new Date(now + 1000).toISOString() } };
  await apply(rejected);
  const detailNotice = details.locator('#orderDetailsRejection ' + notice);
  await detailNotice.getByText('Modification rejected by branch', { exact: true }).waitFor();
  assert.equal(await detailNotice.locator('span').textContent(), reason);
  assert.equal(await detailNotice.locator('em').count(), 0);
  assert.equal(await details.locator('#orderDetailsSubtitle .status.accepted').count(), 1);
  await page.locator('#closeOrderDetails').click();
  assert.equal(await tile.locator(notice + ' span').textContent(), reason);
  await page.locator('[data-call-nav="orders"]').click();
  await page.locator('[data-order-status="active"]').click();
  const row = page.locator('#liveOrders [data-order="' + order.id + '"]');
  assert.equal(await row.locator(notice + ' span').textContent(), reason);
  await row.locator('[data-act="edit"]').waitFor();

  await page.evaluate(() => CCI18N.setLanguage('ar'));
  await row.locator('.agent-order-main').click();
  await detailNotice.getByText('رفض الفرع التعديل', { exact: true }).waitFor();
  await apply({ ...order, contentVersion: 2, stateUpdatedAt: new Date(now + 2000).toISOString() });
  await detailNotice.waitFor({ state: 'detached' });
  await page.locator('#closeOrderDetails').click();
  assert.equal(await row.locator(notice).count(), 0);
  await page.locator('[data-call-nav="dashboard"]').click();
  await tile.waitFor();
  assert.equal(await tile.locator(notice).count(), 0);
  await page.evaluate(() => CCI18N.setLanguage('en'));
  console.log('PASS rejected edit reason updates the active list, dashboard, and open order details and clears after approval');
}

async function main() {
  const server = http.createServer(async (req, res) => {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    const file = path.resolve(web, pathname === '/' ? 'index.html' : '.' + pathname);
    if (!file.startsWith(web + path.sep)) { res.writeHead(403).end(); return; }
    try {
      const body = await fs.readFile(file);
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const host = process.env.CC_USE_HOSTED_STAGING === '1'
    ? 'https://city-center-call-center-staging.netlify.app'
    : 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ headless: true, ...(process.env.CC_BROWSER ? { executablePath: process.env.CC_BROWSER } : {}) });
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    context.setDefaultTimeout(12000);
    const errors = [];
    let homeRequests = 0;
    let branchNames = ['Harithiya','Saydia','Naseem','Baghdad Mall','Babylon Mall','Jadriya Mall'];
    const inactiveBranches = ['QA Inactive'];
    const branchWrites = [];
    let onlineActive = true;
    let hasDraft = true;
    let timeoutSettings = { enabled: true, waitMinutes: 2, revision: 1 };
    let timeoutConflict = false;
    const backupCommands = [];
    const createdAt = new Date(Date.now()-180000).toISOString();
    const waitingOnline = [
      { id: 'qa-branch-timeout', orderNo: '99901', status: 'waiting', branch: 'Naseem', source: 'customer_web',
        createdAt, branchResponseTimedOutAt: new Date().toISOString(), contentVersion: 1 },
      { id: 'qa-branch-unavailable', orderNo: '99902', status: 'waiting', branch: 'Harithiya', source: 'customer_web',
        createdAt, branchUnavailabilityReason: 'offline', contentVersion: 1 },
    ];
    const testArea = { id: 'qa-area', area: 'Synthetic Area', branch: 'Naseem', fee: 2000, eta: 45,
      backupMode: 'manual', backups: [{ branch: 'Harithiya', rank: 1 }] };
    let onlineArea = { id: 'qa-online-area', area: testArea.area, source_route_id: 'qa-route-uuid', shared_area_key: testArea.id, name_en: testArea.area,
      name_ar: 'منطقة تجريبية', primary_branch_id: 'qa-branch', delivery_fee: 2000, base_eta_minutes: 45,
      online_enabled: true, active: true, minimum_order: 0, updated_at: 'area-v1' };
    let onlineBranch = { id: 'qa-branch', branch_id: 'qa-branch', legacy_name: 'Naseem', name_en: 'Naseem', name_ar: 'النسيم',
      active: true, accepting_orders: true, delivery_enabled: true, pickup_enabled: true, pickup_eta_minutes: 30, extra_delay_minutes: 0 };
    const unassignedWebsiteBranch = {...onlineBranch,id:'qa-unassigned',branch_id:'qa-unassigned',legacy_name:'Saydia',name_en:'Saydia',name_ar:'السيدية'};
    const branchOperations = {Naseem:{areaOverrides:{[testArea.id]:{closed:true}},manualBusy:false,autoBusy:true,maxActive:8,delayMinutes:0}};
    const operationWrites=[];
    const websiteBranchWrites=[];
    const inactiveArea = { ...onlineArea, id: 'qa-inactive-area', source_route_id: 'qa-inactive-uuid',
      shared_area_key: 'qa-inactive-route', area: 'Inactive Area', online_enabled: true, active: false };
    let boundary = { vertices: [], updatedAt: null, publishedVertices: null, publishedAt: null };
    let mapRouteState = 'backup';
    const mapRouteChecks = [];
    let checkOverlaps = true;
    let conflictOnPublish = true;
    const conflict = { areaKey: 'nearby', nameEn: 'Nearby area', nameAr: 'منطقة مجاورة', geometry: {
      type: 'Polygon', coordinates: [[[44.31, 33.29], [44.34, 33.29], [44.34, 33.32], [44.31, 33.29]]],
    } };
    const onlineCategory = { id: 'qa-category', name_en: 'Online specials', name_ar: 'عروض أونلاين', is_active: true };
    const coreCategories = [{ id: 'qa-core-burgers', legacy_name: 'Burgers' }];
    const siteCategories = [
      onlineCategory,
      { id: 'qa-shared-burgers', source_category_id: coreCategories[0].id, name_en: 'Burgers', name_ar: 'البركر', is_active: true },
      { id: 'qa-old-burgers', name_en: 'Old burgers', name_ar: 'بركر قديم', is_active: false }
    ];
    const callCategories = ['Burgers', 'Grilled Dishes'];
    const onlineOnly = [];
    let failWebsiteSave = false;
    let staffMenu = [{ sku: 'CC-1001', name: 'Synthetic Burger', category: 'Burgers', price: 5000 }];
    let item = { id: 'qa-online-item', sku: 'CC-1001', base_sku: 'CC-1001', base_price: 5000, price: 5000,
      price_override: null, name_en: 'Synthetic Burger', name_ar: 'بركر تجريبي',
      use_main_name_en: true, use_main_name_ar: false,
      category_id: onlineCategory.id, is_active: true, updated_at: '2026-11-27T12:00:00Z' };
    let sharedGroup = { id: 'qa-shared-group', nameEn: 'Shared sides', nameAr: 'إضافات مشتركة',
      type: 'multi', required: true, minSelect: 1, maxSelect: 3, active: true,
      options: [{ id: 'qa-shared-choice', nameEn: 'Cabbage salad', nameAr: 'سلطة لهانة',
        price: 250, repeatable: true, maxQuantity: 3, active: true }] };
    const sharedAssignments = { 'CC-1001': [sharedGroup.id] };
    const scopedGroups = [];
    const websiteAssignments = [];
    const expectedAssignmentWrites = [];
    const availabilityWrites = [];
    let onlineGroup = { id: 'qa-online-group', item_id: item.id, name_en: 'Online extras', name_ar: 'إضافات أونلاين',
      selection_type: 'multi', required: false, min_select: 0, max_select: 2, is_active: true, uses_shared_rules: false };
    let onlineOption = { id: 'qa-online-option', group_id: onlineGroup.id, name_en: 'Extra dip', name_ar: 'صلصة إضافية',
      price_delta: 1000, is_active: true };
    let deliveryMinimum=0, deliveryMinimumRevision='minimum-0', failProviderSave=false;
    let failOrderingRulesSave=false;
    const orderingRules={name_en:'Customer Web',name_ar:'طلبات الزبائن',
      allow_scheduled_orders:false,inherit_physical_item_availability:true};
    const channelSettings=()=>({...orderingRules,active:onlineActive,
      default_min_order:deliveryMinimum,updated_at:deliveryMinimumRevision});
    const orderingRulesWrites=[];
    const deliveryProviders=[{ id:'qa-provider', code:'demo', name_en:'Demo Provider', name_ar:'شركة تجريبية',
      provider_type:'in_house', eta_buffer_minutes:0, contact_label:'Existing contact', active:true }];
    const providerWrites=[];

    await context.addInitScript(() => localStorage.setItem('cc_ui_language', 'en'));
    await context.route('**/*', route => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.origin === host && req.method() === 'GET') return route.continue();
      if ([editorUrl,editorUrl+'/quick-settings'].includes(url.toString())) return route.fulfill({ contentType: 'text/html', body: '<title>Test editor destination</title>' });
      if (url.hostname !== 'crtaidddnnybksaupidx.supabase.co') return route.abort();

      const endpoint = url.pathname.split('/').at(-1);
      const token = req.headers().authorization?.replace(/^Bearer /, '');
      if (endpoint === 'login') {
        const session = 'qa-' + req.postDataJSON().username;
        return route.fulfill({ json: { token: session, user: users[session] } });
      }
      if (url.pathname.includes('/city-center-customer-admin-api/') && endpoint === 'bootstrap') {
        homeRequests++;
        assert.equal(token, 'qa-admin');
        const published = { brand: { name: 'Published example' } };
        const draft = hasDraft ? { brand: { name: 'Draft example' } } : published;
        const shared = { id: 'qa-online-shared-alias', item_id: item.id, name_en: sharedGroup.nameEn, name_ar: sharedGroup.nameAr,
          min_select: sharedGroup.minSelect, max_select: sharedGroup.maxSelect, is_active: sharedGroup.active, uses_shared_rules: true };
        const sharedOption = { id: 'qa-shared-option-alias', group_id: shared.id, name_en: sharedGroup.options[0].nameEn,
          name_ar: sharedGroup.options[0].nameAr, price_delta: sharedGroup.options[0].price,
          max_quantity: sharedGroup.options[0].maxQuantity, is_active: sharedGroup.options[0].active };
        return route.fulfill({ json: {
          unifiedMenuWrites: true,
          categoryManagement: true,
          settings: channelSettings(),
          areas: [onlineArea, inactiveArea], branches: [onlineBranch,unassignedWebsiteBranch],
          coreBranches: [
            ...branchNames.map(legacy_name=>({legacy_name,active:true})),
            ...inactiveBranches.map(legacy_name=>({legacy_name,active:false}))
          ],
          providers: deliveryProviders,
          items: [item, ...onlineOnly], categories: siteCategories, coreCategories,
          modifierGroups: websiteAssignments.some(entry => entry.code === sharedGroup.id && entry.itemId === item.id && entry.mode === 'hide')
            ? [onlineGroup] : [shared, onlineGroup], modifierOptions: [sharedOption, onlineOption],
          theme: { draft_config: draft, published_config: published, published_at: '2026-11-26T12:00:00Z',
            draft_updated_at: hasDraft ? '2026-11-27T12:00:00Z' : '2026-11-26T12:00:00Z' }
        } });
      }
      if (url.pathname.includes('/city-center-customer-admin-api/') && endpoint === 'delivery-minimum') {
        assert.equal(token,'qa-admin');
        const body=req.postDataJSON();
        assert.equal(body.updatedAt,deliveryMinimumRevision);
        deliveryMinimum=Number(body.defaultMinOrder);
        deliveryMinimumRevision+= '-saved';
        return route.fulfill({json:{settings:channelSettings()}});
      }
      if (url.pathname.includes('/city-center-customer-admin-api/') && endpoint === 'settings') {
        assert.equal(token,'qa-admin');
        assert.equal(req.method(),'POST');
        if (failOrderingRulesSave) return route.fulfill({status:503,json:{error:'Temporary failure'}});
        const body=req.postDataJSON();
        orderingRulesWrites.push(body);
        onlineActive=body.active;
        Object.assign(orderingRules,{name_en:body.nameEn,name_ar:body.nameAr,
          allow_scheduled_orders:body.allowScheduledOrders,inherit_physical_item_availability:body.inheritPhysicalAvailability});
        return route.fulfill({json:{settings:channelSettings()}});
      }
      if (url.pathname.includes('/city-center-customer-admin-api/') && endpoint === 'provider') {
        assert.equal(token,'qa-admin');
        if (failProviderSave) return route.fulfill({status:503,json:{error:'Temporary failure'}});
        const body=req.postDataJSON();
        providerWrites.push(body);
        const provider={id:body.id||'qa-new-provider',code:body.code,name_en:body.nameEn,name_ar:body.nameAr,
          provider_type:body.providerType,active:body.active,eta_buffer_minutes:Number(body.etaBufferMinutes),contact_label:body.contactLabel??null};
        const index=deliveryProviders.findIndex(entry=>entry.id===provider.id);
        if (index===-1) deliveryProviders.push(provider);
        else deliveryProviders[index]=provider;
        return route.fulfill({json:{provider}});
      }
      if (endpoint === 'branches') {
        assert.equal(token, 'qa-admin');
        const body = req.postDataJSON(), method = req.method();
        branchWrites.push(method);
        if (method === 'POST') {
          assert.equal(body.name, 'QA Temporary');
          branchNames.push(body.name);
        } else if (method === 'PUT') {
          assert.equal(body.oldName, 'QA Temporary');
          if(branchNames.includes(body.newName)) return route.fulfill({status:409,json:{error:'Another branch already uses that name'}});
          branchNames = branchNames.map(name=>name===body.oldName?body.newName:name);
        } else {
          assert.equal(method,'DELETE');
          assert.equal(body.name,'QA Renamed');
          branchNames = branchNames.filter(name=>name!==body.name);
          inactiveBranches.push(body.name);
        }
        return route.fulfill({json:{ok:true,branch:body.newName||body.name,branches:branchNames}});
      }
      if (url.pathname.includes('/city-center-customer-admin-api/') && endpoint === 'branch') {
        assert.equal(token, 'qa-admin');
        const body = req.postDataJSON();
        assert.equal(body.branchId, onlineBranch.id);
        if (body.supportPhone === 'abc') return route.fulfill({status:400,json:{code:'invalid_branch_phone',error:'Invalid phone'}});
        assert.equal(body.deliveryEnabled, true);
        assert.equal('extraDelayMinutes' in body,false);
        websiteBranchWrites.push([body.active,body.acceptingOrders,body.pickupEnabled]);
        onlineBranch = { ...onlineBranch, active:body.active,accepting_orders:body.acceptingOrders,pickup_enabled:body.pickupEnabled,support_phone:body.supportPhone || null };
        return route.fulfill({ json: { branch: onlineBranch } });
      }
      if (url.pathname.replace(/\/$/,'').endsWith('/city-center-branch-ops-api')) {
        assert.equal(token,'qa-admin');
        const {branch,...patch}=req.postDataJSON();
        assert.equal(branch,'Naseem');
        operationWrites.push(patch);
        Object.assign(branchOperations[branch],patch);
        return route.fulfill({json:{settings:branchOperations[branch],state:branchOperations,updatedAt:'2026-11-27T12:00:03Z'}});
      }
      if (url.pathname.includes('/city-center-customer-admin-api/') && endpoint === 'area') {
        assert.equal(token, 'qa-admin');
        const body = req.postDataJSON();
        assert.equal(body.id, onlineArea.id);
        assert.equal(body.updatedAt, 'area-v1');
        assert.equal(body.active, false);
        assert.equal(body.minimumOrder, '7000');
        for (const field of ['area','primaryBranchId','deliveryFee','baseEtaMinutes']) assert.equal(field in body, false);
        onlineArea = { ...onlineArea, online_enabled: body.active, active: body.active, minimum_order: Number(body.minimumOrder), updated_at: 'area-v2' };
        return route.fulfill({ json: { area: onlineArea } });
      }
      if (endpoint === 'city-center-modifier-admin-api') {
        assert.equal(token, 'qa-admin');
        if (req.method() === 'POST') {
          const body = req.postDataJSON();
          if (body.action === 'create-group') {
            assert.equal(body.channels, 'website');
            scopedGroups.push({ id: body.code, nameEn: body.nameEn, nameAr: body.nameAr, salesChannels: body.channels,
              type: 'multi', minSelect: 0, maxSelect: 99, active: true, options: [] });
            return route.fulfill({ json: { code: body.code } });
          }
          assert.equal(body.action, 'website-assignment');
          const index = websiteAssignments.findIndex(entry => entry.code === body.code && entry.itemId === body.itemId);
          assert.equal(body.expected, websiteAssignments[index]?.mode || 'inherit');
          if (index >= 0) websiteAssignments.splice(index, 1);
          if (body.mode !== 'inherit') websiteAssignments.push({ code: body.code, itemId: body.itemId, mode: body.mode });
          return route.fulfill({ json: { mode: body.mode } });
        }
        if (req.method() === 'PUT') {
          const body = req.postDataJSON();
          const expected = expectedAssignmentWrites.length ? expectedAssignmentWrites.shift() : sharedAssignments['CC-1001'];
          assert.deepEqual(body.assignments['CC-1001'], expected);
          Object.assign(sharedAssignments, body.assignments);
          assert.equal(body.groups.length, 1 + scopedGroups.length);
          sharedGroup = body.groups[0];
        }
        const snapshot = { groups: [sharedGroup, ...scopedGroups], assignments: sharedAssignments };
        if (url.searchParams.get('view') === 'channels') Object.assign(snapshot, {
          websiteItems: [item, ...onlineOnly].map(siteItem => ({ id: siteItem.id, sku: siteItem.sku,
            nameEn: siteItem.name_en, nameAr: siteItem.name_ar, callSku: siteItem.base_sku, active: siteItem.is_active })),
          websiteAssignments, legacyWebsiteGroups: [{ id: onlineGroup.id, itemId: item.id,
            nameEn: onlineGroup.name_en, nameAr: onlineGroup.name_ar, active: true }]
        });
        return route.fulfill({ json: snapshot });
      }
      if (endpoint === 'modifier-group' && req.method() === 'POST') {
        assert.equal(token, 'qa-admin');
        const body = req.postDataJSON();
        assert.equal(body.id, onlineGroup.id);
        onlineGroup = { ...onlineGroup, max_select: Number(body.maxSelect) };
        return route.fulfill({ json: { group: onlineGroup } });
      }
      if (endpoint === 'modifier-option' && req.method() === 'POST') {
        assert.equal(token, 'qa-admin');
        const body = req.postDataJSON();
        assert.equal(body.id, onlineOption.id);
        onlineOption = { ...onlineOption, price_delta: Number(body.priceDelta) };
        return route.fulfill({ json: { option: onlineOption } });
      }
      if (endpoint === 'category-create' && req.method() === 'POST') {
        assert.equal(token, 'qa-admin');
        const body = req.postDataJSON();
        const call = body.channels !== 'website';
        const website = body.channels !== 'call';
        if (call) {
          assert.ok(!callCategories.includes(body.name));
          callCategories.push(body.name);
          coreCategories.push({ id: body.id, legacy_name: body.name });
        }
        const category = website ? {
          id: body.id, source_category_id: call ? body.id : null, is_active: true,
          name_en: body.nameEn || body.name, name_ar: body.nameAr || body.name
        } : null;
        if (category) siteCategories.push(category);
        return route.fulfill({ json: { category,
          callCategories: call ? { value: callCategories, updated_at: new Date().toISOString() } : null } });
      }
      if (endpoint === 'category-rename-call-center' && req.method() === 'POST') {
        assert.equal(token, 'qa-admin');
        const { previous, name } = req.postDataJSON();
        assert.ok(callCategories.includes(previous));
        callCategories[callCategories.indexOf(previous)] = name;
        coreCategories.find(category => category.legacy_name === previous).legacy_name = name;
        staffMenu = staffMenu.map(row => row.category === previous ? { ...row, category: name } : row);
        const updated_at = new Date().toISOString();
        return route.fulfill({ json: { callCategories: { value: callCategories, updated_at }, callMenu: { value: staffMenu, updated_at } } });
      }
      if (endpoint === 'category' && req.method() === 'POST') {
        assert.equal(token, 'qa-admin');
        const body = req.postDataJSON();
        const category = siteCategories.find(entry => entry.id === body.id);
        assert.ok(category);
        Object.assign(category, { name_ar: body.nameAr, name_en: body.nameEn, is_active: body.active, updated_at: new Date().toISOString() });
        return route.fulfill({ json: { category } });
      }
      if (endpoint === 'item' && req.method() === 'POST') {
        assert.equal(token, 'qa-admin');
        if (failWebsiteSave) {
          failWebsiteSave = false;
          return route.fulfill({ status: 503, json: { error: 'Website save temporarily unavailable.' } });
        }
        const body = req.postDataJSON();
        const before = [item, ...onlineOnly].find(row => row.id === body.id);
        if (before) assert.equal(body.updatedAt, before.updated_at);
        const source = staffMenu.find(entry => entry.sku === body.sharedSku);
        if (body.priceMode !== 'standalone') assert.ok(source, 'Call Center listing should be saved before it is linked');
        const onlineItem = { id: body.id, sku: body.sku, name_en: body.nameEn, name_ar: body.nameAr,
          use_main_name_en: body.useMainNameEn, use_main_name_ar: body.useMainNameAr,
          base_sku: source?.sku || null, base_price: source?.price ?? null,
          price_override: body.priceMode === 'fixed' ? body.price : null,
          category_id: body.categoryId, is_active: body.active,
          price: body.priceMode === 'inherit' ? source.price : body.price, updated_at: new Date().toISOString() };
        if (item.id === body.id) item = onlineItem;
        else {
          const index = onlineOnly.findIndex(row => row.id === body.id);
          if (index < 0) onlineOnly.push(onlineItem);
          else onlineOnly[index] = onlineItem;
        }
        return route.fulfill({ json: { item: onlineItem } });
      }
      if (endpoint === 'state' && req.method() === 'PUT') {
        assert.equal(token, 'qa-admin');
        const { key, value } = req.postDataJSON();
        if (key === 'cc74_menu') {
          staffMenu = value;
          const savedProduct = value.find(row => row.sku === item.base_sku);
          item = { ...item, base_price: savedProduct.price, price: item.price_override ?? savedProduct.price,
            name_en: item.use_main_name_en ? savedProduct.name : item.name_en,
            name_ar: item.use_main_name_ar ? savedProduct.name : item.name_ar };
        }
        if (key === 'cc6_avail') availabilityWrites.push(value);
        return route.fulfill({ json: { updatedAt: '2026-11-27T12:00:02Z' } });
      }
      if (endpoint === 'delivery-boundary') {
        assert.equal(token, 'qa-admin');
        if (req.method() === 'POST') {
          const request = req.postDataJSON();
          assert.equal(request.areaKey, testArea.id);
          assert.equal(request.updatedAt, boundary.updatedAt);
          assert.equal(request.vertices.length, 3);
          boundary = { ...boundary, vertices: request.vertices, updatedAt: '2026-11-27T12:00:00Z' };
        } else assert.equal(url.searchParams.get('areaKey'), testArea.id);
        return route.fulfill({ json: boundary });
      }
      if (endpoint === 'branch-response-timeout') {
        assert.equal(token, 'qa-admin');
        if (req.method() === 'POST') {
          const settings = req.postDataJSON();
          assert.equal(settings.revision, timeoutSettings.revision);
          if (timeoutConflict) {
            timeoutSettings = { enabled: true, waitMinutes: 5, revision: 3 };
            return route.fulfill({ status: 409, json: { error: 'Settings changed' } });
          }
          assert.deepEqual(settings, { enabled: false, waitMinutes: 4, revision: 1 });
          timeoutSettings = { ...settings, revision: settings.revision + 1 };
        }
        return route.fulfill({ json: timeoutSettings });
      }
      if (endpoint === 'action') {
        assert.equal(token, 'qa-agent');
        const command = req.postDataJSON();
        assert.equal(command.action, 'retry_backup');
        assert.equal(command.observedStatus, 'waiting');
        assert.equal(command.expectedContentVersion, 1);
        assert(command.commandId);
        const order = waitingOnline.find(entry => entry.id === command.orderId);
        assert(order);
        const updatedAt = new Date().toISOString();
        if (order.id === 'qa-branch-timeout') {
          const { branchResponseTimedOutAt, ...rest } = order;
          return route.fulfill({ status: 409, json: { ok: false, code: 'ACTION_NOT_ALLOWED',
            currentOrder: { ...rest, status: 'accepted', stateUpdatedAt: updatedAt }, updatedAt } });
        }
        backupCommands.push(command.commandId);
        if (backupCommands.length === 1) {
          return route.fulfill({ json: { ok: true, code: 'BACKUP_CART_UNAVAILABLE', order, updatedAt } });
        }
        if (backupCommands.length === 2) return route.abort('failed');
        const { branchUnavailabilityReason, ...rest } = order;
        return route.fulfill({ json: { ok: true, code: 'ORDER_REROUTED',
          order: { ...rest, branch: 'Jadriya Mall', contentVersion: 2, eta: 52, stateUpdatedAt: updatedAt }, updatedAt } });
      }
      if (endpoint === 'delivery-boundary-publication') {
        assert.equal(token, 'qa-admin');
        const payload = req.postDataJSON();
        assert.equal(payload.areaKey, testArea.id);
        assert.equal(payload.updatedAt, boundary.updatedAt);
        assert.equal(payload.publishedAt, boundary.publishedAt);
        if (payload.publish && conflictOnPublish) {
          conflictOnPublish = false;
          return route.fulfill({ status: 409, json: { error: 'Boundary overlaps', conflicts: [conflict] } });
        }
        boundary = { ...boundary, publishedVertices: payload.publish ? boundary.vertices : null,
          publishedAt: payload.publish ? '2026-11-27T12:00:01Z' : null };
        return route.fulfill({ json: boundary });
      }
      if (endpoint === 'delivery-boundary-check') {
        assert.equal(token, 'qa-admin');
        assert.equal(req.postDataJSON().areaKey, testArea.id);
        assert.equal(req.postDataJSON().updatedAt, boundary.updatedAt);
        return route.fulfill({ json: { conflicts: checkOverlaps ? [conflict] : [] } });
      }
      if (endpoint === 'delivery-boundary-route') {
        assert.equal(token, 'qa-admin');
        const check = req.postDataJSON();
        assert.equal(check.areaKey, testArea.id);
        assert.equal(typeof check.latitude, 'number');
        assert.equal(typeof check.longitude, 'number');
        mapRouteChecks.push(check);
        const result = mapRouteState === 'unavailable' ? { status: 'unavailable', reason: 'no_branch', primaryAreaClosed: true }
          : mapRouteState === 'overlap' ? { status: 'overlap' }
          : { status: 'available', branch: mapRouteState === 'backup' ? 'Harithiya' : 'Naseem', primaryBranch: 'Naseem',
            backup: mapRouteState === 'backup', primaryAreaClosed: mapRouteState === 'backup', deliveryFee: 2000,
            etaMinutes: mapRouteState === 'backup' ? 55 : 45 };
        return route.fulfill({ json: result });
      }
      if (endpoint === 'bootstrap') return route.fulfill({ json: { user: users[token],
        state: { cc6_branches: branchNames, cc74_menu: staffMenu, cc76_categories: callCategories,
          cc74_item_mods: { __modifier_groups_version: 3, __modifier_groups: [sharedGroup], __modifier_assignments: sharedAssignments },
          ...(token === 'qa-agent' ? { cc6_orders: waitingOnline } : {}),
          cc6_area_routes: [testArea], cc6_branch_load: branchOperations },
        versions: {} } });
      return route.fulfill({ json: { state: {}, versions: {}, rows: [], orders: [], complaints: [], jobs: [] } });
    });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(host);
    await page.locator('#accessHome').waitFor();
    assert.equal(await page.locator('#adminHome').isVisible(), false);
    assert.equal(homeRequests, 0);

    async function login(name) {
      await page.locator('#homeUsername').fill(name);
      await page.locator('#homePassword').fill('synthetic-test-password');
      await page.locator('#homeLoginSubmit').click();
    }
    async function logout() {
      await page.locator('#logoutBtn').click();
      await page.locator('#confirmLogout').click();
      await page.locator('#accessHome').waitFor();
      await page.waitForFunction(() => document.activeElement === document.getElementById('homeUsername'));
    }

    await login('admin');
    await page.locator('#adminHome').waitFor();
    await page.locator('#adminOrderingStatus[data-state="open"]').waitFor();
    await page.locator('#adminStorefrontDraft').waitFor();
    assert.equal(await page.locator('#adminSidebarDrawer').getAttribute('inert'), null);
    assert.equal(await page.locator('#adminSidebarLauncher').isVisible(), false);
    assert.equal(await page.locator('#adminSidebarBackdrop').isVisible(), false);
    const rail = await page.locator('#adminSidebarDrawer').boundingBox();
    const workspace = await page.locator('#adminApp .cc-admin-workspace').boundingBox();
    const sideBySide = rail.x + rail.width <= workspace.x + 1 || workspace.x + workspace.width <= rail.x + 1;
    assert(sideBySide, 'sidebar should sit beside the desktop workspace: ' + JSON.stringify({ rail, workspace }));
    assert.equal(await page.locator('#adminApp').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(244, 246, 250)');
    assert.equal(await page.locator('#adminSidebarDrawer').evaluate(el => getComputedStyle(el).position), 'sticky');
    const shortcuts = page.locator('#adminHome [data-admin-shortcut]');
    const [deliveryShortcut, orderingShortcut] = await Promise.all([shortcuts.nth(0).boundingBox(), shortcuts.nth(1).boundingBox()]);
    assert.equal(deliveryShortcut.y, orderingShortcut.y);
    const menuGroup = page.locator('#adminNavigation details').filter({ has: page.locator('summary').getByText('Menu', { exact: true }) });
    await menuGroup.locator('summary').click();
    await menuGroup.getByRole('button', { name: 'Menu & Prices', exact: true }).click();
    await menuGroup.getByRole('button', { name: 'Modifiers', exact: true }).waitFor();
    await page.locator('#adminPos').waitFor();
    assert.equal(await page.locator('#adminNavigation [data-atab="pos"]').getAttribute('aria-current'), 'page');
    assert.equal(await page.locator('#adminNavigation [data-customer-channel-tab="menu"]').count(), 0);
    const catalog = page.locator('#menuCatalog');
    const rows = catalog.locator('[data-menu-row]');
    const linked = rows.filter({ hasText: 'CC-1001' });
    await linked.getByText('Same price', { exact: true }).waitFor().catch(async error => {
      throw new Error(`${error.message}\nCatalog: ${await catalog.innerText()}\nPage errors: ${errors.join('; ')}`);
    });
    assert.equal(await linked.count(), 1);
    assert.deepEqual(await linked.locator('.cc-menu-catalog-modifiers small').allTextContents(), [
      'Call Center · 1', 'Customer website · 2'
    ]);
    assert.equal(await page.locator('#menuSharedActions summary').getByText('More', { exact: true }).count(), 0);
    const bulkEdit = catalog.getByRole('button', { name: 'Bulk Edit Items' });
    const bulkMenu = page.locator('#bulkMenuModal');
    assert.equal(await bulkEdit.isVisible(), false);
    await linked.getByRole('checkbox').check();
    await bulkEdit.click();
    await bulkMenu.getByRole('heading', { name: 'Bulk Edit Items', exact: true }).waitFor();
    assert.equal(await bulkMenu.locator('[data-bulk-sku="CC-1001"]').isChecked(), true);
    const availabilityStart = availabilityWrites.length;
    await bulkMenu.locator('#bulkDeactivate').click();
    await bulkMenu.locator('#bulkSelectedCount').getByText('0 selected', { exact: true }).waitFor();
    assert.equal(availabilityWrites[availabilityStart]?.Naseem?.['CC-1001'], false);
    await bulkMenu.locator('[data-bulk-sku="CC-1001"]').check();
    await bulkMenu.locator('#bulkActivate').click();
    await bulkMenu.locator('#bulkSelectedCount').getByText('0 selected', { exact: true }).waitFor();
    assert.equal(availabilityWrites.length, availabilityStart + 2);
    assert.equal(availabilityWrites[availabilityStart + 1]?.Naseem?.['CC-1001'], undefined);
    await bulkMenu.getByRole('button', { name: 'Close', exact: true }).click();
    assert.equal(await bulkEdit.isVisible(), false);
    await page.locator('#openArchivedMenuItems').click();
    await bulkMenu.getByRole('heading', { name: 'Archived Items', exact: true }).waitFor();
    await bulkMenu.locator('#closeBulkMenu').click();

    const reviewDraft = page.locator('#menuDraftStatus').getByRole('button', { name: 'Review Draft' });
    assert.equal(await reviewDraft.isVisible(), false);
    await page.locator('#menuSharedActions summary').getByText('Import / Export', { exact: true }).click();
    await page.locator('#menuImportBtn').click();
    await page.locator('#menuImportMode').selectOption('merge');
    await page.locator('#menuImportFile').setInputFiles({ name: 'test-menu.csv', mimeType: 'text/csv',
      buffer: Buffer.from('SKU,Item Name,Category,Price IQD\nCC-1001,Synthetic Burger,Burgers,5000\n') });
    await page.locator('#saveMenuDraftBtn').click();
    await page.locator('#appNoticeOk').click();
    assert.equal(await page.locator('#menuSharedActions details[open]').count(), 0);
    await reviewDraft.click();
    await bulkMenu.getByRole('heading', { name: 'Review Draft', exact: true }).waitFor();
    const publishConfirmation = page.waitForEvent('dialog').then(async dialog => {
      assert.match(dialog.message(), /Publish this Call Center menu draft/);
      await dialog.dismiss();
    });
    await bulkMenu.getByRole('button', { name: 'Publish Draft', exact: true }).click();
    await publishConfirmation;
    assert.ok(await reviewDraft.isVisible());
    const discardConfirmation = page.waitForEvent('dialog').then(dialog => dialog.accept());
    await bulkMenu.getByRole('button', { name: 'Discard Draft', exact: true }).click();
    await discardConfirmation;
    await bulkMenu.waitFor({ state: 'hidden' });
    assert.equal(await reviewDraft.isVisible(), false);
    console.log('PASS selected Call Center items carry into bulk editing, Archived Items opens directly, and draft review follows CSV import');
    const facets = page.locator('#adminCategoryList');
    const channelFilter = page.locator('#adminMenuChannelFilter');
    assert.equal(await facets.getByText('Burgers', { exact: true }).count(), 1);
    assert.equal(await facets.getByText('Old burgers', { exact: true }).count(), 0);
    assert.match(await linked.locator('.cc-menu-catalog-category').textContent(), /Burgers.*Online specials/);
    await channelFilter.selectOption('website');
    await facets.getByRole('button', { name: 'Online specials', exact: true }).click();
    assert.equal(await linked.count(), 1);
    assert.equal(await linked.locator('.cc-menu-catalog-category').textContent(), 'Online specials');
    await channelFilter.selectOption('call');
    await facets.getByRole('button', { name: 'Burgers', exact: true }).click();
    assert.equal(await linked.count(), 1);
    assert.equal(await linked.locator('.cc-menu-catalog-category').textContent(), 'Burgers');
    await channelFilter.selectOption('all');
    assert.equal(await page.locator('#menuSharedActions').getByRole('button', { name: 'Manage Categories', includeHidden: true }).count(), 0);
    const categoriesNav = menuGroup.getByRole('button', { name: 'Categories', exact: true });
    await categoriesNav.click();
    const categories = page.locator('#adminApp .cc-admin-workspace #adminCategories');
    const categoryRows = categories.locator('[data-category-row]');
    await categories.getByRole('heading', { name: 'Categories', exact: true, level: 1 }).waitFor();
    assert.equal(await categoriesNav.getAttribute('aria-current'), 'page');
    assert.equal(await page.locator('#adminPos').isVisible(), false);
    assert.equal(await page.getByRole('dialog').count(), 0);
    assert.equal(await categories.getAttribute('dir'), 'ltr');
    const linkedCategory = categoryRows.filter({ has: page.getByRole('rowheader', { name: 'Burgers', exact: true }) });
    assert.equal(await linkedCategory.count(), 1);
    assert.equal(await linkedCategory.getByRole('button', { name: 'Edit website', exact: true }).count(), 1);
    assert.equal(await categories.locator('#newCategoryName').isVisible(), false);
    assert.equal(await categoryRows.filter({ hasText: 'Old burgers' }).count(), 0);
    await categories.locator('[data-category-filter="inactive"]').click();
    assert.equal(await categoryRows.count(), 1);
    await categoryRows.getByText('Old burgers', { exact: true }).waitFor();
    await categories.locator('[data-category-filter="all"]').click();
    await categories.locator('#categoryManagerSearch').fill('Online specials');
    assert.equal(await categoryRows.count(), 1);
    assert.equal(await categoryRows.getByRole('rowheader').textContent(), 'Online specials');
    await categories.locator('#categoryManagerSearch').fill('');
    const createCategory = async (name, channel) => {
      await categories.locator('#openCategoryCreate').click();
      await categories.locator('#newCategoryName').fill(name);
      await categories.locator('input[name="categoryChannel"][value="' + channel + '"]').check();
      await categories.locator('#addCategoryBtn').click();
      await categories.getByText('Category saved.', { exact: true }).waitFor();
    };
    await createCategory('وجبات الموظفين', 'call');
    assert.equal(siteCategories.some(category => category.name_ar === 'وجبات الموظفين'), false);
    await createCategory('عشاء الموقع', 'website');
    assert.equal(callCategories.includes('عشاء الموقع'), false);
    await createCategory('مشاوي مشتركة', 'both');
    const pair = siteCategories.find(category => category.name_ar === 'مشاوي مشتركة');
    assert.equal(pair.source_category_id, coreCategories.find(category => category.legacy_name === 'مشاوي مشتركة').id);
    const staffCategoryRow = categoryRows.filter({ hasText: 'مشاوي مشتركة' });
    assert.equal(await staffCategoryRow.count(), 1);
    await staffCategoryRow.getByRole('button', { name: 'Edit Call Center', exact: true }).click();
    await categories.locator('#editCallCategoryName').fill('مشاوي الموظفين');
    await categories.locator('#saveCategoryChanges').click();
    await categories.getByText('مشاوي الموظفين', { exact: true }).waitFor();
    assert.equal(pair.source_category_id, coreCategories.find(category => category.legacy_name === 'مشاوي الموظفين').id);
    assert.equal(pair.name_ar, 'مشاوي مشتركة');
    await categoryRows.filter({ hasText: 'مشاوي الموظفين' }).getByRole('button', { name: 'Edit website', exact: true }).click();
    await categories.locator('#editSiteCategoryEn').fill('Website grills');
    await categories.locator('#saveCategoryChanges').click();
    await categories.getByText('Website grills', { exact: true }).waitFor();
    assert.equal(pair.name_en, 'Website grills');
    assert.ok(callCategories.includes('مشاوي الموظفين'));
    const renamedCategoryRow = categoryRows.filter({ hasText: 'مشاوي الموظفين' });
    await renamedCategoryRow.getByRole('button', { name: 'Edit website', exact: true }).click();
    await categories.locator('#editSiteCategoryActive').uncheck();
    await categories.locator('#saveCategoryChanges').click();
    await renamedCategoryRow.getByText('Hidden', { exact: true }).waitFor();
    assert.equal(pair.is_active, false);
    await renamedCategoryRow.getByRole('button', { name: 'Edit website', exact: true }).click();
    await categories.locator('#editSiteCategoryActive').check();
    await categories.locator('#saveCategoryChanges').click();
    await renamedCategoryRow.getByText('Active', { exact: true }).last().waitFor();
    assert.equal(pair.is_active, true);
    assert.equal(await renamedCategoryRow.getByText('Hidden', { exact: true }).count(), 0);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => CCI18N.setLanguage('ar'));
    await categories.getByRole('heading', { name: 'التصنيفات', exact: true, level: 1 }).waitFor();
    assert.equal(await categories.getAttribute('dir'), 'rtl');
    await categories.getByRole('searchbox', { name: 'البحث في التصنيفات' }).waitFor();
    assert(await categories.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await categories.locator('#openCategoryCreate').click();
    await categories.getByRole('heading', { name: 'إضافة تصنيف', exact: true, level: 2 }).waitFor();
    await categories.locator('#backToCategoryList').click();
    await categories.getByRole('searchbox', { name: 'البحث في التصنيفات' }).waitFor();
    await page.locator('#adminSidebarLauncher').click();
    await page.locator('#adminNavigation summary').getByText('القائمة', { exact: true }).waitFor();
    await page.locator('#adminNavigation').getByRole('button', { name: 'القائمة والأسعار', exact: true }).waitFor();
    await page.locator('#adminNavigation [data-atab="modifiers"]').click();
    await categories.waitFor({ state: 'hidden' });
    await page.locator('#adminModifiers').waitFor();
    await page.locator('#adminSidebarLauncher').click();
    await page.locator('#adminNavigation [data-atab="categories"]').click();
    await categories.getByRole('heading', { name: 'التصنيفات', exact: true, level: 1 }).waitFor();
    assert.equal(await page.locator('#adminSidebarLauncher').getAttribute('aria-expanded'), 'false');
    assert.equal(await page.locator('#adminModifiers').isVisible(), false);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.evaluate(() => CCI18N.setLanguage('en'));
    await page.locator('#adminNavigation [data-atab="pos"]').click();
    await linked.getByRole('button', { name: 'Edit', exact: true }).click();
    const modal = page.locator('#menuEditorModal');
    const effective = modal.locator('#editItemWebsiteEffective');
    const saveItem = async () => {
      await modal.locator('#saveMenuItem').click();
      await modal.waitFor({ state: 'hidden' });
    };
    assert.match(await effective.textContent(), /5,000/);
    await modal.getByRole('button', { name: 'Appearance' }).click();
    await modal.getByText('Live POS Preview').waitFor();
    await modal.getByRole('button', { name: 'Copy Appearance to Other Items' }).click();
    await page.locator('#appearanceCopyModal').waitFor();
    await page.locator('#closeAppearanceCopy').click();
    await modal.locator('#editItemBg').fill('#9a2629');
    await modal.locator('#editItemFont').selectOption('18');
    await modal.getByRole('button', { name: /Modifier Groups/ }).first().click();
    await modal.locator('#itemModifierGroupPicker [data-item-group]').waitFor();
    await modal.getByRole('button', { name: 'Item Details' }).click();
    await modal.locator('#editItemPrice').fill('6250');
    await modal.locator('#editItemName').fill('Renamed Synthetic Burger');
    assert.equal(await modal.locator('#editItemWebsiteNameEn').inputValue(), 'Renamed Synthetic Burger');
    assert.equal(await modal.locator('#editItemWebsiteNameAr').inputValue(), 'بركر تجريبي');
    assert.equal(await modal.locator('#editItemWebsiteCategory option[value="qa-old-burgers"]').count(), 0);
    assert.match(await effective.textContent(), /6,250/);
    await saveItem();
    assert.equal(item.base_price, 6250);
    assert.equal(item.name_en, 'Renamed Synthetic Burger');
    assert.equal(item.name_ar, 'بركر تجريبي');
    assert.equal(await linked.getByText('6,250 IQD').count(), 2);
    await linked.getByRole('button', { name: 'Edit', exact: true }).click();
    await modal.locator('#editItemWebsiteOverride').check();
    await modal.locator('#editItemWebsitePrice').fill('6750');
    assert.match(await effective.textContent(), /6,750/);
    await modal.locator('#editItemWebsiteNameAr').fill('بركر تجريبي معدل');
    await modal.locator('#editItemWebsiteCategory').selectOption(pair.id);
    await saveItem();
    assert.equal(item.price_override, 6750);
    assert.equal(item.category_id, pair.id);
    assert.equal(staffMenu.find(row => row.sku === 'CC-1001').category, 'Burgers');
    assert.equal(item.base_price, 6250);
    await linked.getByText('6,750 IQD').waitFor();
    await linked.getByRole('button', { name: 'Edit', exact: true }).click();
    await modal.locator('#editItemWebsiteOverride').uncheck();
    await saveItem();
    assert.equal(item.price_override, null);

    const openNew = async (sku, name) => {
      await page.locator('#addMenuItemBtn').click();
      await modal.locator('#editItemSku').fill(sku);
      await modal.locator('#editItemName').fill(name);
    };
    await openNew('QA-ONLINE-ONLY', 'وجبة خاصة');
    await modal.locator('#editItemCallCenter').uncheck();
    await modal.locator('#editItemWebsite').check();
    await modal.locator('#editItemWebsiteCategory').selectOption(onlineCategory.id);
    await modal.locator('#editItemWebsitePrice').fill('8200');
    await saveItem();
    assert.equal(staffMenu.some(row => row.sku === 'QA-ONLINE-ONLY'), false);
    const onlineOnlyRow = rows.filter({ hasText: 'QA-ONLINE-ONLY' });
    await onlineOnlyRow.getByText('8,200 IQD').waitFor();
    await onlineOnlyRow.getByRole('button', { name: 'Edit', exact: true }).click();
    await modal.locator('#editItemWebsitePrice').fill('8500');
    await saveItem();
    await onlineOnlyRow.getByText('8,500 IQD').waitFor();
    await onlineOnlyRow.getByRole('button', { name: 'List here', exact: true }).click();
    assert.equal(await modal.locator('#editItemCallCenter').isChecked(), true);
    assert.equal(await modal.locator('#editItemWebsite').isChecked(), true);
    await modal.locator('#editItemPrice').fill('7500');
    await saveItem();
    assert.equal(await onlineOnlyRow.count(), 1);
    assert.equal(onlineOnly[0].price, 8500);
    assert.equal(onlineOnly[0].base_sku, 'QA-ONLINE-ONLY');

    await openNew('QA-CALL-ONLY', 'مادة هاتفية');
    await modal.locator('#editItemPrice').fill('5500');
    await saveItem();
    const callOnly = rows.filter({ hasText: 'QA-CALL-ONLY' });
    await callOnly.getByText('5,500 IQD').waitFor();
    assert.equal(onlineOnly.some(row => row.sku === 'QA-CALL-ONLY'), false);
    await callOnly.getByRole('button', { name: 'List here', exact: true }).click();
    await saveItem();
    assert.equal(await callOnly.count(), 1);
    await callOnly.getByText('Same price', { exact: true }).waitFor();

    await openNew('QA-BOTH', 'مادة للقناتين');
    await modal.locator('#editItemWebsite').check();
    await modal.locator('#editItemPrice').fill('3900');
    failWebsiteSave = true;
    await modal.locator('#saveMenuItem').click();
    await modal.getByText(/Call Center saved. Website update failed./).waitFor();
    await saveItem();
    assert.equal(staffMenu.filter(row => row.sku === 'QA-BOTH').length, 1);
    assert.equal(onlineOnly.filter(row => row.sku === 'QA-BOTH').length, 1);
    const both = rows.filter({ hasText: 'QA-BOTH' });
    await both.getByRole('button', { name: 'Edit', exact: true }).click();
    await modal.locator('#editItemWebsite').uncheck();
    await saveItem();
    await both.getByText('Hidden', { exact: true }).waitFor();
    assert.equal(staffMenu.some(row => row.sku === 'QA-BOTH'), true);
    await catalog.locator('#adminProductSearch').fill('QA-ONLINE-ONLY');
    assert.equal(await rows.count(), 1);
    await page.keyboard.press('Control+k');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'adminProductSearch');
    await page.evaluate(() => CCI18N.setLanguage('ar'));
    await catalog.locator('.cc-table-head').getByText('موقع الزبون', { exact: true }).waitFor();
    await page.setViewportSize({ width: 390, height: 844 });
    assert(await catalog.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.evaluate(() => CCI18N.setLanguage('en'));
    console.log('PASS one catalog preserves the full editor, independent categories, item name inheritance, and retry');

    const modifiersNav = page.locator('#adminNavigation [data-atab="modifiers"]');
    await modifiersNav.click();
    assert.equal(await modifiersNav.getAttribute('aria-current'), 'page');
    assert.equal(await page.locator('#adminNavigation [data-customer-channel-tab="modifiers"]').count(), 0);
    const sharedModifiers = page.locator('#modifierSharedCatalog');
    const onlineModifiers = page.locator('#modifierOnlineCatalog');
    const modifierCatalog = page.locator('#modifierChannelCatalog');
    const modifierRow = title => modifierCatalog.locator('[data-modifier-row]').filter({ has: page.getByText(title, { exact: true }) });
    const sharedRow = modifierRow('Shared sides');
    const websiteOnlyRow = modifierRow('Online extras');
    const backToModifiers = page.getByRole('button', { name: 'Back to modifier groups', exact: true });
    await sharedRow.getByText('2 items · Uses Call Center rules', { exact: true }).waitFor().catch(async error => {
      throw new Error(`${error.message}\nModifier catalog: ${await modifierCatalog.innerText()}\nPage errors: ${errors.join('; ')}`);
    });
    await websiteOnlyRow.getByText('1 item · Own settings', { exact: true }).waitFor();
    await sharedRow.getByRole('button', { name: 'Edit group' }).click();
    const sharedChoice = sharedModifiers.locator('[data-option-id="qa-shared-choice"]');
    await sharedModifiers.locator('#modGroupMin').fill('2');
    await sharedModifiers.locator('#modGroupMax').fill('4');
    await sharedModifiers.locator('[data-mod-editor-tab="options"]').click();
    await sharedChoice.locator('[data-opt="maxQuantity"]').fill('2');
    await sharedChoice.locator('[data-opt="price"]').fill('500');
    await sharedModifiers.locator('#saveModifierGroupAllBtn').click();
    await page.locator('#appNoticeMessage').getByText('Modifier group saved.').waitFor();
    await page.locator('#appNoticeOk').click();
    assert.equal(sharedGroup.options[0].repeatable, true);
    assert.equal(sharedGroup.options[0].maxQuantity, 2);
    await backToModifiers.click();
    const assignmentsView = page.getByRole('button', { name: 'Call Center Bulk Assignments', exact: true });
    await assignmentsView.click();
    const assignmentsPanel = page.locator('#modifierAssignmentsPanel');
    await assignmentsPanel.getByRole('heading', { name: 'Modifier Group Assignments', exact: true }).waitFor();
    const assignmentRow = assignmentsPanel.locator('.cc-bulk-assignment-row').filter({ hasText: 'CC-1001' });
    await assignmentRow.getByText('Linked to group', { exact: true }).waitFor();
    await assignmentsPanel.locator('#bulkModifierStatus').selectOption('unassigned');
    assert.equal(await assignmentRow.count(), 0);
    await assignmentsPanel.locator('#bulkModifierStatus').selectOption('assigned');
    await assignmentRow.getByRole('checkbox').check();
    await assignmentsPanel.locator('#bulkModifierAction').selectOption('remove');
    expectedAssignmentWrites.push([]);
    await assignmentsPanel.locator('#applyBulkModifierAssign').click();
    await assignmentsPanel.getByText('Modifier assignments saved.', { exact: true }).waitFor();
    assert.deepEqual(sharedAssignments['CC-1001'], []);
    await assignmentsPanel.locator('#bulkModifierStatus').selectOption('unassigned');
    await assignmentRow.getByText('Unlinked to group', { exact: true }).waitFor();
    await assignmentsPanel.locator('#bulkModifierSelectVisible').click();
    await assignmentsPanel.locator('#bulkModifierAction').selectOption('add');
    expectedAssignmentWrites.push([sharedGroup.id]);
    await assignmentsPanel.locator('#applyBulkModifierAssign').click();
    await assignmentsPanel.getByText('Modifier assignments saved.', { exact: true }).waitFor();
    assert.equal(expectedAssignmentWrites.length, 0);
    assert.deepEqual(sharedAssignments['CC-1001'], [sharedGroup.id]);
    await page.evaluate(() => CCI18N.setLanguage('ar'));
    await assignmentsPanel.getByRole('heading', { name: 'ربط مجموعات الإضافات', exact: true }).waitFor();
    await page.setViewportSize({ width: 390, height: 844 });
    assert(await assignmentsPanel.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.evaluate(() => CCI18N.setLanguage('en'));
    await backToModifiers.click();
    await sharedRow.getByRole('button', { name: 'Website items', exact: true }).click();
    const websiteAssignment = page.locator('#modifierWebsiteAssignments [data-website-item="qa-online-item"]');
    await websiteAssignment.getByText('Inherited from Call Center').waitFor();
    await websiteAssignment.getByRole('combobox').selectOption('hide');
    await websiteAssignment.getByRole('button', { name: 'Save', exact: true }).click();
    await websiteAssignment.getByText('Hidden on website').waitFor();
    assert.equal(websiteAssignments[0].mode, 'hide');
    assert.deepEqual(sharedAssignments['CC-1001'], [sharedGroup.id]);
    await backToModifiers.click();
    const stillVisible = onlineOnly.filter(listing => listing.is_active && sharedAssignments[listing.base_sku]?.includes(sharedGroup.id)).length;
    await sharedRow.getByText(stillVisible + (stillVisible === 1 ? ' item' : ' items') + ' · Uses Call Center rules', { exact: true }).waitFor();
    await sharedRow.getByRole('button', { name: 'Website items', exact: true }).click();
    await websiteAssignment.getByRole('combobox').selectOption('inherit');
    await websiteAssignment.getByRole('button', { name: 'Save', exact: true }).click();
    await websiteAssignment.getByText('Inherited from Call Center').waitFor();
    assert.equal(websiteAssignments.length, 0);
    await backToModifiers.click();
    await websiteOnlyRow.getByRole('button', { name: 'Edit group' }).click();
    assert.equal(await modifiersNav.getAttribute('aria-current'), 'page');
    assert.equal(await page.locator('#newModifierGroupBtn').isVisible(), false);
    const groupSelector = onlineModifiers.getByRole('combobox', { name: 'Modifier group', exact: true });
    await groupSelector.selectOption('qa-online-shared-alias');
    await onlineModifiers.getByText('Choose 2 to 4', { exact: true }).waitFor();
    const inheritedChoice = onlineModifiers.locator('.cc-channel-table-row').filter({ hasText: 'Cabbage salad' });
    assert.match(await inheritedChoice.innerText(), /500 IQD/);
    assert.equal(await inheritedChoice.locator('span').nth(3).innerText(), '2');
    assert.equal(await onlineModifiers.locator('[data-cc-save-group]').count(), 0);
    await page.keyboard.press('Control+k');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'ccModifierGroupSelect');
    await onlineModifiers.getByRole('button', { name: 'Open shared Modifiers' }).click();
    await modifierCatalog.waitFor();
    assert.equal(await onlineModifiers.isVisible(), false);
    await websiteOnlyRow.getByRole('button', { name: 'Edit group' }).click();
    await groupSelector.selectOption(onlineGroup.id);
    assert.equal(await groupSelector.locator('optgroup[label="Online-only groups"] option').count(), 1);
    await onlineModifiers.getByRole('spinbutton', { name: 'Maximum Selections' }).fill('3');
    await onlineModifiers.getByRole('button', { name: 'Save Group' }).click();
    await page.waitForFunction(() => document.querySelector('[data-cc-group-row="qa-online-group"] [data-field="maxSelect"]')?.defaultValue === '3');
    const onlineChoice = onlineModifiers.locator('[data-cc-option-row="qa-online-option"]');
    await onlineChoice.getByRole('spinbutton', { name: 'Extra Price' }).fill('1500');
    await onlineChoice.getByRole('button', { name: 'Save', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('[data-cc-option-row="qa-online-option"] [data-field="priceDelta"]')?.defaultValue === '1500');
    assert.equal(sharedGroup.maxSelect, 4);
    assert.equal(sharedGroup.options[0].price, 500);
    await page.evaluate(() => CCI18N.setLanguage('ar'));
    await page.getByRole('heading', { name: 'الإضافات', exact: true, level: 1 }).waitFor();
    await page.setViewportSize({ width: 390, height: 844 });
    assert(await onlineModifiers.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.evaluate(() => CCI18N.setLanguage('en'));
    await backToModifiers.click();
    await page.locator('#newModifierGroupBtn').click();
    await page.locator('#modifierCreateForm input[value="website"]').check();
    await page.locator('#newModifierNameEn').fill('Website-only test group');
    await page.locator('#newModifierNameAr').fill('مجموعة الموقع التجريبية');
    await page.locator('#modifierCreateForm button[type="submit"]').click();
    await sharedModifiers.getByRole('heading', { name: 'Website-only test group', exact: true }).waitFor();
    assert.equal(await sharedModifiers.locator('[data-mod-editor-tab="assign"]').count(), 0);
    await backToModifiers.click();
    await modifierRow('Website-only test group').getByRole('button', { name: 'Website items', exact: true }).waitFor();
    assert.equal(await modifierRow('Website-only test group').getByRole('button', { name: 'Call Center items', exact: true }).count(), 0);
    console.log('PASS one modifier catalog supports scoped creation, shared rules, and website assignment overrides');

    await page.locator('#adminNavigation summary').filter({ hasText: 'Branches & Delivery' }).click();
    await page.locator('#adminNavigation [data-atab="branch"]').click();
    await page.locator('[data-open-branch="Naseem"]').click();
    const operations=page.locator('#branchLoadAdmin');
    const draftDelay=operations.locator('[data-delay-value]');
    const branchWebsite = page.locator('#branchWebsiteSettings');
    assert.equal(await branchWebsite.isVisible(),false);
    await operations.locator('[data-admin-delay="30"]').click();
    await operations.locator('[data-admin-delay="reset"]').click();
    await operations.locator('[data-admin-delay="15"]').click();
    await operations.locator('[name="maxActive"]').fill('11');
    assert.equal(await draftDelay.textContent(),'15');
    assert.deepEqual(operationWrites,[]);
    await page.locator('[data-bmstep="hours"]').click();
    await page.locator('#hoursTable .hours-row').first().waitFor();
    await page.locator('[data-bmstep="load"]').click();
    assert.equal(await draftDelay.textContent(),'15');
    await operations.locator('[data-save-load]').click();
    await operations.getByText('Operations saved.').waitFor();
    assert.deepEqual(operationWrites,[{maxActive:11,delayMinutes:15}]);
    assert.equal(await draftDelay.textContent(),'15');
    const [capacityCard,delayCard]=await operations.locator('section').evaluateAll(cards=>cards.map(card=>card.getBoundingClientRect().top));
    assert.equal(capacityCard,delayCard);
    await page.evaluate(()=>CCI18N.setLanguage('ar'));
    await operations.getByRole('button',{name:'تصفير التأخير'}).waitFor();
    await page.locator('[data-bmstep="availability"]').getByText('توافر الأصناف').waitFor();
    await page.evaluate(()=>CCI18N.setLanguage('en'));
    await page.locator('[data-bmstep="website"]').click();
    assert.equal(await operations.isVisible(),false);
    const delivery = branchWebsite.getByRole('switch', {name:'Website Delivery'});
    const pickup = branchWebsite.getByRole('switch', {name:'Pickup'});
    const websiteStatus=branchWebsite.getByLabel('Website Status');
    const saveWebsite=branchWebsite.getByRole('button',{name:'Save Website Settings'});
    const publicPhone=branchWebsite.getByRole('textbox',{name:'Public branch support number'});
    assert.equal(await publicPhone.inputValue(),'');
    await publicPhone.fill('abc');
    await saveWebsite.click();
    await branchWebsite.getByText('Enter a branch phone number with 7 to 15 digits.').waitFor();
    assert.equal(await publicPhone.getAttribute('aria-invalid'),'true');
    await publicPhone.fill('+12025550101');
    assert(await delivery.isChecked());
    assert.equal(await delivery.evaluate(input=>input.getBoundingClientRect().width),42);
    assert.equal(await branchWebsite.locator('[data-field="extraDelayMinutes"]').count(),0);
    await branchWebsite.locator('[data-pickup-estimate] b').getByText('45',{exact:true}).waitFor();
    assert.equal(await branchWebsite.locator('.cc-website-delivery-warning').count(),0);
    const onColor=await pickup.evaluate(el=>getComputedStyle(el).backgroundColor);
    await pickup.uncheck();
    const offColor=await pickup.evaluate(el=>getComputedStyle(el).backgroundColor);
    assert.notEqual(onColor,offColor);
    await pickup.locator('xpath=following-sibling::*[1]').getByText('Off',{exact:true}).waitFor();
    await websiteStatus.selectOption('paused');
    await saveWebsite.click();
    await branchWebsite.getByText('Website settings saved.').waitFor();
    assert.deepEqual(websiteBranchWrites.at(-1),[true,false,false]);
    assert.equal(onlineBranch.support_phone,'+12025550101');
    await websiteStatus.selectOption('hidden');
    await saveWebsite.click();
    await branchWebsite.getByText('Website settings saved.').waitFor();
    assert.deepEqual(websiteBranchWrites.at(-1),[false,false,false]);
    await websiteStatus.selectOption('accepting');
    await saveWebsite.click();
    await branchWebsite.getByText('Website settings saved.').waitFor();
    assert.deepEqual(websiteBranchWrites.at(-1),[true,true,false]);
    await page.locator('[data-bmstep="hours"]').click();
    await page.locator('#hoursTable .hours-row').first().waitFor();
    assert.equal(await branchWebsite.isVisible(),false);
    await page.locator('[data-bmstep="website"]').click();
    assert.equal(await pickup.isChecked(), false);
    assert(await delivery.isChecked());
    assert.equal(await publicPhone.inputValue(),'+12025550101');
    await publicPhone.fill('');
    await saveWebsite.click();
    await branchWebsite.getByText('Website settings saved.').waitFor();
    assert.equal(onlineBranch.support_phone,null);
    console.log('PASS branch admin rejects an invalid support number, saves a valid number and clears it');
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>CCI18N.setLanguage('ar'));
    await branchWebsite.getByLabel('حالة الفرع على الموقع').waitFor();
    assert(await page.locator('#branchSettingsRecord').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await page.evaluate(()=>CCI18N.setLanguage('en'));
    await page.setViewportSize({width:1280,height:900});
    await page.locator('#backToBranchList').click();
    await page.locator('[data-open-branch="Saydia"]').click();
    await page.locator('[data-bmstep="website"]').click();
    const deliveryWarning=branchWebsite.getByText('This branch has no active website delivery areas.');
    await deliveryWarning.waitFor();
    await delivery.uncheck();
    await deliveryWarning.waitFor({state:'hidden'});
    await delivery.check();
    await branchWebsite.getByRole('button',{name:'Open Delivery'}).click();
    await page.locator('#deliverySharedPanel').waitFor();
    await page.locator('#adminNavigation [data-atab="branch"]').click();
    await page.locator('[data-open-branch="Naseem"]').click();
    await page.locator('#backToBranchList').click();
    console.log('PASS one saved branch delay, full-width tabs, visible switch states, website status mapping, and the missing-area link');
    const branchRow = page.getByRole('row').filter({has:page.locator('[data-open-branch="Naseem"]')});
    assert.match(await branchRow.innerText(), /Enabled.*Disabled/s);
    assert.equal(await page.locator('#branchManagerModal,#manageBranchesBtn').count(),0);
    const addBranch = page.locator('#startAddBranch');
    const addForm = page.locator('#addBranchForm');
    const inlineBranchForm = page.locator('#branchSettingsRows [data-branch-form]');
    const showInactive = page.locator('#showInactiveBranches');
    await showInactive.check();
    const inactive = page.getByRole('row').filter({hasText:'QA Inactive'});
    await inactive.getByText('Inactive',{exact:true}).waitFor();
    assert.equal(await inactive.getByRole('button').count(),0);
    await showInactive.uncheck();
    await addBranch.click();
    await addForm.locator('#newBranchName').press('Escape');
    await addForm.waitFor({state:'hidden'});
    assert(await addBranch.evaluate(el=>document.activeElement===el));
    await addBranch.click();
    await addForm.locator('#newBranchName').fill('QA Temporary');
    await addForm.locator('#newBranchName').press('Enter');
    const rowFor = name=>page.getByRole('row').filter({has:page.locator('[data-open-branch='+JSON.stringify(name)+']')});
    await rowFor('QA Temporary').getByText('Active',{exact:true}).waitFor();
    await rowFor('QA Temporary').getByRole('button',{name:'Rename'}).click();
    await inlineBranchForm.locator('input[name="name"]').fill('Naseem');
    await inlineBranchForm.getByRole('button',{name:'Save'}).click();
    await inlineBranchForm.getByRole('alert').getByText('Another branch already uses that name').waitFor();
    await inlineBranchForm.locator('input[name="name"]').fill('QA Renamed');
    await inlineBranchForm.getByRole('button',{name:'Save'}).click();
    await rowFor('QA Renamed').waitFor();
    await rowFor('QA Renamed').getByRole('button',{name:'Delete Branch'}).click();
    await inlineBranchForm.getByRole('button',{name:'Cancel'}).click();
    assert.equal(branchWrites.includes('DELETE'),false);
    await rowFor('QA Renamed').getByRole('button',{name:'Delete Branch'}).click();
    await inlineBranchForm.getByRole('button',{name:'Confirm Deletion'}).click();
    await rowFor('QA Renamed').waitFor({state:'detached'});
    assert.deepEqual(branchWrites,['POST','PUT','PUT','DELETE']);
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>CCI18N.setLanguage('ar'));
    await branchRow.getByText('مفعّل',{exact:true}).waitFor();
    await branchRow.getByText('نشط',{exact:true}).waitFor();
    assert(await page.locator('#branchSettingsList').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await page.evaluate(()=>CCI18N.setLanguage('en'));
    await page.setViewportSize({width:1280,height:900});
    console.log('PASS inline branch management, cancel and confirm, duplicate-name recovery, inactive status, and Arabic mobile layout');
    const deliveryAreasNav=page.locator('#adminNavigation [data-atab="areas"]');
    const deliverySettingsNav=page.locator('#adminNavigation [data-atab="delivery-settings"]');
    const deliverySettingsPage=page.locator('#adminDeliverySettings');
    await deliveryAreasNav.click();
    await page.locator('#deliverySharedPanel').waitFor();
    assert.equal(await page.locator('#adminAreas').getByRole('button',{name:'Delivery Settings',exact:true}).count(),0);
    assert.equal(await deliverySettingsPage.isVisible(),false);
    await deliverySettingsNav.click();
    await deliverySettingsPage.getByRole('heading',{name:'Delivery Settings',level:1}).waitFor();
    assert.equal(await page.locator('#adminAreas').isVisible(),false);
    assert.equal(await deliverySettingsNav.getAttribute('aria-current'),'page');
    assert.equal(await deliveryAreasNav.getAttribute('aria-current'),null);
    assert.equal(await page.locator('dialog[open]').count(),0);
    const minimumInput=deliverySettingsPage.getByRole('spinbutton',{name:'Minimum order (IQD)'});
    const minimumValue=deliverySettingsPage.locator('#ccDeliveryMinimumValue');
    const saveMinimum=deliverySettingsPage.getByRole('button',{name:'Save Minimum'});
    await minimumValue.filter({hasText:/^No minimum order$/}).waitFor();
    await minimumInput.fill('2750');
    await saveMinimum.click();
    await minimumValue.filter({hasText:/^2,750 IQD$/}).waitFor();
    await minimumInput.fill('0');
    await saveMinimum.click();
    await minimumValue.filter({hasText:/^No minimum order$/}).waitFor();
    const providerRow=deliverySettingsPage.locator('article[data-cc-provider-row="qa-provider"]');
    const providerType=providerRow.getByRole('combobox',{name:'Type'});
    const editProvider=providerRow.getByRole('button',{name:'Edit',exact:true});
    await providerRow.getByRole('heading',{name:'Demo Provider'}).waitFor();
    assert.equal(await providerType.isVisible(),false);
    await editProvider.click();
    assert.deepEqual(await providerType.locator('option').evaluateAll(options => options.map(option => option.value)), ['in_house', 'third_party', 'pickup']);
    const providerBuffer=providerRow.getByRole('spinbutton',{name:'Company-specific extra time (minutes)'});
    await providerBuffer.fill('12');
    failProviderSave=true;
    await providerRow.getByRole('button',{name:'Save',exact:true}).click();
    await providerRow.getByRole('status').filter({hasText:'Unable to save'}).waitFor();
    assert.equal(await providerBuffer.inputValue(),'12');
    failProviderSave=false;
    await providerRow.getByRole('checkbox',{name:'Active',exact:true}).uncheck();
    await providerRow.getByRole('button',{name:'Save',exact:true}).click();
    await providerRow.getByText('Inactive',{exact:true}).waitFor();
    assert.equal(await providerBuffer.isVisible(),false);
    assert.equal(providerWrites[0].contactLabel,'Existing contact');
    assert.equal(deliveryProviders[0].eta_buffer_minutes,12);
    const addProvider=deliverySettingsPage.getByRole('button',{name:'Add Company',exact:true}).first();
    const newProviderForm=deliverySettingsPage.locator('#ccNewProviderEditor');
    assert.equal(await newProviderForm.isVisible(),false);
    await addProvider.click();
    await newProviderForm.getByRole('textbox',{name:'Company code'}).fill('discard');
    await newProviderForm.getByRole('button',{name:'Cancel'}).click();
    await addProvider.click();
    assert.equal(await newProviderForm.getByRole('textbox',{name:'Company code'}).inputValue(),'');
    await newProviderForm.getByRole('textbox',{name:'Company code'}).fill('qa_couriers');
    await newProviderForm.getByRole('textbox',{name:'English name'}).fill('QA Couriers');
    await newProviderForm.getByRole('textbox',{name:'Arabic name'}).fill('شركة توصيل تجريبية');
    await newProviderForm.getByRole('combobox',{name:'Type'}).selectOption('third_party');
    await newProviderForm.getByRole('button',{name:'Add Company'}).click();
    await deliverySettingsPage.getByRole('heading',{name:'QA Couriers'}).waitFor();
    assert.equal(await newProviderForm.isVisible(),false);
    assert.equal(providerWrites.length,2);
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>CCI18N.setLanguage('ar'));
    await minimumValue.filter({hasText:/^بدون حد أدنى$/}).waitFor();
    await deliverySettingsPage.getByRole('heading',{name:'شركات التوصيل',exact:true}).waitFor();
    await providerRow.getByRole('button',{name:'تعديل',exact:true}).click();
    await providerRow.getByRole('spinbutton',{name:'وقت إضافي خاص بشركة التوصيل (بالدقائق)'}).waitFor();
    assert.equal(await deliverySettingsPage.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
    assert.equal(await page.locator('dialog[open]').count(),0);
    await page.evaluate(()=>CCI18N.setLanguage('en'));
    await page.setViewportSize({width:1280,height:900});
    console.log('PASS Delivery Settings minimum, inline provider add/edit/cancel, save recovery, and Arabic mobile layout');
    await deliveryAreasNav.click();
    await page.locator('[data-website-area-edit="qa-inactive-area"]').click();
    await page.locator('#areaWebsiteSettings').getByText(/This shared route is inactive/).waitFor();
    assert.equal(await page.locator('#areaRoutingFields').isVisible(), false);
    await page.locator('#backToDeliveryAreas').click();
    await page.locator('[data-area-edit="qa-area"]').click();
    const areaCard = page.locator('#areaWebsiteSettings');
    await page.locator('#deliveryBoundaryPreviewMap.leaflet-container').waitFor();
    assert.equal(await page.locator('#zoneFee').inputValue(), '2000');
    assert.equal(await page.locator('#zoneEta').inputValue(), '45');
    assert.equal(await areaCard.locator('[data-field="deliveryFee"],[data-field="baseEtaMinutes"],[data-field="primaryBranchId"]').count(), 0);
    await areaCard.getByRole('switch', {name:'Visible on Customer Web'}).uncheck();
    await areaCard.getByLabel('Minimum order').fill('7000');
    await areaCard.getByRole('button', {name:'Save Website Settings'}).click();
    await areaCard.getByText('Website settings saved.').waitFor();
    await page.locator('#backToDeliveryAreas').click();
    const areaRow = page.getByRole('row').filter({has:page.locator('[data-area-edit="qa-area"]')});
    await areaRow.getByText('Hidden',{exact:true}).waitFor();
    await page.locator('[data-area-edit="qa-area"]').click();
    assert.equal(await areaCard.getByLabel('Minimum order').inputValue(),'7000');
    console.log('PASS branch website switches save independently and each delivery area has one routing editor and one website settings section');
    assert.equal(await page.locator('[data-backup-rank-for="Harithiya"]').inputValue(), '1');
    await page.locator('[data-backup-rank-for="Harithiya"]').waitFor();
    await page.locator('#openDeliveryBoundary').click();
    const map = page.locator('#deliveryBoundaryMap.leaflet-container');
    await map.waitFor();
    await page.locator('#deliveryBoundaryBranches [data-closed="true"]').filter({ hasText: /Naseem/ }).waitFor();
    await map.click({ position: { x: 200, y: 100 } });
    await map.click({ position: { x: 305, y: 100 } });
    await map.click({ position: { x: 250, y: 210 } });
    assert.equal(await map.locator('.delivery-boundary-vertex').count(), 3);
    await page.locator('#deliveryBoundaryTest').click();
    await map.click({ position: { x: 250, y: 135 } });
    assert.equal(await page.locator('#deliveryBoundaryStatus').textContent(), 'Inside this boundary.', errors.join('\n'));
    const routeStatus = page.locator('#deliveryBoundaryRouteStatus');
    const routeDetails = page.locator('#deliveryBoundaryRouteDetails');
    await routeStatus.getByText(/Draft boundary preview.*Naseem closed this area/).waitFor();
    assert.deepEqual(await routeDetails.locator('dd').allTextContents(), ['Harithiya','2,000 IQD','55 min']);
    assert.equal(mapRouteChecks.at(-1).published, false);
    mapRouteState = 'unavailable';
    await map.click({ position: { x: 250, y: 135 } });
    await routeStatus.getByText(/no backup is available/).waitFor();
    assert.equal(await routeDetails.locator('dd').count(), 0);
    mapRouteState = 'primary';
    await map.click({ position: { x: 250, y: 135 } });
    await routeStatus.getByText(/Primary branch available/).waitFor();
    assert.deepEqual(await routeDetails.locator('dd').allTextContents(), ['Naseem','2,000 IQD','45 min']);
    const checkCount = mapRouteChecks.length;
    await map.click({ position: { x: 150, y: 135 } });
    assert.equal(await page.locator('#deliveryBoundaryStatus').textContent(), 'Outside this boundary.');
    assert.equal(await routeDetails.locator('dd').count(), 0);
    assert.equal(mapRouteChecks.length, checkCount);
    assert.equal(await page.locator('#publishDeliveryBoundary').isEnabled(), false);
    await page.locator('#saveDeliveryBoundary').click();
    await page.locator('#deliveryBoundaryStatus').filter({ hasText: 'Boundary draft saved.' }).waitFor();
    assert.equal(boundary.publishedAt, null);
    await page.locator('#deliveryBoundaryConflicts').getByText('Overlaps published areas: Nearby area', { exact: true }).waitFor();
    assert.equal(await map.locator('.delivery-boundary-overlap').count(), 1);
    assert.equal(await page.locator('#publishDeliveryBoundary').isDisabled(), true);
    checkOverlaps = false;
    await page.locator('#deliveryBoundaryRecheck').click();
    page.once('dialog', confirmation => confirmation.accept());
    await page.locator('#publishDeliveryBoundary').click();
    await page.locator('#deliveryBoundaryConflicts').getByText('Overlaps published areas: Nearby area', { exact: true }).waitFor();
    assert.equal(boundary.publishedAt, null);
    await page.locator('#deliveryBoundaryRecheck').click();
    page.once('dialog', confirmation => confirmation.accept());
    await page.locator('#publishDeliveryBoundary').click();
    await page.locator('#deliveryBoundaryStatus').getByText('Boundary published.', { exact: true }).waitFor();
    assert.deepEqual(boundary.publishedVertices, boundary.vertices);
    await page.locator('#closeDeliveryBoundary').click();
    await page.locator('#openDeliveryBoundary').click();
    await page.waitForFunction(() => document.querySelectorAll('#deliveryBoundaryMap .delivery-boundary-vertex').length === 3);
    await page.locator('#deliveryBoundaryPublication').getByText('Published for online delivery.').waitFor();
    await page.locator('#deliveryBoundaryTest').click();
    const middle = await map.locator('.delivery-boundary-vertex').evaluateAll(markers => {
      const boxes = markers.map(marker => marker.getBoundingClientRect());
      return { x: boxes.reduce((sum, box) => sum + box.x + box.width / 2, 0) / boxes.length,
        y: boxes.reduce((sum, box) => sum + box.y + box.height / 2, 0) / boxes.length };
    });
    await page.mouse.click(middle.x, middle.y);
    await routeStatus.getByText(/Published boundary.*Primary branch available/).waitFor();
    assert.equal(mapRouteChecks.at(-1).published, true);
    mapRouteState = 'overlap';
    await page.mouse.click(middle.x, middle.y);
    await page.locator('#deliveryBoundaryStatus').getByText(/more than one published area/).waitFor();
    assert.equal(await routeDetails.locator('dd').count(), 0);
    page.once('dialog', confirmation => confirmation.accept());
    await page.locator('#unpublishDeliveryBoundary').click();
    await page.locator('#deliveryBoundaryStatus').getByText('Boundary unpublished.', { exact: true }).waitFor();
    assert.equal(boundary.publishedAt, null);
    await page.locator('#closeDeliveryBoundary').click();
    await page.locator('#deliveryBoundaryPreviewStatus').getByText('Draft boundary',{exact:true}).waitFor();
    console.log('PASS Delivery Settings highlights named overlaps, blocks a conflicting publish, and publishes after a clean check');
    console.log('PASS map route preview shows primary, backup, no available branch, fee and ETA, and verifies a published pin');

    await page.setViewportSize({width:390,height:844});
    await page.evaluate(() => CCI18N.setLanguage('ar'));
    await page.locator('#areaRoutingRecord').getByRole('heading', {name:'حدود المنطقة'}).waitFor();
    await page.locator('#areaWebsiteSettings').getByRole('switch',{name:'إظهار المنطقة في موقع الطلبات'}).waitFor();
    await page.locator('#deliveryBoundaryPreviewStatus').getByText('مسودة الحدود',{exact:true}).waitFor();
    assert.equal(await page.locator('#areaRoutingRecord').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
    await page.evaluate(() => CCI18N.setLanguage('en'));
    await page.setViewportSize({width:1280,height:900});

    const timeoutPanel = page.locator('#branchResponseTimeoutPanel');
    const timeoutEnabled = page.locator('#branchResponseTimeoutEnabled');
    const timeoutMinutes = page.locator('#branchResponseTimeoutMinutes');
    await deliverySettingsNav.click();
    await timeoutEnabled.waitFor();
    await page.waitForFunction(() => document.getElementById('branchResponseTimeoutMinutes').value === '2');
    assert(await timeoutEnabled.isChecked());
    assert(await timeoutPanel.getByRole('switch',{name:'Automatic reassignment'}).evaluate(toggle=>toggle.offsetWidth>toggle.offsetHeight));
    await timeoutEnabled.uncheck();
    await timeoutMinutes.fill('4');
    await timeoutPanel.getByRole('button', { name: 'Save Settings' }).click();
    await timeoutPanel.getByRole('status').filter({ hasText: 'Settings saved.' }).waitFor();
    await deliveryAreasNav.click();
    await page.locator('#deliverySharedPanel').waitFor();
    assert.equal(await page.locator('#areaRoutingRecord').isVisible(),false);
    await deliverySettingsNav.click();
    await page.waitForFunction(() => !document.getElementById('branchResponseTimeoutEnabled').matches(':disabled'));
    assert.equal(await timeoutMinutes.inputValue(), '4');
    assert.equal(await timeoutEnabled.isChecked(), false);
    timeoutConflict = true;
    await timeoutMinutes.fill('6');
    await timeoutPanel.getByRole('button', { name: 'Save Settings' }).click();
    await timeoutPanel.getByRole('button', { name: 'Reload Settings' }).click();
    await page.waitForFunction(() => document.getElementById('branchResponseTimeoutMinutes').value === '5');
    assert(await timeoutEnabled.isChecked());
    await page.evaluate(() => CCI18N.setLanguage('ar'));
    await deliverySettingsPage.getByRole('heading',{name:'إعدادات التوصيل',level:1}).waitFor();
    await timeoutPanel.getByRole('heading', { name: 'التحويل عند عدم ردّ الفرع' }).waitFor();
    assert.equal(await deliverySettingsNav.getAttribute('aria-current'),'page');
    await page.evaluate(() => CCI18N.setLanguage('en'));
    console.log('PASS Admin changes the duration, disables automatic reassignment, reloads stale settings, and sees Arabic labels');

    const rulesNav=page.locator('#adminNavigation [data-customer-channel-tab="overview"]');
    const rulesPage=page.locator('#adminCustomerChannel');
    await page.locator('#adminNavigation details:not([open]) summary').getByText('Online Ordering',{exact:true}).click();
    await rulesNav.click();
    await rulesPage.getByRole('heading',{name:'Online Ordering Rules',level:1}).waitFor();
    assert.equal(await rulesNav.getAttribute('aria-current'),'page');
    assert.equal(await rulesPage.locator('.cc-channel-summary').count(),0);
    assert.equal(await rulesPage.locator('.cc-channel-explainer').count(),0);
    assert.equal(await rulesPage.locator('#customerChannelIsolationBadge').isVisible(),false);
    const rulesForm=rulesPage.locator('#ccOnlineOrderingRulesForm');
    const ruleStatus=rulesForm.locator('#ccOrderingRulesStatus');
    const acceptOnline=rulesForm.getByRole('switch',{name:'Accept website orders'});
    const scheduleOnline=rulesForm.getByRole('switch',{name:'Allow delivery at a later time'});
    const useBranchStock=rulesForm.getByRole('switch',{name:'Use the branch’s sold-out status'});
    const saveRules=rulesForm.getByRole('button',{name:'Save Changes',exact:true});
    const ruleDraft=rulesForm.getByText('This change takes effect after saving.',{exact:true});
    await ruleStatus.filter({hasText:/^Ordering is open$/}).waitFor();
    assert.equal(await acceptOnline.isChecked(),true);
    assert.equal(await scheduleOnline.isChecked(),false);
    assert.equal(await useBranchStock.isChecked(),true);
    await acceptOnline.uncheck();
    await ruleDraft.waitFor();
    assert.equal(await ruleStatus.innerText(),'Ordering is open');
    assert.equal(onlineActive,true);
    await scheduleOnline.check();
    await useBranchStock.uncheck();
    await rulesForm.getByRole('textbox',{name:'English name'}).fill('QA Website');
    await rulesForm.getByRole('textbox',{name:'Arabic name'}).fill('موقع تجريبي');
    failOrderingRulesSave=true;
    await saveRules.click();
    await rulesForm.getByRole('status').filter({hasText:'Unable to save'}).waitFor();
    assert.equal(await ruleStatus.innerText(),'Ordering is open');
    assert.equal(await rulesForm.getByRole('textbox',{name:'Arabic name'}).inputValue(),'موقع تجريبي');
    failOrderingRulesSave=false;
    await saveRules.click();
    await ruleStatus.filter({hasText:/^Ordering is paused$/}).waitFor();
    assert.equal(await ruleDraft.isVisible(),false);
    assert.deepEqual(orderingRulesWrites[0],{nameEn:'QA Website',nameAr:'موقع تجريبي',active:false,
      allowScheduledOrders:true,inheritPhysicalAvailability:false});
    await Promise.all([
      page.waitForResponse(response=>response.url().endsWith('/city-center-customer-admin-api/bootstrap')&&response.ok()),
      rulesPage.getByRole('button',{name:'Refresh',exact:true}).click()
    ]);
    await ruleStatus.filter({hasText:/^Ordering is paused$/}).waitFor();
    assert.equal(await scheduleOnline.isChecked(),true);
    assert.equal(await useBranchStock.isChecked(),false);
    await acceptOnline.check();
    await saveRules.click();
    await ruleStatus.filter({hasText:/^Ordering is open$/}).waitFor();
    assert.equal(onlineActive,true);
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>CCI18N.setLanguage('ar'));
    await rulesPage.getByRole('heading',{name:'قواعد الطلب أونلاين',level:1}).waitFor();
    await rulesForm.getByRole('switch',{name:'استقبال طلبات الموقع'}).waitFor();
    await rulesForm.getByRole('heading',{name:'اسم قناة الطلبات'}).waitFor();
    assert.equal(await ruleStatus.innerText(),'الطلبات مفتوحة');
    assert.equal(await rulesForm.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
    assert.equal(await page.locator('dialog[open]').count(),0);
    await page.evaluate(()=>CCI18N.setLanguage('en'));
    await page.setViewportSize({width:1280,height:900});
    console.log('PASS Online Ordering Rules saves pause/reopen, scheduling, branch availability, and names, with Arabic mobile and failed-save recovery');

    const orderComplaintNav=page.locator('#adminNavigation > [data-atab="settings"]');
    const staffNav=page.locator('#adminNavigation details').filter({ has: page.locator('summary').getByText('Staff',{exact:true}) });
    assert.deepEqual(await staffNav.locator('button[data-atab]').evaluateAll(buttons=>buttons.map(button=>button.dataset.atab)),['users']);
    await orderComplaintNav.click();
    const orderComplaintSettings=page.locator('#adminSettings');
    await orderComplaintSettings.getByRole('heading',{name:'Order and Complaint Settings',level:1}).waitFor();
    assert.equal(await orderComplaintNav.getAttribute('aria-current'),'page');
    for (const [tab, panel] of [
      ['complaints','adminComplaints'], ['reasons','adminBranchReasons'], ['order-rejections','adminOrderRejectionReasons'],
      ['modification-rejections','adminModificationRejectionReasons'], ['failed-deliveries','adminFailedDeliveryReasons']
    ]) {
      await orderComplaintSettings.locator(`[data-settings-tab="${tab}"]`).click();
      await orderComplaintSettings.locator(`#${panel}`).waitFor();
      assert.equal(await orderComplaintSettings.locator('.cc-settings-panel:visible').count(),1);
    }
    await page.locator('#adminNavigation [data-atab="home"]').click();
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>CCI18N.setLanguage('ar'));
    await page.locator('#adminSidebarLauncher').click();
    assert.equal(await orderComplaintNav.innerText(),'إعدادات الطلبات والشكاوى');
    await orderComplaintNav.click();
    await orderComplaintSettings.getByRole('heading',{name:'إعدادات الطلبات والشكاوى',level:1}).waitFor();
    assert.notEqual(await page.locator('#adminSidebarDrawer').getAttribute('inert'),null);
    await page.evaluate(()=>CCI18N.setLanguage('en'));
    await page.setViewportSize({width:1280,height:900});
    console.log('PASS Order and Complaint Settings is a direct sidebar entry with all five tabs and Arabic mobile access');

    await page.locator('#adminNavigation [data-atab="home"]').click();
    await page.locator('#adminHome').waitFor();

    const popupPromise = page.waitForEvent('popup');
    await page.locator('#adminContinueStorefront').click();
    const popup = await popupPromise;
    await popup.waitForLoadState();
    assert.equal(popup.url(), editorUrl);
    await popup.close();
    const quickLink=page.locator('#adminNavigation [data-customer-admin-url$="/quick-settings"]');
    if(!(await quickLink.isVisible()))await quickLink.locator('xpath=ancestor::details[1]/summary').click();
    const [quickPopup]=await Promise.all([page.waitForEvent('popup'),quickLink.click()]);
    await quickPopup.waitForLoadState();
    assert.equal(quickPopup.url(),editorUrl+'/quick-settings');
    await quickPopup.close();
    console.log('PASS Admin opens the draft editor from Home and the quick editor from the sidebar');

    onlineActive = false;
    hasDraft = false;
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await page.locator('#adminOrderingStatus[data-state="paused"]').waitFor();
    assert.equal(await page.locator('#adminStorefrontDraft').isVisible(), false);
    await page.evaluate(() => CCI18N.setLanguage('ar'));
    await page.getByRole('heading', { name: 'الصفحة الرئيسية للإدارة' }).waitFor();
    assert.match(await page.locator('#adminOrderingStatus').innerText(), /متوقفة/);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#adminSidebarLauncher').click();
    assert.equal(await page.locator('#adminSidebarDrawer').getAttribute('inert'), null);
    await page.keyboard.press('Escape');
    assert.notEqual(await page.locator('#adminSidebarDrawer').getAttribute('inert'), null);
    assert(await page.locator('#adminHome').evaluate(home => home.scrollWidth <= home.clientWidth + 1));
    await page.evaluate(() => CCI18N.setLanguage('en'));
    console.log('PASS publish status refreshes, Arabic works, and the mobile drawer closes accessibly');

    await page.setViewportSize({ width: 1280, height: 900 });
    await logout();
    let before = homeRequests;
    await login('agent');
    await page.locator('#callApp').waitFor();
    assert.equal(await page.locator('body').evaluate(el => getComputedStyle(el).getPropertyValue('--admin-blue')), '');
    await page.locator('[data-call-nav="new-order"]').waitFor();
    await page.locator('#todayLiveOrders [data-branch-response-alert]').filter({ hasText: 'Branch did not respond.' }).waitFor();
    await page.locator('#todayLiveOrders [data-branch-response-alert]').filter({ hasText: 'The branch device is offline.' }).waitFor();
    const dashboardRetry = page.locator('#todayLiveOrders [data-retry-backup-order="qa-branch-unavailable"]');
    const notice = page.locator('#appNoticeMessage');
    const closeNotice = () => page.locator('#appNoticeOk').click();
    await dashboardRetry.click();
    await notice.filter({ hasText: 'could not fulfill all items and options' }).waitFor();
    await closeNotice();
    await page.locator('#dashboardViewAllOrders').click();
    await page.locator('#liveOrders [data-branch-response-alert]').filter({ hasText: 'The branch device is offline.' }).waitFor();
    const listRetry = page.locator('#liveOrders [data-retry-backup-order="qa-branch-unavailable"]');
    await listRetry.click();
    await notice.filter({ hasText: 'Could not check backup branches' }).waitFor();
    await closeNotice();
    await listRetry.click();
    await notice.filter({ hasText: 'Order sent to backup branch Jadriya Mall.' }).waitFor();
    await closeNotice();
    await listRetry.waitFor({ state: 'detached' });
    assert.notEqual(backupCommands[0], backupCommands[1]);
    assert.equal(backupCommands[1], backupCommands[2]);
    const staleRetry = page.locator('#liveOrders [data-retry-backup-order="qa-branch-timeout"]');
    await staleRetry.click();
    await notice.filter({ hasText: 'Order status updated: ACCEPTED.' }).waitFor();
    await closeNotice();
    await staleRetry.waitFor({ state: 'detached' });
    console.log('PASS agents can retry a backup with stock feedback, safely resend a lost request, and see acceptance win');
    assert.equal(await page.locator('#adminApp').isVisible(), false);
    assert.equal(homeRequests, before);
    await verifyRejectedEditNotice(page);
    await logout();
    before = homeRequests;
    await login('supervisor');
    try {
      await page.locator('#adminBranch').waitFor();
    } catch (error) {
      const loginState = await page.evaluate(() => ({
        role: currentRole(),
        view: state.page,
        adminTab: state.adminTab,
        access: !document.getElementById('accessHome').classList.contains('hidden'),
        notice: !document.getElementById('appNoticeModal').classList.contains('hidden')
          ? document.getElementById('appNoticeMessage')?.textContent : '',
      }));
      throw new Error(`Supervisor login did not open branch management: ${JSON.stringify(loginState)}. Page errors: ${errors.join('; ')}`, { cause: error });
    }
    assert.equal(await page.locator('#adminHome').isVisible(), false);
    assert.equal(homeRequests, before);
    assert.deepEqual(errors, []);
    console.log('PASS agents keep the current Dashboard and supervisors keep their existing access');
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
