// Actual handlers/client functions with synthetic boundaries. No network access.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {stripTypeScriptTypes}=require('node:module'),{webcrypto}=require('node:crypto');
const root=path.resolve(__dirname,'../../staging-v10.73-v5.62');
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/\r\n/g,'\n');
const auth=read('backend-supabase/functions/_shared/auth-fetch.ts').replace(/^export /gm,'');
function edge(name,fetch){
 const ctx=vm.createContext({Deno:{env:{get:k=>k==='SUPABASE_URL'?'https://synthetic.invalid':k==='SUPABASE_SERVICE_ROLE_KEY'?'synthetic':undefined},serve:h=>ctx.handler=h},fetch,Request,Response,Headers,URL,crypto:webcrypto,TextEncoder,TextDecoder,Uint8Array,AbortController,setTimeout,clearTimeout,atob,btoa,console:{error(){}}});
 const source=read('backend-supabase/functions/'+name+'/index.ts').replace(/^import[^\n]*\n/gm,'');
 vm.runInContext(stripTypeScriptTypes(auth+'\n'+source,{mode:'transform'}),ctx);return ctx;
}
const names=['live-api','live-api-v3','branch-ops-api','customer-admin-api','device-health-api','self-password','modifier-admin-api','call-companion-api','user-delete','legacy-app-api','session-persistence','android-ui-config'];
for(const name of names)test(name+': failed identity reads never become a logout',async()=>{
 for(const mode of ['503','network','malformed','nullrow','emptyrow']){
  const h=edge('city-center-'+name,async()=>{if(mode==='network')throw new Error('offline');return mode==='503'?Response.json({error:'outage'},{status:503}):Response.json(mode==='nullrow'?[null]:mode==='emptyrow'?[{}]:{invalid:true});});
  const response=await h.handler(new Request('https://synthetic.invalid/noop',{method:'POST',headers:{Authorization:'Bearer synthetic',Origin:'https://city-center-call-center-staging.netlify.app/','Content-Type':'application/json'},body:'{}'}));
  assert.equal(response.status,503,name+' '+mode+' '+await response.text());
 }
});
test('core genuine missing session still rejects access',async()=>{
 const h=edge('city-center-live-api',async()=>Response.json([]));
 const r=await h.handler(new Request('https://synthetic.invalid/bootstrap',{headers:{Authorization:'Bearer synthetic'}}));assert.equal(r.status,401);
});
test('device health uses the database policy and only accepts a heartbeat for the signed-in branch',async()=>{
 const snapshot={branches:{Naseem:{online:true}},offlineAfterSeconds:30,serverTime:'2026-11-27T12:00:00Z'};
 let role='Call Center Agent',seen=[];
 const h=edge('city-center-device-health-api',async(raw,options={})=>{
  const table=new URL(raw).pathname.split('/').at(-1);
  if(table==='cc_sessions')return Response.json([{user_id:'synthetic-user'}]);
  if(table==='cc_users')return Response.json([{id:'synthetic-user',role,branch:'Naseem',active:true,username:'qa',full_name:'Synthetic'}]);
  if(table==='cc_branch_device_health_snapshot_v1')return Response.json(snapshot);
  assert.equal(table,'cc_record_branch_device_heartbeat_v1');
  const body=JSON.parse(options.body);seen.push(body);
  if(body.p_device_id==='offline-api')return Response.json({message:'Unavailable'},{status:503});
  return Response.json({ok:true,online:true,offlineAfterSeconds:30});
 });
 const headers={Authorization:'Bearer synthetic'};
 const send=(branch,deviceId)=>h.handler(new Request('https://synthetic.invalid/',{method:'POST',headers,body:JSON.stringify({branch,deviceId})}));
 const response=await h.handler(new Request('https://synthetic.invalid/',{headers}));
 assert.deepEqual(await response.json(),snapshot);
 assert.equal((await send('Naseem','device-1')).status,403);
 role='Branch Manager';
 assert.equal((await send('Harithiya','device-1')).status,403);
 assert.equal((await send('Naseem','device-1')).status,200);
 assert.deepEqual(seen,[{p_branch:'Naseem',p_device_id:'device-1',p_app_version:null,p_user_id:'synthetic-user',p_offline:false}]);
 assert.equal((await send('Naseem','offline-api')).status,503);
});
test('the shared item editor accepts inherited and zero online prices only for admins and rejects stale changes',async()=>{
 const id='7d68e5fb-e157-49db-84fa-6a59d732ca5a',sourceId='61df1d20-67c7-4302-b663-9f4fd2da93f6';
 let role='Call Center Agent',priceOverride=null,version='2026-11-27T14:00:00Z',patches=0;
 const snapshot=()=>({id,source_item_id:sourceId,base_sku:'CC-1001',base_price:5500,price:priceOverride??5500,price_override:priceOverride,
  name_en:'Example',name_ar:'صنف تجريبي',use_main_name_en:true,use_main_name_ar:false,updated_at:version});
 const h=edge('city-center-customer-admin-api',async(raw,options={})=>{
  const url=new URL(raw),table=url.pathname.split('/').at(-1);
  if(table==='cc_sessions')return Response.json([{user_id:'qa-user',token_hash:'synthetic-hash',expires_at:'2099-01-01T00:00:00Z'}]);
  if(table==='cc_users')return Response.json([{id:'qa-user',role,active:true,username:'test',full_name:'Synthetic admin'}]);
  if(table==='cc_effective_channel_menu_items')return Response.json([snapshot()]);
  if(table==='cc_channel_menu_items'&&options.method==='PATCH'){
   if(url.searchParams.get('updated_at')!=='eq.'+version)return Response.json([]);
   assert.equal(url.searchParams.get('source_item_id'),'eq.'+sourceId);
   const fields=JSON.parse(options.body);
   assert.deepEqual(Object.keys(fields).sort(),['is_active','name_ar','name_en','price_override','use_main_name_ar','use_main_name_en']);
   assert.equal(fields.use_main_name_en,true);
   assert.equal(fields.use_main_name_ar,false);
   priceOverride=fields.price_override;version='2026-11-27T14:00:0'+(++patches)+'Z';
   return Response.json([snapshot()]);
  }
  if(table==='cc_channel_admin_audit')return Response.json([]);
  throw new Error('Unexpected fixture request: '+table);
 });
 const headers={Authorization:'Bearer synthetic'};
 const post=(updatedAt,priceOverride)=>h.handler(new Request('https://synthetic.invalid/item-pricing',{method:'POST',headers,
  body:JSON.stringify({id,updatedAt,priceOverride,nameEn:'Example',nameAr:'صنف تجريبي',active:true})}));
 assert.equal((await post(version,6500)).status,403);
 role='Admin';
 const readResponse=await h.handler(new Request('https://synthetic.invalid/item-pricing?sku=CC-1001',{headers}));
 assert.equal((await readResponse.json()).item.price,5500);
 assert.equal((await post(version,-1)).status,400);
 const prior=version, overrideResponse=await post(prior,0);
 assert.equal((await overrideResponse.json()).item.price,0);
 assert.equal((await post(prior,6000)).status,409);
 assert.equal((await (await post(version,null)).json()).item.price,5500);
 assert.equal(patches,2);
});
test('online admin reads all modifier options and sends shared edits to the shared editor', async () => {
  const options = Array.from({ length: 1102 }, (_, id) => ({ id }));
  const groupId = '7d68e5fb-e157-49db-84fa-6a59d732ca5a';
  const h = edge('city-center-customer-admin-api', async raw => {
    const url = new URL(raw), table = url.pathname.split('/').at(-1);
    if (table === 'cc_sessions') return Response.json([{ user_id: 'qa-user', token_hash: 'synthetic', expires_at: '2099-01-01' }]);
    if (table === 'cc_users') return Response.json([{ id: 'qa-user', role: 'Admin', active: true, username: 'qa', full_name: 'QA Admin' }]);
    if (url.searchParams.get('select') === 'uses_shared_rules') return Response.json([{ uses_shared_rules: true }]);
    if (table === 'cc_effective_channel_modifier_options') {
      const offset = Number(url.searchParams.get('offset')), limit = Number(url.searchParams.get('limit'));
      return Response.json(options.slice(offset, offset + limit));
    }
    assert.ok(!table.startsWith('cc_channel_modifier'), 'Editing shared rules must never write a second copy');
    return Response.json([]);
  });
  const headers = { Authorization: 'Bearer synthetic' };
  const bootstrap = await h.handler(new Request('https://synthetic.invalid/bootstrap', { headers }));
  const payload = await bootstrap.json();
  assert.equal(bootstrap.status, 200);
  assert.deepEqual(payload.modifierOptions, options);
  for (const [action, body] of [
    ['modifier-group', { id: groupId }],
    ['modifier-option', { groupId }],
  ]) {
    const response = await h.handler(new Request('https://synthetic.invalid/' + action, {
      method: 'POST', headers, body: JSON.stringify(body),
    }));
    assert.equal(response.status, 409);
    assert.match((await response.json()).error, /shared Modifiers/);
  }
});
test('only an Admin can load, save, or publish a boundary with the expected versions', async () => {
  const areaKey = 'qa-area', route = 'aeb80fcf-31da-4450-b347-c0b17059872b';
  const updatedAt = '2026-11-27T12:00:00Z';
  const vertices = [[44.31, 33.29], [44.39, 33.29], [44.38, 33.35]];
  let role = 'Branch Manager', writes = 0, publishedAt = null;
  const h = edge('city-center-customer-admin-api', async (raw, options = {}) => {
    const url = new URL(raw), table = url.pathname.split('/').at(-1);
    if (table === 'cc_sessions') return Response.json([{ user_id: 'qa-user', token_hash: 'synthetic', expires_at: '2099-01-01' }]);
    if (table === 'cc_users') return Response.json([{ id: 'qa-user', role, active: true, username: 'qa', full_name: 'QA' }]);
    if (table === 'cc_area_routes_core') {
      assert.equal(url.searchParams.get('legacy_id'), 'eq.' + areaKey);
      return Response.json([{ id: route }]);
    }
    if (table === 'cc_delivery_area_boundaries') return Response.json([{ vertices, updated_at: updatedAt,
      published_at: publishedAt, published_vertices: publishedAt ? vertices : null }]);
    if (table === 'cc_save_delivery_boundary_v1') {
      writes++;
      assert.deepEqual(JSON.parse(options.body), { p_area_key: areaKey, p_vertices: vertices,
        p_expected_updated_at: updatedAt, p_actor: 'qa-user' });
      return Response.json({ vertices, updatedAt });
    }
    if (table === 'cc_publish_delivery_boundary_v1') {
      writes++;
      const input = JSON.parse(options.body);
      assert.equal(input.p_area_key, areaKey);
      assert.equal(input.p_expected_updated_at, updatedAt);
      assert.equal(input.p_actor, 'qa-user');
      if (input.p_expected_published_at !== publishedAt) {
        return Response.json({ message: 'Boundary changed' }, { status: 400 });
      }
      publishedAt = input.p_publish ? '2026-11-27T12:00:01Z' : null;
      return Response.json({ vertices, updatedAt, publishedAt, publishedVertices: publishedAt ? vertices : null });
    }
    assert.equal(table, 'cc_channel_admin_audit');
    return Response.json([]);
  });
  const headers = { Authorization: 'Bearer synthetic' };
  const get = () => h.handler(new Request('https://synthetic.invalid/delivery-boundary?areaKey=' + areaKey, { headers }));
  const put = () => h.handler(new Request('https://synthetic.invalid/delivery-boundary', {
    method: 'POST', headers, body: JSON.stringify({ areaKey, vertices, updatedAt }),
  }));
  const publish = (version = null, enabled = true) => h.handler(new Request('https://synthetic.invalid/delivery-boundary-publication', {
    method: 'POST', headers, body: JSON.stringify({ areaKey, updatedAt, publishedAt: version, publish: enabled }),
  }));
  assert.equal((await get()).status, 403);
  assert.equal((await put()).status, 403);
  assert.equal((await publish()).status, 403);
  assert.equal(writes, 0);
  role = 'Admin';
  assert.deepEqual(await (await get()).json(), { vertices, updatedAt, publishedAt: null, publishedVertices: null });
  assert.deepEqual(await (await put()).json(), { vertices, updatedAt });
  assert.equal((await publish()).status, 200);
  assert.deepEqual(await (await get()).json(), { vertices, updatedAt, publishedAt, publishedVertices: vertices });
  assert.equal((await publish()).status, 409);
  assert.equal((await publish(publishedAt, false)).status, 200);
  assert.equal(publishedAt, null);
  assert.equal(writes, 4);
});
test('the customer address API checks coordinates and saves only the server-resolved area', async () => {
  let stored = null, lookups = 0;
  const h = edge('city-center-customer-api', async (raw, options = {}) => {
    const url = new URL(raw), table = url.pathname.split('/').at(-1);
    if (table === 'cc_resolve_delivery_location_v1') {
      lookups++;
      const args = JSON.parse(options.body);
      assert.equal(args.p_channel, 'customer_web');
      return Response.json(args.p_longitude > 44.39 ? { status: 'outside' }
        : { status: 'matched', area: { routingKey: 'Covered area' } });
    }
    if (table === 'cc_customers_core') return Response.json([{ id: 'qa-profile' }]);
    assert.equal(table, 'cc_customer_addresses_core');
    if (options.method === 'POST') stored = { id: 'qa-address', ...JSON.parse(options.body) };
    return Response.json(stored ? [stored] : []);
  });
  vm.runInContext('class ComplaintError extends Error {}', h);
  const auth = 'synthetic.' + Buffer.from(JSON.stringify({ sub: 'qa-auth' })).toString('base64url') + '.synthetic';
  const post = (action, body) => h.handler(new Request('https://synthetic.invalid/' + action, {
    method: 'POST', headers: { Authorization: 'Bearer ' + auth }, body: JSON.stringify(body),
  }));
  assert.equal((await post('delivery-location', { latitude: '33.32', longitude: 44.35 })).status, 400);
  assert.equal(lookups, 0);
  assert.deepEqual(await (await post('delivery-location', { latitude: 33.32, longitude: 44.57 })).json(), { status: 'outside' });
  const address = { street: 'Sample street', useMapPin: true, latitude: 33.32, longitude: 44.35 };
  assert.equal((await post('address-save', { ...address, area: 'Wrong area' })).status, 409);
  assert.equal((await post('address-save', { ...address, longitude: 44.57 })).status, 409);
  assert.equal(stored, null);
  const response = await post('address-save', address);
  assert.equal(response.status, 200);
  assert.equal(stored.location_source, 'customer_web_boundary');
  assert.equal(stored.area, 'Covered area');
  assert.equal((await response.json()).address.hasMapPin, true);
});
test('the timeout API requires an Admin, validates settings, and detects stale saves', async () => {
  let role = 'Call Center Agent';
  let settings = { enabled: true, waitMinutes: 2, revision: 1 };
  const calls = [];
  const h = edge('city-center-customer-admin-api', async (url, options = {}) => {
    const endpoint = new URL(url).pathname.split('/').at(-1);
    if (endpoint === 'cc_sessions') return Response.json([{ user_id: 'qa-admin', token_hash: 'synthetic', expires_at: '2099-01-01' }]);
    if (endpoint === 'cc_users') return Response.json([{ id: 'qa-admin', role, active: true, full_name: 'QA', username: 'qa' }]);
    assert.equal(endpoint, 'cc_branch_response_timeout_settings_v1');
    const args = JSON.parse(options.body);
    calls.push(args);
    if (options.method === 'POST' && args.p_enabled !== undefined) {
      if (args.p_expected_revision !== settings.revision) return Response.json({ code: '40001' }, { status: 400 });
      settings = { enabled: args.p_enabled, waitMinutes: args.p_wait_minutes, revision: settings.revision + 1 };
    }
    return Response.json(settings);
  });
  const send = body => h.handler(new Request('https://synthetic.invalid/branch-response-timeout', {
    method: body === undefined ? 'GET' : 'POST', headers: { Authorization: 'Bearer synthetic' },
    body: body === undefined ? undefined : JSON.stringify(body),
  }));
  const change = { enabled: false, waitMinutes: 4, revision: 1, actor: 'untrusted' };
  assert.equal((await send()).status, 403);
  assert.equal((await send(change)).status, 403);
  assert.equal(calls.length, 0);
  role = 'Admin';
  assert.deepEqual(await (await send()).json(), { enabled: true, waitMinutes: 2, revision: 1 });
  assert.equal((await send({ ...change, waitMinutes: 61 })).status, 400);
  assert.deepEqual(await (await send(change)).json(), { enabled: false, waitMinutes: 4, revision: 2 });
  assert.equal((await send({ ...change, waitMinutes: 5 })).status, 409);
  assert.deepEqual(calls, [
    {},
    { p_enabled: false, p_wait_minutes: 4, p_expected_revision: 1, p_actor: 'qa-admin' },
    { p_enabled: false, p_wait_minutes: 5, p_expected_revision: 1, p_actor: 'qa-admin' },
  ]);
});

