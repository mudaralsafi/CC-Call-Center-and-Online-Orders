import { expect, test } from '@playwright/test';

test.beforeEach(async ({ context }) => {
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin === 'http://localhost:5173') return route.continue();
    if (url.hostname !== 'crtaidddnnybksaupidx.supabase.co') return route.abort();
    const action = url.pathname.split('/').pop();
    if (action === 'city-center-customer-public-api') return route.fulfill({ json: {
      categories: [{ id: 'qa-burgers', name_ar: 'بركر' }],
      items: [{ id: 'qa-item', sku: 'QA-ITEM', category_id: 'qa-burgers', name_ar: 'بركر اختبار', price: 5000 }],
      areas: [], services: ['delivery'], paymentMethods: ['cash'],
    } });
    if (action === 'ordering-status') return route.fulfill({ json: { acceptingOrders: true } });
    return route.fulfill({ status: 204 });
  });
});

test('Arabic home loads without horizontal overflow', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'تصفّح كضيف' }).click();
  const home = page.locator('[data-screen-label="Home"]');
  await expect(home).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('.cc-bottom-nav').getByRole('button', { name: 'السلة', exact: true })).toBeVisible();
  await expect(home.locator('.cc-home-category-grid button').first()).toBeVisible();

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
    shell: Math.round(document.querySelector('.cc-root')?.getBoundingClientRect().width || 0),
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.shell).toBe(Math.min(dimensions.viewport, 430));
});

test('Arabic-only storefront stays RTL with an old English link', async ({ page }) => {
  await page.goto('/account?lang=en');
  await expect(page.locator('[data-screen-label="Account"]')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('button', { name: 'دخول', exact: true })).toBeVisible();
});

test('menu, item and cart routes remain navigable at phone size', async ({ page }) => {
  await page.goto('/menu?lang=ar');
  const menu = page.locator('[data-screen-label="Menu"]');
  await expect(menu).toBeVisible({ timeout: 20_000 });
  await menu.locator('.cc-product-open').first().click();
  await expect(page.locator('[data-screen-label="Item"]')).toBeVisible();
  await page.goto('/cart?lang=ar');
  await expect(page.locator('[data-screen-label="Cart"]')).toBeVisible();
});

test('both website editors require the existing staff login', async ({ page }) => {
  for (const route of ['/admin', '/admin/quick-settings']) {
    await page.goto(route);
    await expect(page.locator('input[autocomplete="username"]')).toBeVisible();
    await expect(page.locator('input[autocomplete="current-password"]')).toBeVisible();
    await expect(page.getByRole('button', { name: 'تسجيل الدخول', exact: true })).toBeVisible();
  }
});
