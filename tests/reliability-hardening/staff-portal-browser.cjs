// Exercise actual staff routing and controls with synthetic responses and external traffic blocked.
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
  const host = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ headless: true, ...(process.env.CC_BROWSER ? { executablePath: process.env.CC_BROWSER } : {}) });
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const errors = [];
    let homeRequests = 0;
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
    const onlineArea = { id: 'qa-online-area', area: testArea.area, source_route_id: 'qa-route-uuid', name_en: testArea.area,
      name_ar: 'منطقة تجريبية', primary_branch_id: 'qa-branch', delivery_fee: 2000, base_eta_minutes: 45,
      online_enabled: true, active: true, minimum_order: 0 };
    let boundary = { vertices: [], updatedAt: null };
    let item = { id: 'qa-online-item', sku: 'CC-1001', base_sku: 'CC-1001', base_price: 5000, price: 5000,
      price_override: null, name_en: 'Synthetic Burger', name_ar: 'بركر تجريبي',
      is_active: true, updated_at: '2026-11-27T12:00:00Z' };

    await context.addInitScript(() => localStorage.setItem('cc_ui_language', 'en'));
    await context.route('**/*', route => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.origin === host) return route.continue();
      if (url.toString() === editorUrl) return route.fulfill({ contentType: 'text/html', body: '<title>Test editor destination</title>' });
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
        return route.fulfill({ json: {
          settings: { active: onlineActive },
          areas: [onlineArea], branches: [{ id: 'qa-branch', legacy_name: 'Naseem' }],
          theme: { draft_config: draft, published_config: published, published_at: '2026-11-26T12:00:00Z',
            draft_updated_at: hasDraft ? '2026-11-27T12:00:00Z' : '2026-11-26T12:00:00Z' }
        } });
      }
      if (endpoint === 'item-pricing') {
        assert.equal(token, 'qa-admin');
        if (req.method() === 'POST') {
          const body = req.postDataJSON();
          assert.equal(body.updatedAt, item.updated_at);
          item = { ...item, price_override: body.priceOverride, price: body.priceOverride ?? item.base_price,
            name_ar: body.nameAr, updated_at: '2026-11-27T12:00:01Z' };
        } else assert.equal(url.searchParams.get('sku'), 'CC-1001');
        return route.fulfill({ json: { item } });
      }
      if (endpoint === 'delivery-boundary') {
        assert.equal(token, 'qa-admin');
        if (req.method() === 'POST') {
          const request = req.postDataJSON();
          assert.equal(request.areaKey, testArea.id);
          assert.equal(request.updatedAt, boundary.updatedAt);
          assert.equal(request.vertices.length, 3);
          boundary = { vertices: request.vertices, updatedAt: '2026-11-27T12:00:00Z' };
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
      if (endpoint === 'bootstrap') return route.fulfill({ json: { user: users[token],
        state: { cc74_menu: [{sku:'CC-1001',name:'Synthetic Burger',category:'Burgers',price:5000}],
          ...(token === 'qa-agent' ? { cc6_orders: waitingOnline } : {}),
          cc6_area_routes: [testArea], cc6_branch_load: { Naseem: { areaOverrides: { [testArea.id]: { closed: true } } } } },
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
    await page.locator('#adminNavigation summary').filter({ hasText: 'Menu & Pricing' }).click();
    await page.locator('#adminNavigation [data-atab="pos"]').click();
    await page.locator('#adminPos').waitFor();
    assert.equal(await page.locator('#adminNavigation [data-atab="pos"]').getAttribute('aria-current'), 'page');
    await page.locator('[data-edit-menu="CC-1001"]').click();
    const pricing = page.locator('#menuOnlinePricing');
    await pricing.locator('form').waitFor();
    assert.match(await pricing.locator('[data-pricing-effective]').textContent(), /5,000/);
    await page.locator('#editItemPrice').fill('6250');
    assert.match(await pricing.locator('[data-pricing-effective]').textContent(), /6,250/);
    await pricing.locator('[data-field="override"]').check();
    await pricing.locator('[data-field="overridePrice"]').fill('6750');
    assert.match(await pricing.locator('[data-pricing-effective]').textContent(), /6,750/);
    await pricing.locator('[data-field="nameAr"]').fill('بركر تجريبي معدل');
    await pricing.getByRole('button', { name: 'Save Online Ordering' }).click();
    await pricing.getByText('Online settings saved.').waitFor();
    assert.equal(item.price_override, 6750);
    await pricing.locator('[data-field="override"]').uncheck();
    await pricing.getByRole('button', { name: 'Save Online Ordering' }).click();
    await pricing.getByText('Online settings saved.').waitFor();
    assert.equal(item.price_override, null);
    await page.locator('#closeMenuEditor').click();
    console.log('PASS the Admin item editor previews shared pricing and saves or clears an online override');

    await page.locator('#adminNavigation summary').filter({ hasText: 'Branches & Delivery' }).click();
    await page.locator('#adminNavigation [data-atab="areas"]').click();
    await page.locator('[data-delivery-view="delivery"]').click();
    const onlineDelivery = page.locator('#deliveryChannelHost');
    await onlineDelivery.getByRole('heading', { name: 'Online Delivery Areas' }).waitFor();
    assert.equal(await onlineDelivery.locator('[data-field="deliveryFee"]').getAttribute('readonly'), '');
    await page.locator('[data-delivery-view="shared"]').click();
    await page.locator('[data-area-edit="qa-area"]').click();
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
    await page.locator('#saveDeliveryBoundary').click();
    await page.locator('#deliveryBoundaryStatus').filter({ hasText: 'Boundary draft saved.' }).waitFor();
    await page.locator('#closeDeliveryBoundary').click();
    await page.locator('#openDeliveryBoundary').click();
    await page.waitForFunction(() => document.querySelectorAll('#deliveryBoundaryMap .delivery-boundary-vertex').length === 3);
    await page.locator('#closeDeliveryBoundary').click();
    await page.locator('#closeAreaDrawer').click();
    console.log('PASS Delivery Settings shows shared values and drafts an area boundary without changing branch closures');

    const timeoutTab = page.locator('[data-delivery-view="response-timeout"]');
    const timeoutPanel = page.locator('#branchResponseTimeoutPanel');
    const timeoutEnabled = page.locator('#branchResponseTimeoutEnabled');
    const timeoutMinutes = page.locator('#branchResponseTimeoutMinutes');
    await timeoutTab.click();
    await timeoutEnabled.waitFor();
    await page.waitForFunction(() => document.getElementById('branchResponseTimeoutMinutes').value === '2');
    assert(await timeoutEnabled.isChecked());
    await timeoutEnabled.uncheck();
    await timeoutMinutes.fill('4');
    await timeoutPanel.getByRole('button', { name: 'Save Settings' }).click();
    await timeoutPanel.getByRole('status').filter({ hasText: 'Settings saved.' }).waitFor();
    await page.locator('[data-delivery-view="shared"]').click();
    await timeoutTab.click();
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
    await timeoutPanel.getByRole('heading', { name: 'مهلة استجابة الفرع' }).waitFor();
    await page.evaluate(() => CCI18N.setLanguage('en'));
    console.log('PASS Admin changes the duration, disables automatic reassignment, reloads stale settings, and sees Arabic labels');

    await page.locator('#adminNavigation [data-atab="home"]').click();
    await page.locator('#adminHome').waitFor();

    const popupPromise = page.waitForEvent('popup');
    await page.locator('#adminContinueStorefront').click();
    const popup = await popupPromise;
    await popup.waitForLoadState();
    assert.equal(popup.url(), editorUrl);
    await popup.close();
    console.log('PASS Admin lands in the Sidebar Home, sees the draft, and opens the existing editor');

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