test('customer tracking and history hide delayed estimates and share the revised estimate after recovery', async () => {
  const customerId = 'synthetic-customer';
  const order = { order_no: '90001', order_id: 'synthetic-order', status: 'waiting',
    created_at: '2026-11-27T12:00:00Z', updated_at: '2026-11-27T12:03:00Z',
    snapshot: { eta: 55, branchUnavailabilityReason: 'offline' } };
  const h = edge('city-center-customer-api', async (raw, init) => {
    const url = new URL(raw), table = url.pathname.split('/').at(-1);
    if (table === 'cc_customer_order_history_page_v1') {
      assert.equal(JSON.parse(init.body).p_customer_id, customerId);
      return Response.json([{ page_at: order.created_at, page_source: 1, page_id: order.order_id, data: order }]);
    }
    if (table === 'cc_orders') {
      assert.equal(url.searchParams.get('customer_id'), 'eq.' + customerId);
      assert.equal(url.searchParams.get('source_code'), 'eq.customer_web');
      return Response.json([order]);
    }
    assert.equal(table, 'cc_order_events');
    assert.equal(url.searchParams.get('order_id'), 'eq.' + order.order_id);
    return Response.json([]);
  });
  const checkReports = async (isDelayed, eta, expectedAt) => {
    const reports = await vm.runInContext(`Promise.all([trackedOrder('${customerId}','90001'), orderHistory('${customerId}')])`, h);
    assert.equal(reports[1].orders.length, 1);
    assert.equal(reports[1].nextCursor, null);
    for (const reply of [reports[0], reports[1].orders[0]]) {
      assert.equal(reply.deliveryDelayed, isDelayed);
      assert.equal(reply.eta, eta);
      assert.equal(reply.expectedAt, expectedAt);
      assert.equal(reply.stateUpdatedAt, order.updated_at);
      assert.equal(Object.hasOwn(reply,'branchUnavailabilityReason'), false);
      assert.equal(Object.hasOwn(reply,'branchResponseTimedOutAt'), false);
    }
  };
  await checkReports(true, null, null);
  order.snapshot = { eta: 55, branchResponseTimedOutAt: order.updated_at };
  await checkReports(true, null, null);
  order.updated_at = '2026-11-27T12:15:00Z';
  order.snapshot = { eta: 40, branchReceivedAt: order.updated_at };
  await checkReports(false, 40, '2026-11-27T12:55:00.000Z');
  order.updated_at = '2026-11-27T12:25:00Z';
  order.snapshot.deliveryEstimateStartedAt = order.updated_at;
  await checkReports(false, 40, '2026-11-27T13:05:00.000Z');
  order.status = 'accepted';
  order.snapshot.branchUnavailabilityReason = 'offline';
  await checkReports(false, 40, '2026-11-27T13:05:00.000Z');
  order.snapshot.deliveryWhen = 'later';
  order.snapshot.scheduledAt = '2026-11-27T17:00:00+03:00';
  await checkReports(false, 40, '2026-11-27T14:00:00.000Z');
  order.snapshot.scheduledAt = '2026-11-27T17:00';
  await checkReports(false, 40, '2026-11-27T14:00:00.000Z');
});

