import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const root = resolve(import.meta.dirname, '..');
const platform = resolve(root, '..');
const read = (path) => readFile(resolve(root, path), 'utf8');
const platformRead = (path) => readFile(resolve(platform, path), 'utf8');

const [
  html, runtimeConfig, env, gateway, ordering, screens, configAdapter, media,
  app, adminApp, ar, en, customerApi, publicApi, adminApi, migration,
  headers, netlify, reference,
] = await Promise.all([
  read('index.html'),
  read('public/config.js'),
  read('src/config/env.ts'),
  read('src/api/cityCenterGateway.ts'),
  read('src/app/OrderingApp.tsx'),
  read('src/screens/AppScreens.tsx'),
  read('src/config/configAdapter.ts'),
  read('src/api/media.ts'),
  read('src/App.tsx'),
  read('src/admin/AdminApp.tsx'),
  read('src/i18n/ar.ts'),
  read('src/i18n/en.ts'),
  platformRead('backend-supabase/functions/city-center-customer-api/index.ts'),
  platformRead('backend-supabase/functions/city-center-customer-public-api/index.ts'),
  platformRead('backend-supabase/functions/city-center-customer-admin-api/index.ts'),
  platformRead('backend-supabase/migrations/20260909094530_customer_claude_site_config.sql'),
  read('public/_headers'),
  read('netlify.toml'),
  read('reference/approved-claude-design-standalone.html'),
]);

test('the browser bundle is pinned to Staging and carries no privileged key', () => {
  const browserSurface = [html, runtimeConfig, env, gateway, ordering, screens, configAdapter, media, app, adminApp, headers, netlify].join('\n');
  assert.match(browserSurface, /crtaidddnnybksaupidx/);
  assert.doesNotMatch(browserSurface, /mwlathgxxzhgawtxreqa/);
  assert.doesNotMatch(browserSurface, /gbqoatngsvpzgduijngq/);
  assert.doesNotMatch(browserSurface, /service[_-]?role/i);
});

