const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { q, lit } = require('./postgres.cjs');

const areaKey = 'ar_demo_mansour';
const primary = 'Harithiya', backup = 'Naseem';
const boundary = [[44.31, 33.29], [44.39, 33.29], [44.38, 33.35], [44.31, 33.34]];
const onlineRoute = "public.cc_route_customer_channel_order_secure('customer_web','Mansour','now',null,'2026-11-27T10:00:00Z')";
const phoneOrder = branch => `public.cc_canonicalize_order_snapshot_v1(${lit({
  branch, zoneId: areaKey, address: { area: 'Mansour' }, phone: '07000000000',
  firstName: 'Synthetic route case', payment: 'Cash', deliveryWhen: 'now',
  items: [{ sku: 'CC-1001', qty: 1, modifiers: [] }],
})},null,'create')`;
const areaSwitch = (branch, closed, extraMinutes = 0) => `select public.cc_update_area_override_atomic_v1(
  ${lit(branch)},${lit(areaKey)},${lit(closed)},${lit(extraMinutes)},null,'Synthetic branch','Branch Manager');`;

function updateRoute(fee, eta, backups) {
  return `update cc_live_state set updated_at=clock_timestamp(),
    value=(select jsonb_agg(case when area->>'id'=${lit(areaKey)}
      then area || ${lit({ fee, eta, backups, backupMode: 'manual' })}
      else area end order by position)
      from jsonb_array_elements(value) with ordinality as routes(area,position))
    where key='cc6_area_routes';`;
}

function rejects(expression, reason) {
  return `do $case$ begin
    perform ${expression};
    raise exception 'The operation was expected to fail';
    exception when raise_exception then
      if position(${lit(reason)} in sqlerrm)=0 then raise; end if;
  end $case$;`;
}

test('shared fee, ETA and backups apply to both channels without rewriting online-specific settings', async () => {
  const result = await q(`begin;
    ${updateRoute(0, 53, [{ branch: backup, rank: 1 }])}
    create temp table customer_catalog as select public.cc_customer_public_bootstrap_v2('customer_web') as payload;
    select jsonb_build_object(
      'call_fee',${phoneOrder(primary)}->'deliveryFee', 'call_eta',${phoneOrder(primary)}->'eta',
      'online_fee',${onlineRoute}->'deliveryFee', 'online_eta',${onlineRoute}->'eta',
      'provider',${onlineRoute}->'provider',
      'catalog', (select jsonb_build_array(area->'delivery_fee',area->'base_eta_minutes') from customer_catalog,
        jsonb_array_elements(payload->'areas') area where area->>'area'='Mansour'),
      'backup_assigned',exists(select 1 from cc_live_state,
        jsonb_array_elements(value->${lit(backup)}->'areaAssignments') entry
        where key='cc6_branch_load' and entry->>'key'=${lit(areaKey)} and entry->>'role'='backup'));
    rollback;`);
  assert.deepEqual(result, { call_fee: 0, call_eta: 53, online_fee: 0, online_eta: 53,
    provider: 'City Center Delivery', catalog: [0, 53], backup_assigned: true });
});

test('the existing branch switch closes an area in both channels and opening it restores the primary', async () => {
  const result = await q(`begin;
    ${updateRoute(2000, 45, [{ branch: backup, rank: 1 }])}
    ${areaSwitch(primary, true)}
    ${rejects(phoneOrder(primary), 'closed this delivery area')}
    create temp table fallback as select ${onlineRoute} as result;
    ${areaSwitch(backup, true)}
    create temp table all_closed as select ${onlineRoute} as result;
    ${updateRoute(2500, 48, [{ branch: backup, rank: 1 }])}
    create temp table after_edit as select ${onlineRoute} as result;
    ${areaSwitch(primary, false)}
    create temp table after_open as select ${onlineRoute} as result;
    update cc_channel_branches set accepting_orders=false
    where channel_code='customer_web' and branch_id=(select id from cc_branches_core where legacy_name=${lit(primary)});
    select jsonb_build_object(
      'fallback',(select result->>'branch' from fallback),
      'closed_result',(select result->>'error' from all_closed),
      'preserved_after_edit',(select result->>'error' from after_edit),
      'primary_reason',(select result#>>'{attempts,0,reason}' from fallback),
      'unrelated_area',(public.cc_route_customer_channel_order_secure('customer_web','Karrada','now',null,'2026-11-27T10:00:00Z')->>'ok')::boolean,
      'reopened',(select result->>'branch' from after_open),
      'online_paused',${onlineRoute}->>'error',
      'call_reopened',${phoneOrder(primary)}->>'branch');
    rollback;`);
  assert.deepEqual(result, { fallback: backup, closed_result: 'NO_BRANCH_AVAILABLE', preserved_after_edit: 'NO_BRANCH_AVAILABLE',
    primary_reason: 'area closed by branch', reopened: primary, online_paused: 'NO_BRANCH_AVAILABLE',
    call_reopened: primary, unrelated_area: true });
});