test('customer history validates cursors and binds page and status refresh reads to the owner', async () => {
  const calls = [];
  const h = edge('city-center-customer-api', async (raw, init) => {
    const url = new URL(raw);
    if (url.pathname.endsWith('/cc_customers_core')) {
      assert.equal(url.searchParams.get('auth_user_id'), 'eq.signed-in');
      return Response.json([{ id: 'the-owner' }]);
    }
    assert.equal(url.pathname, '/rest/v1/rpc/cc_customer_order_history_page_v1');
    const args = JSON.parse(init.body);
    calls.push(args);
    assert.equal(args.p_customer_id, 'the-owner');
    const count = args.p_order_nos ? 1 : args.p_before_id ? 2 : 51;
    return Response.json(Array.from({ length: count }, (_, i) => ({
      page_at: '2026-11-28T12:00:00.123456+00:00', page_source: 1, page_id: 'row-' + i,
      data: { order_no: String(10000 + i), status: 'accepted', snapshot: {} },
    })));
  });
  h.claims = () => ({ uid: 'signed-in' });
  const list = body => h.handler(new Request('https://synthetic.invalid/orders', {
    method: 'POST', body: JSON.stringify(body),
  }));
  for (const cursor of [{ at: 'bad', source: 1, id: 'x' }, { at: '2026-11-28', source: 3, id: 'x' }, ['unexpected']]) {
    assert.equal((await list({ cursor })).status, 400);
  }
  assert.equal(calls.length, 0);
  const first = await (await list({ customerId: 'other-account', refreshOrderNos: ['10099', '10099', ['bad']] })).json();
  assert.equal(first.orders.length, 50);
  assert.equal(first.updates.length, 1);
  assert.deepEqual(calls[1].p_order_nos, ['10099']);
  assert.deepEqual(first.nextCursor, { at: '2026-11-28T12:00:00.123456+00:00', source: 1, id: 'row-49' });
  const finish = await (await list({ cursor: first.nextCursor, refreshOrderNos: ['10099'] })).json();
  assert.equal(finish.orders.length, 2);
  assert.equal(finish.nextCursor, null);
  assert.deepEqual(finish.updates, []);
  assert.equal(calls.length, 3);
  assert.equal(calls[2].p_before_at, first.nextCursor.at);
  assert.equal(calls[2].p_before_id, 'row-49');
});

