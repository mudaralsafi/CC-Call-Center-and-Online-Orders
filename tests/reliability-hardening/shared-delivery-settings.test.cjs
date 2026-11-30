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

function rejects(expression, reason, code = 'P0001') {
  return `do $case$ begin
    perform ${expression};
    raise exception 'The operation was expected to fail';
    exception when sqlstate ${lit(code)} then
      if position(${lit(reason)} in sqlerrm)=0 then raise; end if;
  end $case$;`;
}

test('online all-day availability covers the last minute while keeping other schedule rules', async () => {
  const customer = randomUUID(), address = randomUUID();
  const branchId = `(select id from cc_branches_core where legacy_name=${lit(primary)})`;
  const routeAt = time => `public.cc_route_customer_channel_order_secure('customer_web','Mansour','now',null,${lit(time)})`;
  const okAt = time => `${routeAt(time)}->'ok'`;
  const reasonAt = time => `${routeAt(time)}#>>'{attempts,0,reason}'`;
  const beforeMidnight = '2026-11-27T20:59:59.999999Z';
  const midnight = '2026-11-27T21:00:00Z';
  const items = lit([{ sku: 'CC-1001', qty: 1, optionIds: [] }]);
  const hours = (open, close) => `update cc_channel_branch_hours
    set enabled=true,open_time=time ${lit(open)},close_time=time ${lit(close)}
    where channel_code='customer_web' and branch_id=${branchId};`;
  const result = await q(`begin;
    ${updateRoute(2000, 45, [])}
    ${hours('00:00', '23:59')}
    update cc_channel_branches set pickup_enabled=true
      where channel_code='customer_web' and branch_id=${branchId};
    update cc_sales_channels set services=array['delivery','pickup'] where code='customer_web';
    insert into cc_customers_core(id,phone,normalized_phone,first_name,last_name)
      values(${lit(customer)},'07000000000',${lit('qa-'+customer)},'Synthetic','Midnight');
    insert into cc_customer_addresses_core(id,customer_id,area,street)
      values(${lit(address)},${lit(customer)},'Mansour','Synthetic street');
    create temp table all_day as select jsonb_build_object(
      'last_minute',${okAt('2026-11-27T20:59:31Z')},
      'last_instant',${okAt(beforeMidnight)},
      'midnight',${okAt(midnight)},
      'delivery_quote',public.cc_quote_customer_channel_order_secure(
        'customer_web',${lit(customer)},${lit(address)},${items},'now',null,${lit(beforeMidnight)}
      )#>>'{route,branch}',
      'pickup_quote',public.cc_quote_customer_channel_pickup_order_secure(
        'customer_web',${lit(customer)},${branchId},${items},${lit(beforeMidnight)}
      )->>'branch') as result;
    update cc_channel_branch_hours set enabled=false where channel_code='customer_web'
      and branch_id=${branchId} and day_of_week=6;
    create temp table disabled_day as select ${reasonAt(midnight)} as result;
    ${hours('00:00', '23:58')}
    create temp table regular as select jsonb_build_array(
      ${okAt('2026-11-27T20:58:00Z')},${okAt('2026-11-27T20:58:01Z')}) as result;
    ${hours('23:00', '02:00')}
    create temp table overnight as select jsonb_build_array(
      ${okAt('2026-11-27T19:59:59Z')},${okAt(beforeMidnight)},
      ${okAt(midnight)},${okAt('2026-11-27T23:00:01Z')}) as result;
    ${hours('00:00', '23:59')}
    update cc_channel_branches set accepting_orders=false
      where channel_code='customer_web' and branch_id=${branchId};
    select jsonb_build_object(
      'all_day',(select result from all_day),
      'disabled_day',(select result from disabled_day),
      'regular',(select result from regular),
      'overnight',(select result from overnight),
      'paused',${reasonAt(beforeMidnight)});
    rollback;`);
  assert.deepEqual(result, {
    all_day: { last_minute: true, last_instant: true, midnight: true, delivery_quote: primary, pickup_quote: primary },
    disabled_day: 'closed for channel',
    regular: [true, false], overnight: [false, true, true, false],
    paused: 'not accepting orders',
  });
});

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