test('the drawing draft is tied to the same area, checks shape and edit version, and never changes routing', async () => {
  const malformed = [[44.31, 33.29], [44.39, 33.35], [44.38, 33.29], [44.31, 33.34]];
  const save = (shape, timestamp = 'null') => `public.cc_save_delivery_boundary_v1(${lit(areaKey)},${lit(shape)},${timestamp},null)`;
  const result = await q(`begin;
    ${rejects(save(malformed), 'Boundary edges cannot cross')}
    create temp table draft as select ${save(boundary)} as saved;
    ${rejects(save(boundary), 'Boundary changed')}
    ${areaSwitch(primary, true)}
    create temp table closed as select ${onlineRoute} as result;
    select ${save([], "(select (saved->>'updatedAt')::timestamptz from draft)")};
    select jsonb_build_object(
      'saved', (select saved->'vertices' from draft),
      'cleared', (select area.vertices from cc_delivery_area_boundaries area
        join cc_area_routes_core r on r.id=area.route_id where r.legacy_id=${lit(areaKey)}),
      'same_route', ${onlineRoute}=(select result from closed),
      'private', not has_table_privilege('authenticated','cc_delivery_area_boundaries','select'));
    rollback;`);
  assert.deepEqual(result, { saved: boundary, cleared: [], same_route: true, private: true });
});

test('delivery ETA adds the chosen branch’s area delay exactly once, including after fallback', async () => {
  const result = await q(`begin;
    ${updateRoute(2000, 40, [{ branch: backup, rank: 1 }])}
    update cc_live_state set value=jsonb_set(
      jsonb_set(value,array[${lit(primary)},'delayMinutes'],'3'::jsonb),
      array[${lit(backup)},'delayMinutes'],'5'::jsonb)
    where key='cc6_branch_load';
    update cc_channel_delivery_providers set eta_buffer_minutes=7 where channel_code='customer_web' and code='city_center_delivery';
    update cc_channel_branches c set extra_delay_minutes=case b.legacy_name when ${lit(primary)} then 4 else 5 end
      from cc_branches_core b where c.branch_id=b.id and c.channel_code='customer_web'
        and b.legacy_name in (${lit(primary)},${lit(backup)});
    ${areaSwitch(primary, false, 15)}
    ${areaSwitch(backup, false, 8)}
    create temp table primary_eta as select ${onlineRoute} as online,${phoneOrder(primary)} as phone;
    ${areaSwitch(primary, true, 15)}
    select jsonb_build_object(
      'primary',(select jsonb_build_array(online->'eta',online->'delayMinutes',phone->'eta') from primary_eta),
      'backup',jsonb_build_array(${onlineRoute}->>'branch',${onlineRoute}->'eta',
        ${onlineRoute}->'delayMinutes',${phoneOrder(backup)}->'eta'));
    rollback;`);
  assert.deepEqual(result, { primary: [69, 22, 58], backup: [backup, 65, 18, 53] });
});

test('Online Ordering recalculates the ETA at checkout and uses the saved ETA on a retry', async () => {
  const user = randomUUID(), customer = randomUUID(), address = randomUUID(), orderKey = randomUUID();
  const items = lit([{ sku: 'CC-1001', qty: 1, optionIds: [] }]);
  const quote = `public.cc_quote_customer_channel_order_secure('customer_web',${lit(customer)},${lit(address)},${items})`;
  const send = `public.cc_create_customer_channel_order_with_quote_v1(
    ${lit(user)},'customer_web',${lit(orderKey)},'delivery',${lit(address)},null,
    ${items},'','now',null,'','Cash',
    (select (payload->>'subtotal')::numeric from reviewed),
    (select (payload->>'finalTotal')::numeric from reviewed))`;
  const result = await q(`begin;
    insert into auth.users(id) values(${lit(user)});
    insert into cc_customers_core(id,auth_user_id,phone,normalized_phone,first_name,last_name)
      values(${lit(customer)},${lit(user)},'07000000000',${lit('qa-'+customer)},'Synthetic','ETA');
    insert into cc_customer_addresses_core(id,customer_id,area,street)
      values(${lit(address)},${lit(customer)},'Mansour','Synthetic street');
    ${updateRoute(2000, 40, [])}
    ${areaSwitch(primary, false, 5)}
    create temp table reviewed as select ${quote} as payload;
    ${areaSwitch(primary, false, 15)}
    create temp table confirmed as select ${send} as payload;
    ${areaSwitch(primary, false, 25)}
    create temp table replay as select ${send} as payload;
    select jsonb_build_object(
      'reviewed',(select payload#>'{route,eta}' from reviewed),
      'confirmed',(select payload#>'{order,eta}' from confirmed),
      'saved',(select snapshot->'eta' from cc_orders where create_idempotency_key=${lit(orderKey)}),
      'current_quote',${quote}#>'{route,eta}',
      'replayed',(select payload#>'{order,eta}' from replay),
      'same_order',(select confirmed.payload#>>'{order,id}'=replay.payload#>>'{order,id}' from confirmed,replay));
    rollback;`);
  assert.deepEqual(result, { reviewed: 45, confirmed: 55, saved: 55, current_quote: 65, replayed: 55, same_order: true });
});