test('customer confirmation returns the saved address and item details on creation and replay', async () => {
  const calls = [];
  const h = edge('city-center-customer-api', async (raw, init) => {
    assert.equal(new URL(raw).pathname, '/rest/v1/rpc/cc_create_customer_channel_order_with_quote_v1');
    calls.push(JSON.parse(init.body));
    return Response.json({
      changed: calls.length === 1,
      order: {
        orderNo: 90001, status: 'waiting', phone: '07701234567',
        address: { street: 'Original street', area: 'Original area', latitude: 33.3, internalNote: 'Staff only' },
        items: [{ sku: 'CC-2030', name: 'مقبلات وسط', qty: 1, note: 'بدون ملح', internalNote: 'Staff only',
          modifiers: [{ optionId: 'salad', name: 'سلطة لهانة', quantity: 3, price: 250 },
            { optionId: 'hummus', name: 'حمص', quantity: 1 }] }],
      },
    });
  });
  h.body = { addressId: 'saved-address', clientRequestId: 'same-request', expectedSubtotal: 5000, expectedTotal: 6000 };
  const submit = async () => JSON.parse(JSON.stringify(await vm.runInContext("createOrder({}, body, 'customer-auth-id')", h)));
  const original = await submit();
  h.body = { ...h.body, addressId: 'different-saved-address' };
  const replay = await submit();
  assert.equal(original.created, true);
  assert.equal(replay.created, false);
  assert.deepEqual(original.order.address, { street: 'Original street', area: 'Original area', phone: '07701234567' });
  assert.deepEqual(replay.order.address, original.order.address);
  assert.deepEqual(original.order.items, [{ sku: 'CC-2030', name: 'مقبلات وسط', qty: 1, note: 'بدون ملح',
    modifiers: [{ optionId: 'salad', name: 'سلطة لهانة', quantity: 3 },
      { optionId: 'hummus', name: 'حمص', quantity: 1 }] }]);
  assert.deepEqual(replay.order.items, original.order.items);
  assert.ok(calls.every(call => call.p_auth_user_id === 'customer-auth-id' && call.p_client_request_id === 'same-request'));
});