test('checkout uses the normalized secure quote and create-order pipeline', () => {
  assert.match(customerApi, /cc_quote_customer_channel_order_secure/);
  assert.match(customerApi, /cc_create_customer_channel_order_v1/);
  assert.match(customerApi, /cc_order_events/);
  assert.match(ordering, /customerRequest<\{ quote: TrustedQuote \}>\('quote'/);
  assert.match(ordering, /customerRequest<\{ order: CustomerOrder \}>\('create-order'/);
  assert.match(ordering, /sku:\s*this\.itemByKey\(line\.itemKey\)\?\.sku/);
  assert.match(ordering, /optionIds:\s*line\.optionIds/);
  assert.match(ordering, /CustomerSubmission\.begin/);
  assert.match(ordering, /'create-order', pending\.payload/);
  assert.doesNotMatch(ordering, /4472|fake order|mock order/i);
});

test('early delivery lookup is read-only, scoped to an owned address, and returns only availability and ETA', async () => {
  const customerId = 'customer-fixture';
  const addressId = '7d6a788b-4c42-4acf-a3ac-bf893762eb92';
  const requests = [];
  let ownAddress = true;
  let routeResult = { ok: true, eta: 55, rerouted: true, branchId: 'internal-id', attempts: ['internal'] };
  let handler;
  const { outputText } = ts.transpileModule(customerApi, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  runInNewContext(outputText, {
    exports: {}, require: () => ({ ComplaintError: class extends Error {} }),
    Deno: {
      env: { get: key => key === 'SUPABASE_URL' ? 'https://fixture.invalid' : 'fixture-only' },
      serve: fn => { handler = fn; },
    },
    Headers, Response, URL, atob, console,
    fetch: async (url, options) => {
      const { pathname, searchParams } = new URL(url);
      requests.push(pathname);
      if (pathname.endsWith('/cc_customers_core')) {
        assert.equal(searchParams.get('auth_user_id'), 'eq.signed-in-fixture');
        assert.equal(options.method, undefined);
        return Response.json([{ id: customerId }]);
      }
      if (pathname.endsWith('/cc_customer_addresses_core')) {
        assert.equal(searchParams.get('id'), 'eq.' + addressId);
        assert.equal(searchParams.get('customer_id'), 'eq.' + customerId);
        assert.equal(searchParams.get('is_active'), 'eq.true');
        assert.equal(options.method, undefined);
        return Response.json(ownAddress ? [{ area: 'Saved area' }] : []);
      }
      assert.ok(pathname.endsWith('/rpc/cc_route_customer_channel_order_secure'));
      assert.deepEqual(JSON.parse(options.body), { p_channel_code: 'customer_web', p_area: 'Saved area' });
      return Response.json(routeResult);
    },
  });
  const token = 'fixture.' + Buffer.from(JSON.stringify({ sub: 'signed-in-fixture' })).toString('base64url') + '.fixture';
  const request = (id = addressId, authorization = 'Bearer ' + token) => handler(new Request('https://fixture.invalid/delivery-availability', {
    method: 'POST', headers: { Authorization: authorization }, body: JSON.stringify({ addressId: id, area: 'Do not trust this' }),
  }));

  assert.equal((await request(addressId, '')).status, 401);
  assert.equal((await request('an-invalid-id')).status, 400);
  assert.deepEqual(requests, []);
  ownAddress = false;
  assert.equal((await request()).status, 404);
  assert.equal(requests.length, 2);
  ownAddress = true;
  assert.deepEqual(await (await request()).json(), { availability: { available: true, eta: 55 } });
  for (const error of ['CHANNEL_DISABLED', 'AREA_NOT_CONFIGURED', 'NO_BRANCH_AVAILABLE']) {
    routeResult = { ok: false, error, attempts: ['internal'] };
    assert.deepEqual(await (await request()).json(), { availability: { available: false } });
  }
  routeResult = { ok: false, error: 'UNEXPECTED' };
  assert.equal((await request()).status, 503);
});

test('customer authentication sends and verifies real phone codes through Supabase', () => {
  assert.match(gateway, /requestPhoneAuth\('otp', \{ phone, create_user: true \}\)/);
  assert.match(gateway, /requestPhoneAuth\('verify', \{ phone, token, type: 'sms' \}\)/);
  assert.match(ordering, /verifyCustomerWhatsAppCode\(sentPhone, code\)/);
  const authScreens = screens.slice(screens.indexOf('{v.isSignin ?'), screens.indexOf('{v.error ?'));
  assert.match(authScreens, /type="tel"/);
  assert.match(authScreens, /autoComplete="one-time-code"/);
  assert.doesNotMatch(authScreens, /type="email"|type="password"/);
  assert.doesNotMatch(ordering, /fakeOtp|demoOtp|Math\.random\(\).*otp/i);
});

test('published customization and media are server-backed', () => {
  assert.match(publicApi, /published_config/);
  assert.match(adminApi, /site-config-draft/);
  assert.match(adminApi, /site-config-publish/);
  assert.match(adminApi, /site-config-quick/);
  assert.match(adminApi, /CUSTOMER_WEB_OWNER_ID/);
  assert.match(adminApi, /theme-asset/);
  assert.match(migration, /published_config jsonb/);
  assert.match(migration, /draft_config jsonb/);
  assert.match(migration, /revoke all on table public\.cc_customer_web_theme from public, anon, authenticated/i);
  assert.match(configAdapter, /loadCustomerConfig/);
  assert.match(media, /uploadAdminAsset/);
  assert.match(configAdapter, /env\.configSource === 'api'.*HttpConfigAdapter/);
  assert.match(media, /env\.mediaSource === 'api'.*HttpMediaUploadAdapter/);
});

test('runtime routing supports the root app, admin and browser deep links', () => {
  assert.match(html, /<script src="\/config\.js"><\/script>/);
  assert.match(app, /ProtectedAdmin/);
  assert.match(app, /isAdminPath\(window\.location\.pathname\)/);
  assert.match(netlify, /from\s*=\s*"\/\*"[\s\S]*to\s*=\s*"\/index\.html"[\s\S]*status\s*=\s*200/);
  assert.match(netlify, /publish\s*=\s*"dist"/);
});

test('Arabic and English dictionaries expose exactly the same keys', () => {
  const keys = (source) => [...source.matchAll(/^\s*"([^"]+)"\s*:/gm)].map((match) => match[1]).sort();
  assert.deepEqual(keys(ar), keys(en));
  assert.ok(keys(ar).length > 80, 'expected the complete bilingual customer interface');
});

test('the approved standalone Claude reference matches its canonical Git bytes', () => {
  // Windows checkout may use CRLF. Only normalize Git line endings, never content.
  const digest = createHash('sha256').update(reference.replace(/\r\n/g, '\n')).digest('hex').toUpperCase();
  assert.equal(digest, 'DDD2FB5D451D5F476530551272AC1B3A3ECC444C6145107228939EC3D728E7CE');
});
