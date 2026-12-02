import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';

const dist = path.resolve(import.meta.dirname, '../dist');
const netlifyHeaders = await fs.readFile(path.join(dist, '_headers'), 'utf8');
const policy = netlifyHeaders.match(/Content-Security-Policy: (.+)/)?.[1];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp' };
const host = createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const file = path.resolve(dist, '.' + pathname);
  if (policy) response.setHeader('Content-Security-Policy', policy);
  if (file !== dist && !file.startsWith(dist + path.sep)) return response.writeHead(404).end();
  try {
    response.setHeader('content-type', types[path.extname(file)] ?? 'application/octet-stream');
    response.end(await fs.readFile(file));
  } catch {
    response.setHeader('content-type', 'text/html');
    response.end(await fs.readFile(path.join(dist, 'index.html')));
  }
});
await new Promise(resolve => host.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + host.address().port;
const exe = process.env.CC_BROWSER_EXE || (process.platform === 'win32' ? 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe' : undefined);
const browser = await chromium.launch(exe ? { executablePath: exe, headless: true, ignoreDefaultArgs: ['--headless=old'], args: ['--headless=new'] } : {});
const errors = [];
let published = null;
let draft = null;
let draftBase = null;
let publishedAt = null;
let draftUpdatedAt = null;
let writes = 0;
let verifications = 0;
const otpRequests = [];
const orderAttempts = [];
let deletionRequests = 0;
let fixtureCustomer = { id: 'fixture-customer', firstName: 'طلب', lastName: 'اختبار', phone: '+9647701234567', canOrder: true };
const fixtureAddresses = [
  { id: 'fixture-address', label: 'البيت', city: 'بغداد', area: 'Fixture area', street: 'عنوان اختباري', details: '' },
  { id: 'fixture-office', label: 'العمل', city: 'بغداد', area: 'Fixture area', street: 'شارع العمل', details: '' },
];
const checkedPoints = [];
const mapRequests = [];
const stamp = () => new Date(Date.UTC(2026, 11, 2, 9, 0, writes++)).toISOString();
const catalog = Array.from({ length: 8 }, (_, i) => ({
  id: 'category-' + i, name_ar: 'قسم ' + i, sort_order: i,
}));
const products = catalog.map((entry, i) => ({
  id: 'item-' + i, sku: 'SKU-' + i, category_id: entry.id, name_ar: i ? 'طبق ' + i : 'بركر اختبار', price: 5000,
}));
const snapshot = () => ({
  siteConfig: published, generatedAt: '2026-12-02T09:00:00Z', categories: catalog, items: products,
  settings: { default_min_order: 0 }, branches: [],
  areas: [{ id: 'fixture-area', area: 'Fixture area', name_ar: 'منطقة الاختبار', delivery_fee: 1000, base_eta_minutes: 30, has_published_boundary: true }],
  services: ['delivery'], paymentMethods: ['cash'],
  modifierGroups: [], modifierOptions: [],
});
const revisions = () => ({ publishedAt, draftUpdatedAt });

async function context(options) {
  const result = await browser.newContext(options);
  result.on('page', page => page.on('pageerror', error => errors.push(error.message)));
  await result.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === base) return route.continue();
    if (url.hostname === 'tile.openstreetmap.org') {
      mapRequests.push(url.pathname);
      return route.fulfill({ contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aU1sAAAAASUVORK5CYII=', 'base64') });
    }
    if (url.hostname !== 'crtaidddnnybksaupidx.supabase.co') return route.abort();
    const action = url.pathname.split('/').pop();
    const body = () => request.postDataJSON();
    const fulfill = (data, status = 200) => route.fulfill({ status, contentType: 'application/json', json: data });
    if (action === 'city-center-customer-public-api') return fulfill(snapshot());
    if (action === 'ordering-status') return fulfill({ acceptingOrders: true });
    if (action === 'site-config' && url.pathname.includes('public-api')) {
      const revision = publishedAt || 'initial';
      return revision === url.searchParams.get('revision') ? route.fulfill({ status: 204 }) : fulfill({ config: published, revision });
    }
    if (action === 'otp') { otpRequests.push(body()); return fulfill({}); }
    if (action === 'verify') {
      verifications++;
      if (body().token === '654321') return fulfill({
        access_token: 'fixture-customer', refresh_token: 'fixture-refresh', expires_in: 3600,
        user: { id: 'fixture-customer' },
      });
      return fulfill({ error: 'Wrong code', error_code: 'otp_expired' }, 403);
    }
    if (action === 'login') return fulfill({ user: { role: 'Admin' }, token: body().username === 'owner' ? 'fixture-owner' : 'fixture-admin' });
    if (request.headers().authorization === 'Bearer fixture-customer') {
      if (action === 'account-delete') {
        assert.deepEqual(body(), { confirm: true, expectedAccount: 'fixture-customer' });
        deletionRequests++;
        return deletionRequests === 1 ? fulfill({ error: 'temporary failure' }, 503) : fulfill({ deleted: true });
      }
      const order = { orderNo: '20001', status: 'waiting', finalTotal: 6000, subtotal: 5000, eta: 30, items: [] };
      if (action === 'profile') return fulfill({
        customer: fixtureCustomer,
        addresses: fixtureAddresses,
      });
      if (action === 'address-save') return fulfill({ address: fixtureAddresses.find(a => a.id === body().id), addresses: fixtureAddresses });
      if (action === 'profile-update') {
        assert.equal(body().firstName,'عبد الرحمن');
        assert.equal(body().lastName,'آل اختبار');
        assert.equal('phone' in body(),false);
        fixtureCustomer = { ...fixtureCustomer, ...body() };
        return fulfill({ customer: fixtureCustomer });
      }
      if (action === 'orders') return fulfill({ orders: [], nextCursor: null });
      if (action === 'track') return fulfill({ order });
      if (action === 'delivery-location') {
        checkedPoints.push(body());
        return fulfill(checkedPoints.length === 1 ? { status: 'outside' } : {
          status: 'matched', area: { routingKey: 'Fixture area', nameAr: 'منطقة الاختبار', nameEn: 'Fixture area', deliveryFee: 1000, baseEta: 30 },
        });
      }
      if (action === 'delivery-availability') return fulfill({ availability: { available: true, eta: 30 } });
      if (action === 'quote') return fulfill({
        quote: { subtotal: 5000, deliveryFee: 1000, discount: 0, finalTotal: 6000, eta: 30, serviceType: 'delivery', items: [] },
      });
      if (action === 'create-order') {
        orderAttempts.push(body());
        if (orderAttempts.length === 1) return fulfill({ error: 'Fixture timeout' }, 503);
        return fulfill({ order });
      }
    }
    if (request.headers().authorization !== 'Bearer fixture-owner') return fulfill({ error: 'إعدادات الموقع متاحة لصاحب الحساب فقط.' }, 403);
    if (request.method() === 'GET' && action === 'site-config-draft') return fulfill({ config: draft ?? published, base: draft ? draftBase : published, published, ...revisions() });
    if (request.method() === 'GET' && action === 'site-config') return fulfill({ config: published, ...revisions() });
    if (body().publishedAt !== publishedAt || body().draftUpdatedAt !== draftUpdatedAt) return fulfill({ error: 'تغيّرت الإعدادات أثناء الحفظ.' }, 409);
    if (action === 'site-config-draft') {
      if (!draft) draftBase = published;
      draft = body().config;
      draftUpdatedAt = stamp();
      return fulfill({ config: draft, ...revisions() });
    }
    if (action === 'site-config-quick' || action === 'site-config-publish') {
      published = body().config;
      publishedAt = stamp();
      if (action === 'site-config-publish') { draft = null; draftUpdatedAt = stamp(); }
      return fulfill({ config: published, ...revisions() });
    }
    return fulfill({ error: 'Unexpected test route ' + action }, 404);
  });
  return result;
}
async function signIn(page, handle) {
  await page.locator('input[autocomplete=username]').fill(handle);
  await page.locator('input[autocomplete=current-password]').fill('local-fixture-only');
  await page.getByRole('button', { name: 'تسجيل الدخول', exact: true }).click();
}

try {
  const customerContext = await context({ viewport: { width: 430, height: 900 } });
  const customer = await customerContext.newPage();
  await customer.goto(base);
  await customer.locator('[data-screen-label=Welcome]').waitFor();
  await customer.getByRole('link', { name: 'الشروط', exact: true }).click();
  await expect(customer.getByRole('heading', { name: 'الشروط والأحكام' })).toBeVisible();
  await customer.getByRole('button', { name: /التوصيل/ }).first().click();
  await expect(customer.getByRole('button', { name: /التوصيل/ }).first()).toHaveAttribute('aria-expanded', 'true');
  await customer.goBack();
  await customer.getByRole('button', { name: 'تصفّح كضيف' }).click();
  await customer.locator('[data-screen-label=Home]').waitFor();
  await expect(customer.locator('.cc-home-category-grid > button')).toHaveCount(6);
  await expect(customer.locator('.cc-all-categories')).toBeVisible();
  await customer.getByRole('button', { name: 'القائمة', exact: true }).click();
  await customer.getByRole('dialog', { name: 'القائمة الجانبية' }).getByRole('button', { name: 'قائمة الطعام' }).click();
  const search = customer.getByRole('searchbox');
  const ring=customer.locator('.cc-category-chip .cc-category-art').first();
  const photoBounds=await ring.locator('img').boundingBox();
  const ringBounds=await ring.boundingBox();
  assert.ok(photoBounds.width<=ringBounds.width && photoBounds.height<=ringBounds.height);
  await search.fill('بركر');
  await expect(customer.locator('.cc-product-card')).toHaveCount(1);
  await expect(customer.locator('.cc-category-strip')).toHaveCount(0);
  await expect(customer.locator('.cc-search-matches p')).toHaveText('1 نتيجة لـ «بركر»');
  await customer.getByRole('button',{name:'مسح البحث'}).click();
  await expect(ring).toBeVisible();
  await search.fill('غير موجود');
  await expect(customer.locator('.cc-empty-results')).toBeVisible();
  await customer.goto(base + '/?lang=en');
  await customer.locator('[data-screen-label=Home]').waitFor();
  assert.equal(await customer.locator('html').getAttribute('lang'), 'ar');
  const status = customer.locator('.cc-network-notice');
  await customerContext.setOffline(true);
  await expect(status).toContainText('لا يوجد اتصال بالإنترنت');
  await expect(status).toContainText('جارٍ إعادة الاتصال…');
  await expect(customer.locator('[data-screen-label=Home]')).toHaveCSS('opacity', '0.55');
  await customer.evaluate(() => window.scrollTo({ top: 350, behavior: 'instant' }));
  assert.equal((await status.boundingBox()).y, 0);
  assert.equal((await status.boundingBox()).height, 39);
  await customerContext.setOffline(false);
  await expect(status).toHaveCount(0);
  await expect(customer.locator('[data-screen-label=Home]')).toHaveCSS('opacity', '1');
  await customer.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));

  const adminContext = await context({ viewport: { width: 1500, height: 1000 } });
  const quick = await adminContext.newPage();
  await quick.goto(base + '/admin/quick-settings');
  await signIn(quick, 'staff');
  await expect(quick.getByRole('alert')).toContainText('صاحب الحساب');
  await signIn(quick, 'owner');
  await expect(quick.locator('#nav button')).toHaveCount(11);
  assert.equal(await quick.locator('.app').evaluate(element => getComputedStyle(element).display), 'grid');
  await quick.locator('[data-s=home]').click();
  await quick.getByLabel('عنوان القسم', { exact: true }).fill('عروض الأسبوع');
  await expect(customer.getByRole('heading', { name: 'عروض الأسبوع' })).toBeVisible({ timeout: 8000 });
  assert.equal(published.copy.ar['home.offers'], 'عروض الأسبوع');

  const preview = await adminContext.newPage();
  await preview.goto(base + '/admin');
  // A new tab does not automatically copy sessionStorage.
  if (await preview.locator('input[autocomplete=username]').isVisible()) await signIn(preview, 'owner');
  await preview.getByRole('button', { name: /إعدادات الموقع كل الصفحات/ }).click();
  await preview.locator('[data-s=home]').click();
  await preview.getByLabel('عنوان القسم', { exact: true }).fill('عنوان المسودة');
  await expect(preview.frameLocator('iframe').getByRole('heading', { name: 'عنوان المسودة' })).toBeVisible();
  await preview.getByRole('button', { name: 'حفظ المسودة' }).click();
  await expect(preview.getByText('المسودة محفوظة')).toBeVisible();
  await expect(customer.getByRole('heading', { name: 'عروض الأسبوع' })).toBeVisible();

  await quick.getByLabel('عنوان القسم', { exact: true }).fill('العروض اليوم');
  await expect(customer.getByRole('heading', { name: 'العروض اليوم' })).toBeVisible({ timeout: 8000 });
  await quick.locator('[data-s=coupon]').click();
  const discount = quick.getByLabel('نسبة الخصم %', { exact: true });
  await discount.fill('150');
  await expect(discount).toHaveAttribute('aria-invalid', 'true');
  await expect(quick.getByRole('alert').filter({ hasText: 'بين ٠ و١٠٠' })).toBeVisible();
  await quick.getByLabel('الكود', { exact: true }).fill('CITY15');
  await discount.fill('15');
  await expect(discount).not.toHaveAttribute('aria-invalid', 'true');
  await expect(quick.locator('#saved')).toContainText('انحفظ');
  assert.equal(published.quickDesign.coupon.code, 'CITY15');

  await preview.getByRole('button', { name: 'نشر', exact: true }).click();
  await expect(preview.getByRole('heading', { name: 'اختر القيمة التي تريد نشرها' })).toBeVisible();
  await preview.getByRole('radio', { name: /المسودة:.*عنوان المسودة/ }).check();
  await preview.getByRole('button', { name: 'نشر', exact: true }).click();
  await expect(preview.getByText('تم النشر', { exact: true })).toBeVisible();
  await expect(customer.getByRole('heading', { name: 'عنوان المسودة' })).toBeVisible({ timeout: 8000 });
  assert.equal(published.quickDesign.coupon.code, 'CITY15');

  await customer.goto(base + '/sign-in');
  await expect(customer.locator('input[type=email], input[type=password]')).toHaveCount(0);
  await customer.locator('input[type=tel]').fill('07701234567');
  await customer.locator('form button[type=submit]').click();
  const code = customer.locator('input[autocomplete=one-time-code]');
  await code.waitFor();
  await expect(customer.locator('input[type=email], input[type=password]')).toHaveCount(0);
  for (let attempt = 1; attempt <= 3; attempt++) {
    await code.fill('123456');
    await customer.locator('form button[type=submit]').click();
    if (attempt < 3) await expect(customer.getByRole('alert')).toContainText('المحاولات المتبقية: ' + (3 - attempt));
  }
  await expect(customer.getByRole('alert')).toContainText('محاولات كثيرة');
  await expect(code).toBeDisabled();
  assert.equal(verifications, 3);

  const signInContext = await context({ viewport: { width: 430, height: 900 } });
  const signedIn = await signInContext.newPage();
  await signedIn.goto(base + '/sign-in');
  await signedIn.locator('input[type=tel]').fill('07701234567');
  await signedIn.locator('form button[type=submit]').click();
  await signedIn.locator('input[autocomplete=one-time-code]').fill('654321');
  await signedIn.locator('form button[type=submit]').click();
  const account = signedIn.locator('.cc-bottom-nav').getByRole('button', { name: 'حسابي', exact: true });
  await account.click();
  await expect(signedIn.getByRole('button', { name: 'تسجيل الخروج', exact: true })).toBeVisible();
  await signedIn.reload();
  await expect(signedIn.getByRole('button', { name: 'تسجيل الخروج', exact: true })).toBeVisible();
  assert.deepEqual(otpRequests.at(-1), { phone: '+9647701234567', create_user: true });
  assert.equal(verifications, 4);

  const orderContext = await context({ viewport: { width: 430, height: 900 },
    geolocation: { latitude: 33.33, longitude: 44.40 }, permissions: ['geolocation'] });
  await orderContext.addInitScript((origin) => {
    if (location.origin !== origin || sessionStorage.getItem('fixtureAccountInitialized')) return;
    sessionStorage.setItem('fixtureAccountInitialized', '1');
    localStorage.setItem('cc.customer.session.v1', JSON.stringify({
      access_token: 'fixture-customer', expires_at: Date.now() / 1000 + 3600, user: { id: 'fixture-customer' },
    }));
    localStorage.setItem('cc.customer.address.v2:fixture-customer', 'fixture-address');
  }, base);
  const ordering = await orderContext.newPage();
  await ordering.goto(base);
  await ordering.locator('.cc-delivery-pill button').click();
  await ordering.locator('.cc-sheet-address-edit').first().click();
  await ordering.getByRole('button', { name: 'اختيار الموقع على الخريطة' }).click();
  await expect(ordering.getByTestId('delivery-pin-map')).toHaveClass(/leaflet-container/);
  await expect(ordering.locator('[data-screen-label="Address map"]')).toHaveCSS('animation-name','cc-page-back');
  await expect.poll(() => mapRequests.length).toBeGreaterThan(0);
  await expect(ordering.locator('.cc-pin-footer .cc-handoff-primary')).toBeDisabled();
  await ordering.locator('.cc-pin-locate button').click();
  const usePin = ordering.getByRole('button', { name: 'تأكيد الموقع', exact: true });
  await expect(usePin).toBeEnabled();
  assert.deepEqual(checkedPoints.at(-1), { latitude: 33.33, longitude: 44.40 });
  await expect(ordering.locator('.cc-pin-footer')).toContainText('منطقة الاختبار');
  await usePin.click();
  await expect(ordering.getByTestId('delivery-pin-map')).toHaveCount(0);
  await expect(ordering.locator('[data-screen-label="Address"]')).toHaveCSS('animation-name','cc-page-forward');
  await expect(ordering.locator('.cc-address-map-link')).toContainText('تغيير');
  await expect(ordering.locator('input[value="عنوان اختباري"]')).toBeVisible();

  await ordering.goto(base + '/menu');
  await ordering.locator('.cc-product-plus').first().click();
  await ordering.locator('[data-cc-element="shared.button.014"]').click();
  await ordering.locator('[data-cc-element="cart.button.088"]').click();
  await ordering.locator('[data-cc-element="checkout.button.058"]').click();
  const failure = ordering.getByRole('alertdialog', { name: 'تعذّر تأكيد إرسال الطلب' });
  await failure.getByRole('button', { name: 'حاول مرة ثانية' }).click();
  await expect(ordering.locator('[data-screen-label="Confirmation"]')).toBeVisible();
  await expect(ordering.locator('[data-screen-label="Confirmation"]')).toHaveCSS('animation-name','cc-page-forward');
  assert.equal(orderAttempts.length, 2);
  assert.deepEqual(orderAttempts[0], orderAttempts[1]);
  await ordering.goto(base + '/account/complaints');
  const photoInput = ordering.locator('#cc-complaint-photo');
  await photoInput.setInputFiles({ name: 'sample.png', mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aU1sAAAAASUVORK5CYII=', 'base64') });
  const attached = ordering.getByRole('img', {name:'الصورة المرفقة'});
  await expect(attached).toBeVisible();
  await expect.poll(() => attached.evaluate(img => img.naturalWidth)).toBe(1);
  await ordering.getByRole('button', {name:'إزالة الصورة'}).click();
  await expect(attached).toHaveCount(0);
  assert.equal(await photoInput.inputValue(),'');
  console.log('PASS complaint photo selection, image preview and removal');
  await ordering.goto(base + '/account');
  await ordering.locator('[data-cc-element="account.button.005"]').click();
  await expect(ordering).toHaveURL(base + '/account/addresses');
  await expect(ordering.getByRole('heading', { name: 'عناوين التوصيل' })).toBeVisible();
  await ordering.getByRole('button', { name: /عنوان اختباري/ }).click();
  await expect(ordering.locator('input[value="عنوان اختباري"]')).toBeVisible();
  await ordering.goBack();
  await expect(ordering.getByRole('button', { name: /عنوان اختباري/ })).toBeVisible();
  const officeRow=ordering.getByRole('button', { name: /شارع العمل/ });
  await officeRow.click();
  const defaultSwitch=ordering.getByRole('switch', { name: 'العنوان الافتراضي' });
  await expect(defaultSwitch).not.toBeChecked();
  await defaultSwitch.click();
  await ordering.locator('[data-cc-element="address.button.041"]').click();
  await expect(officeRow).toContainText('الافتراضي');
  await ordering.reload();
  await expect(officeRow).toContainText('الافتراضي');
  await officeRow.click();
  await expect(defaultSwitch).toBeChecked();
  await defaultSwitch.click();
  await ordering.locator('[data-cc-element="address.button.041"]').click();
  await expect(ordering.getByRole('button', { name: /عنوان اختباري/ })).toContainText('الافتراضي');
  console.log('PASS default address changes after saving, survives reload, and falls back to the other saved address when cleared');
  await ordering.getByRole('button', { name: 'رجوع' }).click();
  await ordering.locator('.cc-account-profile button').click();
  await expect(ordering.locator('.cc-profile-edit')).toHaveCSS('animation-duration','0.28s');
  await ordering.emulateMedia({reducedMotion:'reduce'});
  await expect(ordering.locator('.cc-profile-edit')).toHaveCSS('animation-duration','0s');
  await ordering.emulateMedia({reducedMotion:'no-preference'});
  const accountPhone=ordering.getByRole('textbox',{name:'رقم الهاتف',exact:true});
  await expect(accountPhone).toHaveJSProperty('readOnly',true);
  await expect(accountPhone).toHaveAccessibleDescription(/رقم واتساب المعتمد لتسجيل الدخول/);
  await expect(ordering.locator('.cc-profile-phone .cc-iraq-dial')).toHaveText(/\+964/);
  await expect(accountPhone).toHaveValue('770 123 4567');
  await ordering.getByLabel('الاسم الأول').fill('عبد الرحمن');
  await ordering.getByLabel('الاسم الأخير').fill('آل اختبار');
  const saveProfile = ordering.getByRole('button', {name:'احفظ التغييرات'});
  const contactEmail = ordering.getByRole('textbox', {name:/البريد الإلكتروني/});
  await contactEmail.fill('incomplete');
  await saveProfile.click();
  await expect(contactEmail).toBeFocused();
  assert.equal(await contactEmail.evaluate(input => input.validationMessage), 'أدخل بريداً إلكترونياً صحيحاً.');
  await contactEmail.fill('qa@example.test');
  const datePart = name => ordering.getByRole('textbox', {name, exact:true});
  await datePart('يوم').fill('٢٩');
  await datePart('شهر').fill('٢');
  await datePart('سنة').fill('٢٠٠١');
  const female = ordering.getByRole('button', {name:'أنثى', exact:true});
  await female.click();
  await expect(female).toHaveAttribute('aria-pressed','true');
  await expect(ordering.getByText('أدخل تاريخ ميلاد صحيحاً أو اترك الحقول فارغة.')).toBeVisible();
  await expect(saveProfile).toBeDisabled();
  await datePart('سنة').fill('٢٠٠٠');
  await saveProfile.click();
  await ordering.locator('.cc-account-profile button').click();
  await expect(ordering.getByLabel('الاسم الأول')).toHaveValue('عبد الرحمن');
  await expect(ordering.getByLabel('الاسم الأخير')).toHaveValue('آل اختبار');
  await expect(accountPhone).toHaveValue('770 123 4567');
  await expect(female).toHaveAttribute('aria-pressed','true');
  assert.equal(fixtureCustomer.birthDate, '2000-02-29');
  await expect(contactEmail).toHaveValue('qa@example.test');
  await contactEmail.fill('');
  assert.equal(fixtureCustomer.gender, 'female');
  await datePart('يوم').fill('');
  await datePart('شهر').fill('');
  await datePart('سنة').fill('');
  await female.click();
  await saveProfile.click();
  await ordering.locator('.cc-account-profile button').click();
  assert.equal(fixtureCustomer.birthDate, null);
  assert.equal(fixtureCustomer.gender, null);
  assert.equal(fixtureCustomer.contactEmail, null);
  await expect(accountPhone).toHaveValue('770 123 4567');
  console.log('PASS verified profile phone stays read-only through name changes, birthday validation, Arabic digit input and clearing optional fields');
  const remove = ordering.getByRole('button', { name: 'حذف الحساب', exact: true });
  await remove.click();
  const dialog = ordering.getByRole('alertdialog', { name: 'حذف الحساب؟' });
  await expect(dialog).toContainText('المطعم يحتفظ بسجلات الطلبات');
  await dialog.getByRole('button', { name: 'إلغاء' }).click();
  assert.equal(deletionRequests, 0);
  await remove.click();
  await dialog.getByRole('button', { name: 'نعم، احذف حسابي' }).click();
  await expect(dialog.getByRole('alert')).toBeVisible();
  assert.ok(await ordering.evaluate(() => localStorage.getItem('cc.customer.session.v1')));
  await dialog.getByRole('button', { name: 'نعم، احذف حسابي' }).click();
  await expect(ordering.locator('[data-screen-label="Welcome"]')).toBeVisible();
  assert.equal(await ordering.evaluate(() => localStorage.getItem('cc.customer.session.v1')), null);
  assert.equal(deletionRequests, 2);
  console.log('PASS account address list, editing and return, deletion confirmation, cancellation, failed deletion retry, session cleanup and return to Welcome');
  assert.deepEqual(errors, []);
  console.log('PASS Arabic-only welcome, legal routes, drawer, search, categories, offline recovery, owner permission, drafts, autosave, conflict preservation, code lock and valid sign-in, OpenStreetMap pin coverage, and duplicate-safe order recovery');
} finally {
  await browser.close();
  host.close();
}