test('historical confirmation prefers the latest committed item details when a current snapshot exists', async () => {
  let snapshot = { items: [{ name: 'Updated platter', qty: 2, note: 'Fresh note',
    modifiers: [{ name: 'سلطة لهانة', quantity: 3 }] }] };
  const historicalItems = [{ name_snapshot: 'Imported platter', quantity: 1,
    item_note: 'Original note', modifiers_snapshot: [{ optionId: 'legacy', name: 'حمص', quantity: 1 }] }];
  const h = edge('city-center-customer-api', async raw => {
    const url = new URL(raw), table = url.pathname.split('/').at(-1);
    if (table === 'cc_orders' && url.searchParams.has('customer_id')) return Response.json([]);
    if (table === 'cc_orders_core') {
      assert.equal(url.searchParams.get('customer_id'), 'eq.owner');
      return Response.json([{ id: 51, order_no: 90001, status: 'accepted' }]);
    }
    assert.equal(url.searchParams.get('order_id'), 'eq.51');
    if (table === 'cc_orders') return Response.json([{ snapshot }]);
    return Response.json(table === 'cc_order_items_core' ? historicalItems : []);
  });
  const readOrder = async () => JSON.parse(JSON.stringify(await vm.runInContext("trackedOrder('owner', '90001')", h)));
  const current = await readOrder();
  assert.deepEqual(current.confirmedItems, snapshot.items);
  assert.deepEqual(current.items, historicalItems);
  snapshot = {};
  const imported = await readOrder();
  assert.equal(imported.confirmedItems, undefined);
  assert.deepEqual(imported.items, historicalItems);
});

