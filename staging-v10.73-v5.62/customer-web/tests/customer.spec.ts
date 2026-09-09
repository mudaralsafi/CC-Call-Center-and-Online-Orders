import { expect, test } from '@playwright/test';

test('Arabic mobile menu loads real Staging content without horizontal overflow', async ({ page }) => {
  await page.goto('/?lang=ar');
  const menu = page.locator('[data-screen-label="Menu"]');
  await expect(menu).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('button', { name: 'السلة' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'كل الأقسام' })).toBeVisible();

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
    shell: Math.round(document.querySelector('.cc-root')?.getBoundingClientRect().width || 0),
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.shell).toBeLessThanOrEqual(390);
});

test('English selection changes the complete customer interface direction', async ({ page }) => {
  await page.goto('/account?lang=en');
  await expect(page.locator('[data-screen-label="Account"]')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(page.getByText('Language', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
});

test('menu, item and cart routes remain navigable at phone size', async ({ page }) => {
  await page.goto('/?lang=ar');
  const menu = page.locator('[data-screen-label="Menu"]');
  await expect(menu).toBeVisible({ timeout: 20_000 });
  await menu.locator(':scope > button').first().click();
  await expect(page.locator('[data-screen-label="Item"]')).toBeVisible();
  await page.goto('/cart?lang=ar');
  await expect(page.locator('[data-screen-label="Cart"]')).toBeVisible();
});

test('the responsive design admin is protected by the existing Staging admin login', async ({ page }) => {
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'إدارة موقع الزبون' })).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('input[autocomplete="username"]')).toBeVisible();
  await expect(page.locator('input[autocomplete="current-password"]')).toBeVisible();
});