test('online overnight availability carries forward only from the previous enabled day', async () => {
  const customer = randomUUID(), address = randomUUID();
  const branchId = `(select id from cc_branches_core where legacy_name=${lit(primary)})`;
  const routeAt = time => `public.cc_route_customer_channel_order_secure('customer_web','Mansour','now',null,${lit(time)})`;
  const okAt = time => `${routeAt(time)}->'ok'`;
  const saturdayAfterMidnight = '2026-11-27T21:30:00Z';
  const sundayAfterMidnight = '2026-11-28T21:30:00Z';
  const items = lit([{ sku: 'CC-1001', qty: 1, optionIds: [] }]);
  const result = await q(`begin;
    ${updateRoute(2000, 45, [])}
    update cc_channel_branch_hours h set open_time=slot.opens,close_time=slot.closes,enabled=true
      from (values (5,time '23:00',time '02:00'),(6,time '10:00',time '22:00'),
        (0,time '20:00',time '03:00'),(1,time '10:00',time '22:00')) slot(day,opens,closes)
      where h.channel_code='customer_web' and h.branch_id=${branchId} and h.day_of_week=slot.day;
    update cc_channel_branches set pickup_enabled=true
      where channel_code='customer_web' and branch_id=${branchId};
    update cc_sales_channels set services=array['delivery','pickup'] where code='customer_web';
    insert into cc_customers_core(id,phone,normalized_phone,first_name,last_name)
      values(${lit(customer)},'07000000000',${lit('qa-'+customer)},'Synthetic','Overnight');
    insert into cc_customer_addresses_core(id,customer_id,area,street)
      values(${lit(address)},${lit(customer)},'Mansour','Synthetic street');
    create temp table schedule_result as select jsonb_build_object(
      'friday',jsonb_build_array(${okAt('2026-11-26T22:30:00Z')},${okAt('2026-11-27T20:00:00Z')}),
      'saturday',jsonb_build_array(${okAt(saturdayAfterMidnight)},${okAt('2026-11-27T23:00:00Z')},
        ${okAt('2026-11-27T23:00:01Z')},${okAt('2026-11-28T06:59:59Z')},${okAt('2026-11-28T07:00:00Z')}),
      'sunday',jsonb_build_array(${okAt(sundayAfterMidnight)},${okAt('2026-11-29T17:00:00Z')}),
      'monday',${okAt('2026-11-29T23:30:00Z')},
      'delivery_quote',public.cc_quote_customer_channel_order_secure(
        'customer_web',${lit(customer)},${lit(address)},${items},'now',null,${lit(saturdayAfterMidnight)}
      )#>>'{route,branch}',
      'pickup_quote',public.cc_quote_customer_channel_pickup_order_secure(
        'customer_web',${lit(customer)},${branchId},${items},${lit(saturdayAfterMidnight)}
      )->>'branch') as result;
    update cc_channel_branch_hours set open_time=time '22:00',close_time=time '01:00'
      where channel_code='customer_web' and branch_id=${branchId} and day_of_week=6;
    create temp table week_wrap as select ${okAt(sundayAfterMidnight)} as result;
    update cc_channel_branch_hours set enabled=false
      where channel_code='customer_web' and branch_id=${branchId} and day_of_week=6;
    select (select result from schedule_result) || jsonb_build_object(
      'week_wrap',(select result from week_wrap),
      'disabled',jsonb_build_array(${okAt(saturdayAfterMidnight)},${okAt(sundayAfterMidnight)}));
    rollback;`);
  assert.deepEqual(result, {
    friday: [false, true], saturday: [true, true, false, false, true],
    sunday: [false, true], monday: true, delivery_quote: primary, pickup_quote: primary,
    week_wrap: true, disabled: [false, false],
  });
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

test('a published sample pin routes to the backup during a primary closure and returns to the primary on reopening', async () => {
  const inside = "public.cc_resolve_delivery_location_v1('customer_web',33.32,44.35)";
  const outside = "public.cc_resolve_delivery_location_v1('customer_web',33.47,44.57)";
  const quote = "public.cc_quote_customer_channel_order_secure('customer_web','d543746d-3dc2-425a-bcd5-0df32d3f43f3','d8aff313-a66c-47ca-a4b6-960c62312040','[{\"sku\":\"CC-1001\",\"qty\":1}]','now',null,'2026-11-27T10:00:00Z')";
  const originalDraft = "(select (saved->>'updatedAt')::timestamptz from boundary_draft)";
  const publishedAt = "(select (saved->>'publishedAt')::timestamptz from boundary_publication)";
  const publish = (draft, version, on = true) =>
    `public.cc_publish_delivery_boundary_v1(${lit(areaKey)},${draft},${version},${on},null)`;
  const matchesPreview = table => `(select result#>>'{route,branch}'=preview->>'branch'
    and result->'deliveryFee'=preview->'deliveryFee' and result#>'{route,eta}'=preview->'eta' from ${table})`;
  const result = await q(`begin;
    ${updateRoute(2000, 45, [{ branch: backup, rank: 1 }])}
    insert into cc_customers_core(id,phone,normalized_phone,first_name,last_name)
      values('d543746d-3dc2-425a-bcd5-0df32d3f43f3','07000000000','qa-map-customer','Synthetic','Customer');
    insert into cc_customer_addresses_core(id,customer_id,area,street,latitude,longitude,location_source)
      values('d8aff313-a66c-47ca-a4b6-960c62312040','d543746d-3dc2-425a-bcd5-0df32d3f43f3','Mansour','Sample street',33.32,44.35,'customer_web_boundary');
    create temp table boundary_draft as select public.cc_save_delivery_boundary_v1(${lit(areaKey)},${lit(boundary)},null,null) as saved;
    create temp table before_publish as select ${inside} as location;
    ${rejects(quote, 'Delivery map pin needs to be confirmed again')}
    create temp table boundary_publication as select ${publish(originalDraft, 'null')} as saved;
    ${rejects(publish(originalDraft, 'null'), 'Boundary changed')}
    create temp table boundary_catalog as select public.cc_customer_public_bootstrap_v2('customer_web') as data;
    create temp table primary_quote as select ${quote} as result, ${onlineRoute} as preview;
    ${areaSwitch(primary, true)}
    create temp table backup_quote as select ${quote} as result, ${onlineRoute} as preview;
    ${areaSwitch(backup, true)}
    create temp table unavailable_preview as select ${onlineRoute} as result;
    ${rejects(quote, 'No customer-web branch')}
    ${areaSwitch(primary, false)}
    create temp table reopened_quote as select ${quote} as result, ${onlineRoute} as preview;
    create temp table cleared_draft as select public.cc_save_delivery_boundary_v1(${lit(areaKey)},'[]',${originalDraft},null) as saved;
    ${rejects(publish(originalDraft, publishedAt), 'Boundary changed')}
    create temp table after_draft_change as select ${inside} as location;
    select ${publish("(select (saved->>'updatedAt')::timestamptz from cleared_draft)", publishedAt, false)};
    ${rejects(quote, 'Delivery map pin needs to be confirmed again')}
    select jsonb_build_object(
      'draft_status',(select location->>'status' from before_publish),
      'public_coverage',(select entry->'has_published_boundary' from boundary_catalog,jsonb_array_elements(data->'areas') entry where entry->>'area'='Mansour'),
      'outside',${outside}->>'status',
      'area',(select location#>>'{area,routingKey}' from after_draft_change),
      'primary',(select result#>>'{route,branch}' from primary_quote),
      'backup',(select result#>>'{route,branch}' from backup_quote),
      'reopened',(select result#>>'{route,branch}' from reopened_quote),
      'matchingQuote',${matchesPreview('primary_quote')} and ${matchesPreview('backup_quote')} and ${matchesPreview('reopened_quote')},
      'unavailable',(select result->>'error' from unavailable_preview),
      'unpublished',${inside}->>'status',
      'private',not has_function_privilege('authenticated','public.cc_resolve_delivery_location_v1(text,double precision,double precision)','execute'));
    rollback;`);
  assert.deepEqual(result, {
    draft_status: 'outside', public_coverage: true, outside: 'outside', area: 'Mansour',
    primary, backup, reopened: primary, matchingQuote: true, unavailable: 'NO_BRANCH_AVAILABLE', unpublished: 'outside', private: true,
  });
});

test('adjacent areas can publish and overlapping drafts leave their published map intact', async () => {
  const adjacentKey = 'ar_demo_karrada';
  const left = [[44.31, 33.29], [44.35, 33.29], [44.35, 33.35], [44.31, 33.35]];
  const right = [[44.35, 33.29], [44.39, 33.29], [44.39, 33.35], [44.35, 33.35]];
  const overlapping = [[44.33, 33.31], [44.38, 33.31], [44.38, 33.34], [44.33, 33.34]];
  const contained = [[44.32, 33.30], [44.34, 33.30], [44.34, 33.33], [44.32, 33.33]];
  const date = (table, key = 'updatedAt') => `(select (result->>'${key}')::timestamptz from ${table})`;
  const save = (key, shape, version = 'null') => `public.cc_save_delivery_boundary_v1(${lit(key)},${lit(shape)},${version},null)`;
  const check = (key, draft) => `public.cc_check_delivery_boundary_v1(${lit(key)},${date(draft)})`;
  const publish = (key, draft, previous = 'null') =>
    `public.cc_publish_delivery_boundary_v1(${lit(key)},${date(draft)},${previous},true,null)`;
  const result = await q(`begin;
    create temp table left_draft as select ${save(areaKey, left)} as result;
    select ${publish(areaKey, 'left_draft')};
    create temp table right_draft as select ${save(adjacentKey, right)} as result;
    create temp table adjacency as select ${check(adjacentKey,'right_draft')} as result;
    create temp table right_publication as select ${publish(adjacentKey, 'right_draft')} as result;
    create temp table crossing_draft as select ${save(adjacentKey, overlapping, date('right_draft'))} as result;
    create temp table conflict_check as select ${check(adjacentKey,'crossing_draft')} as result;
    ${rejects(publish(adjacentKey,'crossing_draft', date('right_publication','publishedAt')), 'Boundary overlaps', 'PZ001')}
    create temp table contained_draft as select ${save(adjacentKey, contained, date('crossing_draft'))} as result;
    select jsonb_build_object(
      'touching',(select result->'conflicts' from adjacency),
      'conflicts',(select jsonb_array_length(result->'conflicts') from conflict_check),
      'name',(select result#>>'{conflicts,0,nameEn}' from conflict_check),
      'conflictingKey',(select result#>>'{conflicts,0,areaKey}' from conflict_check),
      'overlay',(select result#>>'{conflicts,0,geometry,type}' from conflict_check),
      'contained',jsonb_array_length(${check(adjacentKey,'contained_draft')}->'conflicts'),
      'oldOutline',(select b.published_vertices from cc_delivery_area_boundaries b join cc_area_routes_core r on r.id=b.route_id where r.legacy_id=${lit(adjacentKey)}),
      'left',public.cc_resolve_delivery_location_v1('customer_web',33.32,44.34)#>>'{area,routingKey}',
      'right',public.cc_resolve_delivery_location_v1('customer_web',33.32,44.36)#>>'{area,routingKey}',
      'private',not has_function_privilege('authenticated','public.cc_check_delivery_boundary_v1(text,timestamptz)','execute'));
    rollback;`);
  assert.deepEqual(result, {
    touching: [], conflicts: 1, name: 'Mansour', conflictingKey: areaKey, overlay: 'Polygon',
    contained: 1, oldOutline: right, left: 'Mansour', right: 'Karrada', private: true,
  });
});

test('simultaneous overlapping publishes can only publish one area', async () => {
  const keys = [areaKey, 'ar_demo_karrada'];
  try {
    const starts = await Promise.all(keys.map(key => q(`select public.cc_save_delivery_boundary_v1(${lit(key)},${lit(boundary)},null,null);`)));
    const published = await Promise.allSettled(keys.map((key, index) => q(`
      select public.cc_publish_delivery_boundary_v1(${lit(key)},${lit(starts[index].updatedAt)},null,true,null);`)));
    assert.equal(published.filter(entry => entry.status === 'fulfilled').length, 1);
    assert.match(String(published.find(entry => entry.status === 'rejected').reason), /Boundary overlaps/);
  } finally {
    await q(`delete from cc_delivery_area_boundaries where route_id in
      (select id from cc_area_routes_core where legacy_id in (${keys.map(lit).join(',')}));`);
  }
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
