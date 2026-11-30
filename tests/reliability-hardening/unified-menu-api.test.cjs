const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { stripTypeScriptTypes } = require('node:module');
const { runInNewContext } = require('node:vm');
const { test } = require('node:test');
const assert = require('node:assert/strict');

const source = readFileSync(resolve(__dirname,
  '../../staging-v10.73-v5.62/backend-supabase/functions/city-center-customer-admin-api/index.ts'), 'utf8');
const entrypoint = stripTypeScriptTypes(source.replace(/^import .+;\r?$/gm, ''));
const SKU = 'QA-ITEM';
const ID = 'c38ef293-971e-45d8-b9a1-4569b197983c';

function fixture() {
  let handler;
  let row = null;
  let sourceItem = null;
  let role = 'Admin';
  let revision = 0;
  let itemWrites = 0;
  async function authAwareFetch(rawUrl, request) {
    const url = new URL(rawUrl);
    const method = request.method || 'GET';
    const table = url.pathname.split('/').at(-1);
    if (table === 'cc_sessions') return Response.json([{ user_id: 'qa-user' }]);
    if (table === 'cc_users') return Response.json([{ id: 'qa-user', active: true, role }]);
    if (table === 'cc_menu_items_core') {
      return Response.json(sourceItem && url.searchParams.get('sku') === 'eq.' + SKU ? [sourceItem] : []);
    }
    if (table === 'cc_effective_channel_menu_items') {
      if (!row || url.searchParams.get('id') !== 'eq.' + row.id) return Response.json([]);
      return Response.json([{ ...row, base_sku: row.source_item_id ? SKU : null,
        price: row.price_override ?? (row.source_item_id ? sourceItem.price : row.price) }]);
    }
    if (table === 'cc_channel_admin_audit') return new Response(null, { status: 201 });
    if (table === 'cc_channel_menu_items') {
      if (method === 'PATCH' && url.searchParams.get('updated_at') !== 'eq.' + row.updated_at) return Response.json([]);
      const payload = JSON.parse(request.body);
      if (method === 'POST' && row?.sku === payload.sku) return Response.json({ code: '23505' }, { status: 409 });
      row = { ...row, ...payload, updated_at: new Date(++revision * 1000).toISOString() };
      itemWrites++;
      return Response.json(method === 'PATCH' ? [row] : null, { status: method === 'PATCH' ? 200 : 201 });
    }
    throw new Error('Unexpected route ' + table);
  }
  runInNewContext(entrypoint, {
    Deno: { env: { get: name => name === 'SUPABASE_URL' ? 'https://local.invalid' : name === 'SUPABASE_SERVICE_ROLE_KEY' ? 'synthetic' : undefined },
      serve: fn => { handler = fn; } },
    authAwareFetch, AuthenticationUnavailable: Error,
    Headers, Response, TextEncoder, URL, crypto, console
  });
  return {
    async send(fields, token = 'synthetic-admin') {
      const response = await handler(new Request('https://local.invalid/city-center-customer-admin-api/item', {
        method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: JSON.stringify({
          id: ID, sku: SKU, nameAr: 'مادة تجريبية', nameEn: 'Test item', categoryId: null,
          priceMode: 'standalone', price: 8000, active: true, ...fields
        })
      }));
      return { status: response.status, data: await response.json() };
    },
    linkAvailable() { sourceItem = { id: 'qa-shared-item', price: 7500 }; },
    signInAs(nextRole) { role = nextRole; },
    get writes() { return itemWrites; }
  };
}

test('a website-only listing keeps its identity when it is offered through the Call Center', async () => {
  const api = fixture();
  const created = await api.send();
  assert.equal(created.status, 200);
  assert.equal(created.data.item.price, 8000);
  assert.equal(created.data.item.source_item_id, null);
  const replay = await api.send();
  assert.equal(replay.status, 200);
  assert.equal(api.writes, 1);
  const fixed = { priceMode: 'fixed', sharedSku: SKU, updatedAt: created.data.item.updated_at };
  assert.equal((await api.send(fixed)).status, 409);
  api.linkAvailable();
  const linked = await api.send(fixed);
  assert.equal(linked.status, 200);
  assert.equal(linked.data.item.id, ID);
  assert.equal(linked.data.item.base_sku, SKU);
  assert.equal(linked.data.item.price, 8000);
  assert.equal(linked.data.item.price_override, 8000);
  const inherited = { priceMode: 'inherit', sharedSku: SKU, updatedAt: linked.data.item.updated_at, active: false };
  const hidden = await api.send(inherited);
  assert.equal(hidden.status, 200);
  assert.equal(hidden.data.item.price, 7500);
  assert.equal(hidden.data.item.price_override, null);
  assert.equal(hidden.data.item.is_active, false);
  assert.equal((await api.send(inherited)).status, 200);
  assert.equal((await api.send({ ...inherited, active: true })).status, 409);
  assert.equal(api.writes, 3);
});

test('only administrators can write the unified menu and invalid prices are rejected', async () => {
  const api = fixture();
  api.signInAs('Call Center Agent');
  assert.equal((await api.send()).status, 403);
  api.signInAs('Admin');
  assert.equal((await api.send({ price: -1 })).status, 400);
  assert.equal(api.writes, 0);
});
