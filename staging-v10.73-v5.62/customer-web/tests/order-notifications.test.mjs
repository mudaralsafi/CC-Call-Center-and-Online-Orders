import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import { loadTS } from './support/load-ts.mjs';

const pushWorker = new URL('../../backend-supabase/functions/city-center-customer-push/index.ts', import.meta.url);
const browserWorker = new URL('../public/customer-notifications.js', import.meta.url);
const { supportedCustomerPushEndpoint } = loadTS('../backend-supabase/functions/_shared/customer-web-push.ts');

function compileModule(source) {
  return ts.transpileModule(fs.readFileSync(source, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true, target: ts.ScriptTarget.ES2022 },
  }).outputText;
}

test('notification worker sends order links and retries or retires a subscription by provider response', async () => {
  const endpoint = 'https://fcm.googleapis.com/fcm/send/fixture';
  const job = { id: 'fixture-job', endpoint, order_id: '123', order_status: 'accepted', attempts: 1 };
  const jobs = [
    job,
    { ...job, id: 'expired', endpoint: endpoint + '-expired' },
    { ...job, id: 'retry', endpoint: endpoint + '-retry' },
    { ...job, id: 'unsupported', endpoint: 'https://invalid.example/subscription' },
  ];
  const notifications = [];
  const outcomes = new Map();
  const secrets = new Map([
    ['SUPABASE_URL', 'https://supabase.example'],
    ['SUPABASE_SERVICE_ROLE_KEY', 'fixture-service-role'],
    ['CUSTOMER_PUSH_WORKER_KEY', 'worker-fixture'],
    ['CUSTOMER_PUSH_PUBLIC_KEY', 'public-fixture'],
    ['CUSTOMER_PUSH_PRIVATE_KEY', 'private-fixture'],
    ['CUSTOMER_PUSH_SUBJECT', 'mailto:fixture@example.invalid'],
  ]);
  let handler;
  let claims = 0;
  const dependencies = new Map([
    ['../_shared/customer-web-push.ts', { supportedCustomerPushEndpoint }],
    ['npm:web-push@3.6.7', { async sendNotification({ endpoint }, payload) {
      if (endpoint.endsWith('-expired')) throw { statusCode: 410 };
      if (endpoint.endsWith('-retry')) throw { statusCode: 503 };
      notifications.push(JSON.parse(payload));
    } }],
  ]);
  runInNewContext(compileModule(pushWorker), {
    exports: {}, require: (module) => dependencies.get(module),
    Deno: { env: { get: (key) => secrets.get(key) }, serve: (fn) => { handler = fn; } },
    Response, AbortSignal,
    fetch: async (url, options) => {
      assert.equal(options.headers.apikey, 'fixture-service-role');
      assert.equal(options.headers.Authorization, 'Bearer fixture-service-role');
      if (url.endsWith('/cc_claim_customer_push_v1')) {
        claims++;
        return Response.json(jobs);
      }
      assert.ok(url.endsWith('/cc_finish_customer_push_v1'));
      const body = JSON.parse(options.body);
      assert.equal(body.p_attempt, 1);
      outcomes.set(body.p_id, body.p_outcome);
      return new Response(null, { status: 204 });
    },
  });
  const run = (key) => handler(new Request('https://worker.example', {
    method: 'POST', headers: { 'x-city-center-worker': key },
  }));
  assert.equal((await run('wrong')).status, 401);
  assert.equal(claims, 0);
  assert.equal((await run('worker-fixture')).status, 204);
  assert.deepEqual(notifications, [{
    title: 'تم قبول طلبك', body: 'اضغط لمتابعة حالة الطلب', path: '/orders/123', tag: 'cc-order-123',
  }]);
  assert.deepEqual(outcomes, new Map([
    ['fixture-job', 'delivered'], ['expired', 'expired-device'], ['retry', 'retry'], ['unsupported', 'discarded'],
  ]));
});

test('notification switch clears local state if the browser unsubscribes while the server is unreachable', async () => {
  const scope = 'fixture-account';
  const active = new Set(['cc.order-notifications.' + scope]);
  const exports = {};
  const window = { Notification: {}, PushManager: {} };
  window.parent = window;
  let failInBrowser = true;
  runInNewContext(compileModule(new URL('../src/app/orderNotifications.ts', import.meta.url)), {
    exports, window, localStorage: { removeItem: (key) => active.delete(key) },
    require: () => ({ customerRequest: async () => { throw new Error('Server unavailable'); } }),
    navigator: { serviceWorker: { getRegistration: async () => ({ pushManager: {
      getSubscription: async () => ({
        endpoint: 'https://fcm.googleapis.com/fcm/send/fixture',
        unsubscribe: async () => {
          if (failInBrowser) throw new Error('Browser unavailable');
          return true;
        },
      }),
    } }) } },
  });
  await assert.rejects(exports.disableOrderNotifications(scope), { message: 'Browser unavailable' });
  assert.equal(active.size, 1);
  failInBrowser = false;
  await exports.disableOrderNotifications(scope);
  assert.equal(active.size, 0);
});

test('browser shows the notification and opens only the order link on the same site', async () => {
  const handlers = new Map();
  const notifications = [];
  const windows = [];
  const origin = 'https://store.example';
  runInNewContext(fs.readFileSync(browserWorker, 'utf8'), {
    URL,
    self: {
      location: { origin },
      addEventListener: (name, fn) => handlers.set(name, fn),
      registration: { showNotification: async (title, options) => notifications.push({ title, options }) },
      clients: { matchAll: async () => [], openWindow: async (url) => windows.push(url) },
    },
  });
  async function fire(name, details) {
    let work;
    handlers.get(name)({ ...details, waitUntil: (promise) => { work = promise; } });
    await work;
  }
  await fire('push', { data: { json: () => ({ title: 'تم قبول طلبك', path: '/orders/123' }) } });
  await fire('push', { data: { json: () => ({ title: 'تم قبول طلبك', path: '//other.example/orders/123' }) } });
  assert.equal(notifications.length, 1);
  const click = (data) => fire('notificationclick', { notification: { close() {}, data } });
  await click(notifications[0].options.data);
  await click({ path: '//other.example/orders/123' });
  assert.deepEqual(windows, [origin + '/orders/123']);
});