test('customer tracking returns details only for the owning account and uses the same 404 for missing orders', async () => {
  assert.match(read('backend-supabase/config.toml'), /\[functions\.city-center-customer-api\]\s+verify_jwt = true/);
  const order = { order_id: 'synthetic-order', order_no: '90001', status: 'accepted',
    snapshot: { address: { street: 'Saved street', area: 'Saved area' }, items: [{ name: 'Meal', qty: 2 }] } };
  const reads = [];
  const h = edge('city-center-customer-api', async raw => {
    const url = new URL(raw), table = url.pathname.split('/').at(-1);
    reads.push([table, url.searchParams.get('customer_id'), url.searchParams.get('order_no')]);
    if (table === 'cc_customers_core') {
      const account = url.searchParams.get('auth_user_id');
      return Response.json([{ id: account === 'eq.owner-auth' ? 'owner-customer' : 'other-customer' }]);
    }
    if (table === 'cc_order_events') {
      assert.equal(url.searchParams.get('order_id'), 'eq.synthetic-order');
      return Response.json([]);
    }
    assert.ok(table === 'cc_orders' || table === 'cc_orders_core');
    return Response.json(table === 'cc_orders' && url.searchParams.get('customer_id') === 'eq.owner-customer' &&
      url.searchParams.get('order_no') === 'eq.90001' ? [order] : []);
  });
  // Identities represent tokens already verified by the Supabase gateway.
  h.claims = request => {
    const identity = request.headers.get('Authorization');
    return identity ? { uid: identity } : null;
  };
  h.ComplaintError = class extends Error {};
  const track = (identity, orderNo = '90001') => h.handler(new Request('https://synthetic.invalid/track', {
    method: 'POST', headers: identity ? { Authorization: identity } : {}, body: JSON.stringify({ orderNo }),
  }));
  assert.equal((await track(null)).status, 401);
  assert.equal(reads.length, 0);
  const owner = await track('owner-auth');
  assert.equal(owner.status, 200);
  const details = (await owner.json()).order;
  assert.equal(details.address.street, 'Saved street');
  assert.deepEqual(details.items, [{ name: 'Meal', qty: 2 }]);
  const denied = await track('other-auth');
  const missing = await track('owner-auth', 'no-such-order');
  assert.equal(denied.status, 404);
  assert.equal(missing.status, 404);
  assert.deepEqual(await denied.json(), await missing.json());
  assert.equal(reads.filter(([table]) => table === 'cc_order_events').length, 1);
});

test('customer profile contact email is optional and saving the profile keeps the verified phone', async () => {
  const customer = { id: 'profile-fixture', auth_user_id: 'signed-in', phone_e164: '+9647700000000' };
  let writes = 0;
  const h = edge('city-center-customer-api', async (raw, init) => {
    const url = new URL(raw);
    assert.equal(url.pathname, '/rest/v1/cc_customers_core');
    assert.equal(url.searchParams.get('auth_user_id'), 'eq.signed-in');
    if (init.method === 'PATCH') {
      assert.equal(url.searchParams.get('id'), 'eq.profile-fixture');
      const patch = JSON.parse(init.body);
      assert.deepEqual(Object.keys(patch).sort(), ['first_name', 'last_name', 'updated_at', 'website_contact_email']);
      Object.assign(customer, patch);
      writes++;
    }
    return Response.json([customer]);
  });
  h.claims = () => ({ uid: 'signed-in', phone: customer.phone_e164 });
  const save = contactEmail => h.handler(new Request('https://synthetic.invalid/profile-update', {
    method: 'POST', body: JSON.stringify({ firstName: 'QA', lastName: 'Customer', contactEmail }),
  }));
  assert.equal((await save('incomplete')).status, 400);
  assert.equal(writes, 0);
  const result = await (await save('qa@example.test')).json();
  assert.equal(result.customer.phone, customer.phone_e164);
  assert.equal(result.customer.contactEmail, 'qa@example.test');
  assert.equal((await (await save(null)).json()).customer.contactEmail, null);
  assert.equal(writes, 2);
});

test('a first website profile requires a verified phone on the signed-in account', async () => {
  const h = edge('city-center-customer-api', async (raw, init) => {
    assert.equal(new URL(raw).searchParams.get('auth_user_id'), 'eq.new-account');
    assert.equal(init.method, undefined);
    return Response.json([]);
  });
  await assert.rejects(h.ensureCustomer({ uid: 'new-account', phone: '' }), /تحقّق من رقم واتساب/);
});

