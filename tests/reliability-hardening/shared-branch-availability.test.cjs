const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { q, lit, call } = require('./postgres.cjs');

const primary = 'Harithiya';
const backup = 'Naseem';
const areaKey = 'ar_demo_mansour';
const area = 'Mansour';
const draft = {
  branch: primary, autoBranch: primary, branchOverride: null, zoneId: areaKey,
  address: { area }, phone: '07000000000', firstName: 'Synthetic branch test',
  payment: 'Cash', deliveryWhen: 'now', items: [{ sku: 'CC-1001', qty: 1, modifiers: [] }],
};
const fixedTime = "'2026-11-27T10:00:00Z'::timestamptz";
const builtin = (name, now) => name === 'online'
  ? `public.cc_route_customer_channel_order_secure('customer_web',${lit(area)},'now',null,${now})`
  : `public.cc_route_order_secure(${lit(area)},'now',null,${now})`;
const addBackup = `update cc_live_state set updated_at=clock_timestamp(),
  value=(select jsonb_agg(case when route->>'id'=${lit(areaKey)}
    then route || ${lit({ backups: [{ branch: backup, rank: 1 }], backupMode: 'manual' })}
    else route end order by position)
    from jsonb_array_elements(value) with ordinality as routes(route,position))
  where key='cc6_area_routes';`;
const heartbeat = (branch, seenAt) => `update cc_branch_device_heartbeats set last_seen_at=${seenAt}
  where branch=${lit(branch)};`;
const phone = (key, order = draft) => call('cc_create_order_v1', {
  p_client_request_id: key, p_order: order, p_actor: 'Synthetic', p_actor_user_id: null, p_actor_role: 'Call Center Agent',
}).replace(/^select |;$/g, '');
const record = (device, offline = false) =>
  `public.cc_record_branch_device_heartbeat_v1(${lit(primary)},${lit(device)},'synthetic',null,${lit(offline)})`;
const actualOrder = key => `(select count(*) from cc_orders where create_idempotency_key=${lit(key)})`;

test('both routing planners keep a branch through the grace period and bypass it on expiry', async () => {
  const result = await q(`begin;
    ${addBackup}
    ${heartbeat(primary, fixedTime + " - interval '30 seconds'")}
    ${heartbeat(backup, fixedTime)}
    create temp table at_cutoff as select
      ${builtin('online', fixedTime)} as online,${builtin('phone', fixedTime)} as phone;
    create temp table expired as select
      ${builtin('online', fixedTime + " + interval '1 millisecond'")} as online,
      ${builtin('phone', fixedTime + " + interval '1 millisecond'")} as phone;
    delete from cc_branch_device_heartbeats where branch=${lit(backup)};
    select jsonb_build_object('grace',(select jsonb_build_array(online->>'branch',phone->>'branch') from at_cutoff),
      'fallback',(select jsonb_build_array(online->>'branch',phone->>'branch',online#>>'{attempts,0,reason}') from expired),
      'all_unavailable',jsonb_build_array(${builtin('online', fixedTime + " + interval '1 second'")}->'ok',
        ${builtin('phone', fixedTime + " + interval '1 second'")}->'ok'));
    rollback;`);
  assert.deepEqual(result, { grace: [primary, primary], fallback: [backup, backup, 'branch device offline'],
    all_unavailable: [false, false] });
});

test('Call Center can switch an automatic submission to the backup while it keeps an explicit override for review', async () => {
  const automaticKey = randomUUID(), manualKey = randomUUID(), noCandidate = randomUUID();
  const automatic = phone(automaticKey);
  const manual = phone(manualKey, { ...draft, overrideReason: 'Synthetic explicit override', branchOverride: { toBranch: primary } });
  const failed = command => `do $case$ begin perform ${command}; raise exception 'Expected an unavailable branch';
    exception when sqlstate 'CCB01' then null; end $case$;`;
  const result = await q(`begin;
    ${addBackup}
    ${heartbeat(primary, "clock_timestamp()-interval '45 seconds'")}
    ${heartbeat(backup, 'clock_timestamp()')}
    ${failed(manual)}
    create temp table sent as select ${automatic} as result;
    ${heartbeat(backup, "clock_timestamp()-interval '45 seconds'")}
    ${failed(phone(noCandidate))}
    create temp table replay as select ${automatic} as result;
    select jsonb_build_object(
      'sent_to',(select result#>>'{order,branch}' from sent),
      'has_reroute',(select result#>>'{order,rerouteHistory,0,reason}' from sent),
      'manual_not_created',${actualOrder(manualKey)}=0,
      'unavailable_not_created',${actualOrder(noCandidate)}=0,
      'same_order',(select replay.result#>>'{order,id}'=sent.result#>>'{order,id}' and replay.result->'changed'='false'::jsonb from replay,sent));
    rollback;`);
  assert.deepEqual(result, { sent_to: backup, has_reroute: 'Branch device offline', manual_not_created: true,
    unavailable_not_created: true, same_order: true });
});

