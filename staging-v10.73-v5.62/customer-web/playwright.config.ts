import { defineConfig, devices } from '@playwright/test';

/**
 * Visual-regression and behaviour tests for the City Center customer site.
 *
 * The approved reference PNGs from the Claude design live in /visual-reference and are
 * the visual truth for review. Playwright's own baselines live in tests/baseline and are
 * seeded once, on the implementing machine, with:
 *
 *     npm run test:update
 *
 * After that, `npm test` fails on any pixel drift. Seeding locally (rather than shipping
 * baselines rendered on another OS) avoids false diffs from font rasterisation.
 */
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  snapshotPathTemplate: '{testDir}/baseline/{projectName}/{arg}{ext}',
  fullyParallel: true,
  reporter: [['list'], ['html', { open: 'never' }]],
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: 'disabled' } },
  use: {
    baseURL: 'http://localhost:5173', locale: 'ar-IQ', timezoneId: 'Asia/Baghdad',
    launchOptions: process.env.CC_BROWSER_EXE ? {
      executablePath: process.env.CC_BROWSER_EXE, ignoreDefaultArgs: ['--headless=old'], args: ['--headless=new'],
    } : undefined,
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    { name: 'iphone-390', use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } },
    { name: 'iphone-430', use: { ...devices['Desktop Chrome'], viewport: { width: 430, height: 932 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } },
    { name: 'iphone-375', use: { ...devices['Desktop Chrome'], viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } },
    { name: 'android-393', use: { ...devices['Pixel 5'] } },
    { name: 'tablet-768', use: { ...devices['Desktop Chrome'], viewport: { width: 768, height: 1024 } } },
    { name: 'desktop-1440', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
});