test('visible late commit is returned even with timestamp before cursor',async()=>{
 let fingerprint='before',snapshots=0;
 const h=edge('city-center-live-api',async url=>{
  assert.equal(new URL(url).origin,'https://synthetic.invalid');
  if(url.includes('cc_live_state?'))return Response.json([]);
  if(url.includes('cc_order_sync_checkpoint'))return Response.json(fingerprint);
  if(url.includes('cc_order_projection_state')){snapshots++;return Response.json({key:'cc6_orders',value:[{id:'late'}],updated_at:'2026-01-01T00:00:00Z'});}
  throw new Error('Unexpected boundary');
 });
 h.session={role:'Call Center Agent'};
 let rows=await vm.runInContext("getStateRows(session,'2026-09-01','2026-09-05','before')",h);assert.equal(rows.length,0);
 fingerprint='after';rows=await vm.runInContext("getStateRows(session,'2026-09-01','2026-09-05','before')",h);
 assert.equal(rows[0].value[0].id,'late');assert.equal(rows.ordersCheckpoint,'after');assert.equal(snapshots,1);
});
function extract(src,name){
 const m=src.match(new RegExp('^(?:async )?function '+name+'\\([^]*?$', 'm'));assert(m,name);
 if(m[0].endsWith('}'))return m[0];
 return src.slice(m.index).match(/^[^]*?^}/m)[0];
}
const web=read('web/editable-source/app.js');
test('the Call Center countdown uses the latest assignment or recovery and keeps the scheduled time', () => {
 const h=vm.createContext({});
 vm.runInContext(extract(web,'bookedDeliveryTime')+'\n'+extract(web,'orderPromiseDueAt'),h);
 const order={createdAt:'2026-11-27T12:00:00Z',eta:40};
 assert.equal(h.orderPromiseDueAt(order),Date.parse('2026-11-27T12:40:00Z'));
 order.branchReceivedAt='2026-11-27T12:15:00Z';
 assert.equal(h.orderPromiseDueAt(order),Date.parse('2026-11-27T12:55:00Z'));
 order.deliveryEstimateStartedAt='2026-11-27T12:25:00Z';
 assert.equal(h.orderPromiseDueAt(order),Date.parse('2026-11-27T13:05:00Z'));
 order.branchReceivedAt='2026-11-27T12:30:00Z';
 assert.equal(h.orderPromiseDueAt(order),Date.parse('2026-11-27T13:10:00Z'));
 order.deliveryWhen='later';order.scheduledAt='2026-11-27T17:00:00+03:00';
 assert.equal(h.orderPromiseDueAt(order),Date.parse('2026-11-27T14:00:00Z'));
 order.scheduledAt='2026-11-27T17:00';
 assert.equal(h.orderPromiseDueAt(order),Date.parse('2026-11-27T14:00:00Z'));
});
test('sync serializes bootstrap and polling; a queued old-account read never runs',async()=>{
 let release,calls=[];
 const h=vm.createContext({Promise,liveToken:'a',task:async token=>{calls.push(token);await new Promise(r=>release=r);return true}});
 vm.runInContext('let liveSyncTail=Promise.resolve();'+extract(web,'serializeLiveSync'),h);
 const a=vm.runInContext('serializeLiveSync(task)',h);await new Promise(r=>setImmediate(r));
 const b=vm.runInContext('serializeLiveSync(task)',h);h.liveToken='b';release();
 assert.equal(await a,true);assert.equal(await b,false);assert.deepEqual(calls,['a']);
});
test('late old-session bootstrap cannot replace new account or checkpoint',async()=>{
 let release;const h=vm.createContext({Promise,Date,liveToken:'a',setLiveChip(){},coreFetch:()=>new Promise(r=>release=r)});
 vm.runInContext('let liveSyncTail=Promise.resolve();'+extract(web,'serializeLiveSync')+'\n'+extract(web,'liveBootstrap'),h);
 const request=vm.runInContext('liveBootstrap()',h);await new Promise(r=>setImmediate(r));
 h.liveToken='b';release({r:{ok:true},body:{user:{id:'old'},state:{}}});assert.equal(await request,false);
});
test('old-session 401 cannot log out a new account',async()=>{
 let release,logouts=0;const h=vm.createContext({AbortController,setTimeout,clearTimeout,liveToken:'a',fetch:()=>new Promise(r=>release=r),showLoggedOut(){logouts++},setLiveChip(){}});
 vm.runInContext(extract(web,'apiFetch'),h);const request=vm.runInContext("apiFetch('https://synthetic.invalid','bootstrap')",h);
 h.liveToken='b';release(Response.json({error:'expired'},{status:401}));await request;assert.equal(logouts,0);
});
test('staff request timeout includes stalled response body',async()=>{
 const h=vm.createContext({AbortController,setTimeout,clearTimeout,liveToken:'a',fetch:async(u,o)=>({status:200,json:()=>new Promise((resolve,reject)=>o.signal.addEventListener('abort',()=>reject(new Error('timeout'))))})});
 vm.runInContext(extract(web,'apiFetch'),h);await assert.rejects(vm.runInContext("apiFetch('https://synthetic.invalid','bootstrap',{},10)",h),/Invalid server response/);
});
function webHarness(){
 let cache=[];let writes=0;
 const h=vm.createContext({Date,Map,Set,Number,String,JSON,orders:()=>cache,orderContentVersion:o=>o.contentVersion||1,stableOrderStatus:x=>x,
  operationalStatusLevel:x=>({waiting:0,accepted:1,dispatched:2,delivered:3,failed:3,cancelled:3}[x]??-1),
  cacheOrderProjection:v=>{cache=v;writes++},rerenderForRemote(){},liveVersions:{cc6_orders:'checkpoint'},
  preserveOrderOperationalProgress(){throw new Error('Cannot splice stale content')},mergeOrderHistory(){},revisionClone:x=>x});
 for(const n of ['incomingOrderWins','protectOrdersFromVisualRegression','applyAtomicOrder'])vm.runInContext(extract(web,n),h);
 return {h,get:()=>cache,set:v=>cache=v,writes:()=>writes};
}
test('same-status stale poll cannot replace newer content or notes',()=>{
 const w=webHarness();w.set([{id:'1',status:'accepted',contentVersion:4,stateUpdatedAt:'2026-09-05',generalNotes:'new'}]);
 const out=vm.runInContext("protectOrdersFromVisualRegression([{id:'1',status:'accepted',contentVersion:3,stateUpdatedAt:'2026-09-04',generalNotes:'old'}],'2026-09-05')",w.h);
 assert.equal(out[0].generalNotes,'new');assert.equal(out[0].contentVersion,4);
});
test('late list cannot remove a create acknowledged after that list snapshot',()=>{
 const w=webHarness();w.set([{id:'1',status:'waiting',contentVersion:1,stateUpdatedAt:'2026-09-05'}]);
 assert.equal(vm.runInContext("protectOrdersFromVisualRegression([],'2026-09-04')",w.h).length,1);
});
test('older direct response cannot regress status or advance the collection checkpoint',()=>{
 const w=webHarness();w.set([{id:'1',status:'dispatched',contentVersion:4,stateUpdatedAt:'2026-09-05'}]);
 vm.runInContext("applyAtomicOrder({id:'1',status:'accepted',contentVersion:3,stateUpdatedAt:'2026-09-04'},'2026-09-06')",w.h);
 assert.equal(w.get()[0].status,'dispatched');assert.equal(w.writes(),0);assert.equal(w.h.liveVersions.cc6_orders,'checkpoint');
});
test('storage quota failure keeps the server result in memory without throwing',()=>{
 const h=vm.createContext({JSON,localStorage:{setItem(){throw new Error('quota')},removeItem(){}},console:{warn(){}}});
 vm.runInContext('let orderMemoryCache;'+extract(web,'cacheOrderProjection')+";cacheOrderProjection([{id:'committed'}])",h);
 assert.equal(vm.runInContext('orderMemoryCache[0].id',h),'committed');
});
test('50 order clocks read the history once, not 50 times',()=>{
 let reads=0;const els=Array.from({length:50},(_,i)=>({dataset:{orderClock:String(i)},classList:{remove(){},add(){}}}));
 const h=vm.createContext({Map,String,document:{hidden:false,querySelectorAll:q=>q.includes('clock')?els:[]},orders:()=>{reads++;return Array.from({length:6000},(_,i)=>({id:String(i)}));},orderTimingInfo:()=>({text:'now',kind:'remaining'})});
 vm.runInContext(extract(web,'updateOrderTimers')+';updateOrderTimers()',h);assert.equal(reads,1);
 h.document.hidden=true;vm.runInContext('updateOrderTimers()',h);assert.equal(reads,1);
});
const legacyCustomerPath='customer-web/public/app.js';
const legacyCustomerAvailable=fs.existsSync(path.join(root,legacyCustomerPath));
const legacyCustomerOnly={skip:legacyCustomerAvailable?false:'Legacy storefront was replaced. The current storefront has its own order-recovery suite.'};
test('legacy customer refresh outage keeps the session; concurrent refreshes share one request',legacyCustomerOnly,async()=>{
 const customer=read(legacyCustomerPath);
 let requests=0;const original={user:{id:'customer'},refresh_token:'synthetic'};
 const h=vm.createContext({state:{session:original},C:{supabaseUrl:'https://synthetic.invalid'},AbortController,setTimeout,clearTimeout,fetch:async()=>{requests++;return Response.json({error:'offline'},{status:503})},store:{del(){throw new Error('Must retain session')}}});
 vm.runInContext('let sessionRefreshFlight=null;'+extract(customer,'refreshSession'),h);
 const results=await Promise.allSettled([vm.runInContext('refreshSession()',h),vm.runInContext('refreshSession()',h)]);
 assert.equal(requests,1);assert(results.every(r=>r.status==='rejected'));assert.equal(h.state.session,original);
});
test('legacy late refresh does not restore the previous customer after logout',legacyCustomerOnly,async()=>{
 const customer=read(legacyCustomerPath);
 let release;const h=vm.createContext({state:{session:{user:{id:'a'},refresh_token:'synthetic'}},C:{supabaseUrl:'https://synthetic.invalid'},AbortController,setTimeout,clearTimeout,fetch:()=>new Promise(r=>release=r)});
 vm.runInContext('let sessionRefreshFlight=null;'+extract(customer,'refreshSession'),h);
 const pending=vm.runInContext('refreshSession()',h);h.state.session=null;
 release(Response.json({access_token:'new-synthetic',refresh_token:'new-synthetic'}));assert.equal(await pending,null);assert.equal(h.state.session,null);
});
test('patched spreadsheet library retains Arabic modifier import/export values',()=>{
 const XLSX=require(path.join(root,'web/editable-source/vendor/xlsx-0.20.3.min.js'));
 assert.equal(XLSX.version,'0.20.3');const rows=[{name:'سلطة لهانة',quantity:3},{name:'حمص',quantity:1}];
 const workbook=XLSX.utils.book_new();XLSX.utils.book_append_sheet(workbook,XLSX.utils.json_to_sheet(rows),'Modifiers');
 const restored=XLSX.read(XLSX.write(workbook,{type:'buffer',bookType:'xlsx'}),{type:'buffer'});
 assert.deepEqual(XLSX.utils.sheet_to_json(restored.Sheets.Modifiers),rows);
});
test('legacy customer lost response, changed cart and page reload replay exactly one frozen identity',legacyCustomerOnly,async()=>{
 const customer=read(legacyCustomerPath);
 let saved,requestCount=0;const keys=new Set(),calls=[];
 function client(){
  const h=vm.createContext({crypto:webcrypto,JSON,C:{customerApi:'https://synthetic.invalid'},state:{session:{user:{id:'customer-a'}},cart:[{sku:'A'}],lang:'en'},
   CustomerSubmission:{peek:async()=>saved,begin:async(scope,payload)=>saved||=JSON.parse(JSON.stringify({scope,payload})),confirm:async(s,k,response)=>saved={...saved,response},finish:async()=>saved=null},
   ensureOrderingContext:async()=>true,orderItemsPayload:()=>h.state.cart,apiCustomer:async(action,payload)=>{calls.push(JSON.stringify(payload));keys.add(payload.clientRequestId);if(++requestCount===1)throw new Error('response lost after commit');return {order:{orderNo:1}}},
   saveCart(){},store:{del(){}},toast(){},closeOverlay(){},loadOrders:async()=>{},setHash(){},t:x=>x,render(){},loginModal(){}});
  for(const n of ['submissionScope','placeOrder'])vm.runInContext(extract(customer,n),h);return h;
 }
 const first=client();await vm.runInContext('placeOrder()',first);assert(saved);assert.equal(first.state.networkBusy,false);
 const second=client();second.state.cart=[{sku:'B'}];await vm.runInContext('placeOrder()',second);
 assert.equal(keys.size,1);assert.equal(calls[0],calls[1]);assert.equal(second.state.cart[0].sku,'B');assert.equal(saved,null);
});