test('Online Ordering rechecks branch availability at checkout and preserves a previously confirmed order', async () => {
  const user = randomUUID(), customer = randomUUID(), address = randomUUID();
  const requestId = randomUUID(), unavailableId = randomUUID();
  const items = lit([{ sku: 'CC-1001', qty: 1, optionIds: [] }]);
  const checkout = key => `public.cc_create_customer_channel_order_with_quote_v1(
    ${lit(user)},'customer_web',${lit(key)},'delivery',${lit(address)},null,${items},'','now',null,'','Cash',
    (select (result->>'subtotal')::numeric from quote),
    (select (result->>'finalTotal')::numeric from quote))`;
  const result = await q(`begin;
    insert into auth.users(id) values(${lit(user)});
    insert into cc_customers_core(id,auth_user_id,phone,normalized_phone,first_name,last_name)
      values(${lit(customer)},${lit(user)},'07000000000',${lit('qa-'+customer)},'Synthetic','Branch test');
    insert into cc_customer_addresses_core(id,customer_id,area,street)
      values(${lit(address)},${lit(customer)},${lit(area)},'Synthetic street');
    ${addBackup}
    create temp table quote as select
      public.cc_quote_customer_channel_order_secure('customer_web',${lit(customer)},${lit(address)},${items}) as result;
    ${heartbeat(primary, "clock_timestamp()-interval '45 seconds'")}
    create temp table outcome as select ${checkout(requestId)} as result;
    ${heartbeat(backup, "clock_timestamp()-interval '45 seconds'")}
    do $case$ begin
      perform ${checkout(unavailableId)};
      raise exception 'Checkout must reject an area with no available branch';
    exception when raise_exception then
      if sqlerrm <> 'No customer-web branch is available' then raise; end if;
    end $case$;
    create temp table replay as select ${checkout(requestId)} as result;
    select jsonb_build_object('quoted',(select result#>>'{route,branch}' from quote),
      'sent_to',(select result#>>'{order,branch}' from outcome),
      'same_order',(select replay.result#>>'{order,id}'=outcome.result#>>'{order,id}' from replay,outcome),
      'unavailable_not_created',${actualOrder(unavailableId)}=0);
    rollback;`);
  assert.deepEqual(result, { quoted: primary, sent_to: backup, same_order: true, unavailable_not_created: true });
});

test('reconnecting restores both planners and a different device cannot take the current device offline', async () => {
  const result = await q(`begin;
    ${addBackup}
    select ${record('current-device')};
    create temp table other_logout as select ${record('older-device', true)} as result;
    create temp table logout as select ${record('current-device', true)} as result;
    create temp table fallback as select ${builtin('online','clock_timestamp()')} as online,
      ${builtin('phone','clock_timestamp()')} as phone;
    select ${record('current-device')};
    select jsonb_build_object(
      'wrong_logout',(select result->'online' from other_logout),
      'logout',(select result->'online' from logout),
      'fallback',(select jsonb_build_array(online->>'branch',phone->>'branch') from fallback),
      'reconnected',jsonb_build_array(${builtin('online','clock_timestamp()')}->>'branch',
        ${builtin('phone','clock_timestamp()')}->>'branch'),
      'dashboard_online',public.cc_branch_device_health_snapshot_v1()#>'{branches,Harithiya,online}',
      'grace_seconds',public.cc_branch_device_health_snapshot_v1()->'offlineAfterSeconds',
      'anonymous_allowed',has_function_privilege('anon','public.cc_branch_device_health_snapshot_v1()','execute'));
    rollback;`);
  assert.deepEqual(result, { wrong_logout: true, logout: false, fallback: [backup, backup], reconnected: [primary, primary],
    dashboard_online: true, grace_seconds: 30, anonymous_allowed: false });
});
