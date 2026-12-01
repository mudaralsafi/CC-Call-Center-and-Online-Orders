const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');
const { q, lit, call } = require('./postgres.cjs');

const sku = 'CC-1001';
const group = randomUUID(), salad = randomUUID(), hummus = randomUUID(), single = randomUUID();
const groupAlias = randomUUID(), saladAlias = randomUUID();
const listing = `(select id from cc_channel_menu_items where channel_code='customer_web' and sku=${lit(sku)})`;
const branch = `(select id from cc_branches_core where legacy_name='Harithiya')`;
const option = id => `(select id from cc_effective_channel_modifier_options
  where channel_code='customer_web' and item_id=${listing} and shared_option_id=${lit(id)})`;
const repeated = [
  { name: 'سلطة لهانة', price: 250, quantity: 3, repeatable: true },
  { name: 'حمص', price: 0, quantity: 1, repeatable: true },
];
const phoneItem = [
  { optionId: 'qa-cabbage', quantity: 3 },
  { optionId: 'qa-hummus', quantity: 1 },
];
const draft = {
  branch: 'Harithiya', zoneId: 'ar_demo_mansour', address: { area: 'Mansour' },
  phone: '07000000000', firstName: 'Synthetic modifier order', payment: 'Cash',
  deliveryWhen: 'now', items: [{ sku, qty: 1, modifiers: phoneItem }],
};

function onlineItems(ids) {
  return `jsonb_build_array(jsonb_build_object('sku',${lit(sku)},'qty',1,
    'optionIds',jsonb_build_array(${ids.map(option).join(',')})))`;
}

function quote(ids, forBranch = branch) {
  return `private.cc_quote_customer_channel_items('customer_web',${forBranch},${onlineItems(ids)})`;
}

const goodQuote = quote([salad, salad, salad, hummus]);

function withModifiers(sql) {
  return q(`
    begin;
    insert into cc_modifier_groups_shared(id,code,name_en,name_ar,required,min_select,max_select)
      values(${lit(group)},'qa-portion-group','QA portions','خيارات تجريبية',true,4,4);
    insert into cc_modifier_options_shared(id,group_id,code,name_en,name_ar,price_delta,is_repeatable,max_quantity,sort_order)
      values(${lit(salad)},${lit(group)},'qa-cabbage','Cabbage salad','سلطة لهانة',250,true,3,0),
            (${lit(hummus)},${lit(group)},'qa-hummus','Hummus','حمص',0,true,4,1),
            (${lit(single)},${lit(group)},'qa-single','Single option','اختيار واحد',0,false,1,2);
    insert into cc_menu_item_modifier_groups_shared(item_id,group_id)
      select id,${lit(group)} from cc_menu_items_core where sku=${lit(sku)};
    select private.cc_materialize_shared_modifiers(now(),null,'Synthetic','Admin');
    insert into cc_channel_modifier_groups(channel_code,id,item_id,shared_group_id,name_en)
      values('customer_web',${lit(groupAlias)},${listing},${lit(group)},'Old group label');
    insert into cc_channel_modifier_options(channel_code,id,group_id,shared_option_id,name_en,price_delta)
      values('customer_web',${lit(saladAlias)},${lit(groupAlias)},${lit(salad)},'Old option label',0);
    ${sql}
    rollback;
  `);
}

function expectRejection(expression, fragment) {
  return `do $case$ begin
    perform ${expression};
    raise exception 'The order should have been rejected';
    exception when raise_exception then
      if position(${lit(fragment)} in sqlerrm)=0 then raise; end if;
  end $case$;`;
}

test('public online catalog inherits shared rules and fees without changing existing storefront IDs', async () => {
  const result = await withModifiers(`
    update cc_modifier_options_shared set sort_order=3 where id=${lit(salad)};
    create temp table catalog as select public.cc_customer_public_bootstrap_v2('customer_web') as payload;
    select jsonb_build_object(
      'group', (select jsonb_build_array(entry->'min_select',entry->'max_select') from catalog,
        jsonb_array_elements(payload->'modifierGroups') entry where entry->>'id'=${lit(groupAlias)}),
      'option', (select jsonb_build_array(entry->'name_ar',entry->'repeatable',entry->'max_quantity',entry->'price_delta')
        from catalog,jsonb_array_elements(payload->'modifierOptions') entry where entry->>'id'=${lit(saladAlias)}),
      'stable_id', ${option(salad)}, 'quote', ${goodQuote}->'items');
  `);
  assert.deepEqual(result.group, [4, 4]);
  assert.deepEqual(result.option, ['سلطة لهانة', true, 3, 250]);
  assert.equal(result.stable_id, saladAlias);
  const [line] = result.quote;
  assert.equal(line.unitPrice - line.basePrice, 750);
  assert.equal(line.modifiers[0].optionId, saladAlias);
  assert.deepEqual(line.modifiers.map(({ optionId, ...modifier }) => modifier), repeated);
});

test('hiding an inherited group is specific to the website and resetting restores the same IDs', async () => {
  const edit = (mode, expected) => `public.cc_set_website_modifier_assignment('qa-portion-group',${listing},'${mode}','${expected}',null)`;
  const phoneQuote = `public.cc_canonicalize_order_snapshot_v1(${lit(draft)},null,'create')`;
  const result = await withModifiers(`
    create temp table seen(key text, value jsonb);
    insert into seen values ('inherited',to_jsonb(${option(salad)}));
    select ${edit('hide', 'inherit')};
    select ${edit('hide', 'inherit')};
    do $case$ begin
      perform ${edit('include', 'inherit')};
      raise exception 'A stale editor must not overwrite a website assignment';
    exception when serialization_failure then null; end $case$;
    insert into seen values ('hidden',to_jsonb((select count(*) from cc_effective_channel_modifier_options
      where channel_code='customer_web' and item_id=${listing} and shared_option_id=${lit(salad)})));
    insert into seen values ('call',${phoneQuote}#>'{items,0,modifiers,0,quantity}');
    ${expectRejection(`private.cc_customer_modifier_selection('customer_web',${listing},null,jsonb_build_array(${lit(saladAlias)}))`, 'no longer available')}
    select ${edit('inherit', 'hide')};
    insert into seen values ('reset',to_jsonb(${option(salad)}));
    select jsonb_object_agg(key,value) from seen;
  `);
  assert.deepEqual(result, { inherited: saladAlias, hidden: 0, call: 3, reset: saladAlias });
});

test('website-only groups can be included explicitly and Call Center-only groups stay off the website', async () => {
  const code = 'mg_' + randomUUID(), phoneCode = 'mg_' + randomUUID(), onlineOnlyItem = randomUUID();
  const result = await withModifiers(`
    set local role service_role;
    select public.cc_create_scoped_modifier_group(${lit(code)},'Website sides','إضافات','website',null,'Synthetic');
    select public.cc_create_scoped_modifier_group(${lit(code)},'Website sides','إضافات','website',null,'Synthetic');
    select public.cc_create_scoped_modifier_group(${lit(phoneCode)},'Phone sides',null,'call',null,'Synthetic');
    select public.cc_set_website_modifier_assignment(${lit(code)},${listing},'include','inherit',null);
    insert into cc_channel_menu_items(channel_code,id,sku,name_en)
      values('customer_web',${lit(onlineOnlyItem)},'QA-WEBSITE-MODIFIERS','Synthetic website item');
    select public.cc_set_website_modifier_assignment(${lit(code)},${lit(onlineOnlyItem)},'include','inherit',null);
    insert into cc_menu_item_modifier_groups_shared(item_id,group_id)
      select i.id,g.id from cc_menu_items_core i cross join cc_modifier_groups_shared g
      where i.sku=${lit(sku)} and g.code=${lit(phoneCode)};
    do $case$ begin
      insert into cc_menu_item_modifier_groups_shared(item_id,group_id)
        select i.id,g.id from cc_menu_items_core i cross join cc_modifier_groups_shared g
        where i.sku=${lit(sku)} and g.code=${lit(code)};
      raise exception 'Website-only assignment unexpectedly reached the Call Center';
    exception when raise_exception then
      if position('Website-only modifier groups cannot be assigned' in sqlerrm)=0 then raise; end if;
    end $case$;
    select jsonb_build_object(
      'scope', (select entry->>'salesChannels' from jsonb_array_elements(cc_modifier_channel_overview()->'groups') entry
        where entry->>'id'=${lit(code)}),
      'website', (select count(*) from cc_effective_channel_modifier_groups v join cc_modifier_groups_shared g on g.id=v.shared_group_id
        where v.channel_code='customer_web' and v.item_id=${listing} and g.code=${lit(code)}),
      'websiteOnlyItem', (select count(*) from cc_effective_channel_modifier_groups v join cc_modifier_groups_shared g on g.id=v.shared_group_id
        where v.channel_code='customer_web' and v.item_id=${lit(onlineOnlyItem)} and g.code=${lit(code)}),
      'phone', (select count(*) from cc_effective_channel_modifier_groups v join cc_modifier_groups_shared g on g.id=v.shared_group_id
        where v.channel_code='customer_web' and v.item_id=${listing} and g.code=${lit(phoneCode)}),
      'private', not has_function_privilege('authenticated','public.cc_set_website_modifier_assignment(text,uuid,text,text,uuid)','EXECUTE')
    );
  `);
  assert.deepEqual(result, { scope: 'website', website: 1, websiteOnlyItem: 1, phone: 0, private: true });
});

test('both channels reject over-limit portions and honor the shared branch availability switch', async () => {
  const phoneQuote = items => `public.cc_canonicalize_order_snapshot_v1(${lit({ ...draft, items: [{ sku, qty: 1, modifiers: items }] })},null,'create')`;
  const result = await withModifiers(`
    ${expectRejection(quote([salad, salad, hummus]), 'invalid choices')}
    ${expectRejection(quote([salad, salad, salad, hummus, hummus]), 'invalid choices')}
    ${expectRejection(quote([salad, salad, salad, salad]), 'Too many portions')}
    ${expectRejection(quote([salad, salad, single, single]), 'Too many portions')}
    ${expectRejection(phoneQuote([{ optionId: 'qa-cabbage', quantity: 4 }]), 'maximum quantity')}
    update cc_live_state set value=jsonb_build_object('Harithiya',jsonb_build_object('qa-cabbage',false))
    where key='cc6_modifier_avail';
    ${expectRejection(goodQuote, 'unavailable at branch')}
    ${expectRejection(phoneQuote(phoneItem), 'unavailable at branch')}
    select jsonb_build_object('charged_without_branch',${quote([salad, salad, salad, hummus], 'null')}#>'{items,0,modifiers,0,quantity}');
  `);
  assert.deepEqual(result, { charged_without_branch: 3 });
});

test('saved modifier portions and item notes agree with receipts after an approved online edit', async () => {
  const auth = randomUUID(), customer = randomUUID(), address = randomUUID();
  const actor = await q("select to_jsonb(id) from cc_users where username='audit-admin';");
  assert.ok(actor, 'Synthetic administrator must be seeded');
  const twoEach = phoneItem.map(choice => ({ ...choice, quantity: 2 }));
  const phoneDraft = { ...draft, items: [{ sku, qty: 1, modifiers: twoEach }] };
  const phone = call('cc_create_order_v1', {
    p_client_request_id: randomUUID(), p_order: phoneDraft, p_actor: 'Synthetic',
    p_actor_user_id: actor, p_actor_role: 'Call Center Agent',
  }).replace(/^select |;$/g, '');
  const online = `public.cc_create_customer_channel_order_v1(
    ${lit(auth)},'customer_web',${lit(randomUUID())},'delivery',${lit(address)},null,
    ${onlineItems([salad, salad, hummus, hummus])})`;
  const accept = name => `select public.cc_execute_order_action_v1(
    ${lit(randomUUID())},saved->>'id','accept','waiting',(saved->>'contentVersion')::integer,
    'Synthetic',${lit(actor)},'Branch Manager',saved->>'branch') from ${name};`;
  const result = await withModifiers(`
    insert into auth.users(id) values(${lit(auth)});
    insert into cc_customers_core(id,auth_user_id,phone,normalized_phone,first_name,last_name)
      values(${lit(customer)},${lit(auth)},'07000000000',${lit('qa-'+customer)},'Synthetic','Customer');
    insert into cc_customer_addresses_core(id,customer_id,area,street)
      values(${lit(address)},${lit(customer)},'Mansour','Synthetic street');
    create temp table phone_order as select ${phone}->'order' as saved;
    create temp table online_order as select ${online}->'order' as saved;
    ${accept('phone_order')}
    ${accept('online_order')}
    create temp table online_accepted as
      select public.cc_order_projection_one_v1(saved->>'id') saved from online_order;
    create temp table online_revision as select public.cc_submit_order_change_v1(
      p_order_id=>saved->>'id', p_idempotency_key=>${lit(randomUUID())},
      p_expected_status=>'accepted', p_expected_content_version=>(saved->>'contentVersion')::integer,
      p_change_mode=>'revision',
      p_snapshot=>jsonb_set(jsonb_set(jsonb_set(saved,
        '{items,0,modifiers,0,quantity}', '2'), '{items,0,modifiers,1,quantity}', '2'),
        '{items,0,note}', to_jsonb('بدون ملح'::text)),
      p_revision=>'{"summary":"Synthetic item edit"}', p_actor=>'Synthetic',
      p_actor_user_id=>${lit(actor)}, p_actor_role=>'Call Center Agent'
    ) as result from online_accepted;
    create temp table awaiting_approval as select snapshot#>'{items,0}' item
      from cc_orders join online_order on order_id=saved->>'id';
    select public.cc_ack_order_change_v1(
      saved->>'id','revision',result->>'changeId','Synthetic',${lit(actor)},'Branch Manager',saved->>'branch'
    ) from online_accepted,online_revision;
    delete from cc_modifier_options_shared where id=${lit(salad)};
    ${expectRejection(`private.cc_quote_customer_channel_items('customer_web',${branch},
      ${lit([{ sku, qty: 1, optionIds: [saladAlias] }])})`, 'no longer available for this item')}
    delete from cc_modifier_groups_shared where id=${lit(group)};
    select jsonb_build_object(
      'deleted_group_visible',exists(select 1 from cc_effective_channel_modifier_groups where id=${lit(groupAlias)}),
      'phone',(select receipt_snapshot#>'{items,0,modifiers}' from cc_print_jobs,phone_order where order_id=saved->>'id' and kind='initial'),
      'online',(select receipt_snapshot#>'{items,0,modifiers}' from cc_print_jobs,online_order where order_id=saved->>'id' and kind='initial'),
      'pending',(select item->'modifiers' from awaiting_approval),
      'saved_after_approval',(select snapshot#>'{items,0}' from cc_orders,online_order where order_id=saved->>'id'),
      'revision_receipt',(select receipt_snapshot#>'{items,0}' from cc_print_jobs,online_order where order_id=saved->>'id' and kind='revision'));
  `);
  const portions = modifiers => modifiers.map(({ optionId, ...modifier }) => modifier);
  assert.equal(result.deleted_group_visible, false);
  const expected = repeated.map(modifier => ({ ...modifier, quantity: 2 }));
  assert.deepEqual(portions(result.phone), expected);
  assert.deepEqual(portions(result.online), expected);
  assert.deepEqual(portions(result.pending), expected);
  assert.deepEqual(portions(result.saved_after_approval.modifiers), repeated.map(modifier => ({ ...modifier, quantity: 2 })));
  assert.equal(result.saved_after_approval.note, 'بدون ملح');
  assert.deepEqual(result.revision_receipt, result.saved_after_approval);
});

test('online delivery uses the first eligible branch that can fulfill the whole cart', async () => {
  const auth = randomUUID(), customer = randomUUID(), address = randomUUID(), request = randomUUID();
  const items = `${onlineItems([salad, salad, salad, hummus])} || '[{"sku":"CC-1002","qty":1}]'::jsonb`;
  const delivery = lines => `public.cc_quote_customer_channel_order_secure(
    'customer_web',${lit(customer)},${lit(address)},${lines})`;
  const submit = `public.cc_create_customer_channel_order_with_quote_v1(
    ${lit(auth)},'customer_web',${lit(request)},'delivery',${lit(address)},null,
    ${items},'','now',null,'','Cash',
    (select (payload->>'subtotal')::numeric from reviewed),
    (select (payload->>'finalTotal')::numeric from reviewed))`;
  const result = await withModifiers(`
    insert into auth.users(id) values(${lit(auth)});
    insert into cc_customers_core(id,auth_user_id,phone,normalized_phone,first_name,last_name)
      values(${lit(customer)},${lit(auth)},'07000000000',${lit('qa-'+customer)},'Synthetic','Cart routing');
    insert into cc_customer_addresses_core(id,customer_id,area,street)
      values(${lit(address)},${lit(customer)},'Mansour','Synthetic street');
    update cc_live_state set updated_at=clock_timestamp(),
      value=(select jsonb_agg(case when area->>'id'='ar_demo_mansour' then
        area || '{"backupMode":"manual","eta":40,"backups":[{"branch":"Naseem","rank":1},{"branch":"Jadriya Mall","rank":2}]}'::jsonb
        else area end order by position) from jsonb_array_elements(value) with ordinality as routes(area,position))
    where key='cc6_area_routes';
    update cc_channel_branches c set extra_delay_minutes=case b.legacy_name when 'Naseem' then 12 else 20 end
      from cc_branches_core b where c.branch_id=b.id and c.channel_code='customer_web'
        and b.legacy_name in ('Naseem','Jadriya Mall');
    create temp table primary_quote as select ${delivery(items)} as payload;
    select public.cc_set_availability_atomic_v1('Harithiya','CC-1001',false,null,'Synthetic','Branch Manager');
    create temp table physical_item_fallback as select ${delivery(items)} as payload;
    select public.cc_set_availability_atomic_v1('Harithiya','CC-1001',true,null,'Synthetic','Branch Manager');
    insert into cc_channel_item_availability(channel_code,branch_id,item_id,available)
      select 'customer_web',b.id,i.id,false from cc_branches_core b cross join cc_channel_menu_items i
      where i.channel_code='customer_web' and (b.legacy_name,i.sku) in (('Harithiya','CC-1001'),('Naseem','CC-1002'))
      on conflict (channel_code,branch_id,item_id) do update set available=false;
    create temp table item_fallback as select ${delivery(items)} as payload;
    update cc_channel_item_availability a set available=true from cc_branches_core b,cc_channel_menu_items i
      where a.channel_code='customer_web' and i.channel_code=a.channel_code and a.branch_id=b.id and a.item_id=i.id
        and (b.legacy_name,i.sku) in (('Harithiya','CC-1001'),('Naseem','CC-1002'));
    update cc_live_state set value='{"Harithiya":{"qa-cabbage":false}}'::jsonb where key='cc6_modifier_avail';
    create temp table reviewed as select ${delivery(items)} as payload;
    update cc_live_state set value='{"Harithiya":{"qa-cabbage":false},"Naseem":{"qa-cabbage":false}}'::jsonb
      where key='cc6_modifier_avail';
    create temp table confirmed as select ${submit} as payload;
    update cc_live_state set value=value || '{"Jadriya Mall":{"qa-cabbage":false}}'::jsonb where key='cc6_modifier_avail';
    ${expectRejection(delivery(items), 'unavailable at branch: سلطة لهانة')}
    ${expectRejection(delivery(`${items} || '[{"sku":"MISSING","qty":1}]'::jsonb`), 'item MISSING is unavailable')}
    ${expectRejection(delivery(onlineItems([salad, salad, hummus])), 'invalid choices')}
    create temp table replay as select ${submit} as payload;
    insert into cc_channel_item_availability(channel_code,branch_id,item_id,available)
      select 'customer_web',id,${listing},false from cc_branches_core
      where legacy_name in ('Harithiya','Naseem','Jadriya Mall')
      on conflict (channel_code,branch_id,item_id) do update set available=false;
    ${expectRejection(delivery(items), 'item CC-1001 is sold out')}
    select jsonb_build_object(
      'early_address_plan',public.cc_route_customer_channel_order_secure('customer_web','Mansour')->>'branch',
      'primary',(select payload#>>'{route,branch}' from primary_quote),
      'physical_item_fallback',(select payload#>>'{route,branch}' from physical_item_fallback),
      'item_fallback',(select payload#>>'{route,branch}' from item_fallback),
      'reviewed',(select jsonb_build_array(payload#>>'{route,branch}',payload#>'{route,eta}') from reviewed),
      'confirmed',(select jsonb_build_array(payload#>>'{order,branch}',payload#>'{order,eta}',
        jsonb_array_length(payload#>'{order,items}'),payload#>'{order,items,0,modifiers,0,quantity}') from confirmed),
      'same_order',(select confirmed.payload#>>'{order,id}'=replay.payload#>>'{order,id}' and
        replay.payload->'changed'='false'::jsonb from confirmed,replay),
      'single_order',(select count(*) from cc_orders where create_idempotency_key=${lit(request)}),
      'private',not has_function_privilege('authenticated',
        'private.cc_plan_customer_delivery(text,text,text,timestamptz,timestamptz,jsonb)','execute'));
  `);
  assert.deepEqual(result, {
    early_address_plan: 'Harithiya', primary: 'Harithiya', item_fallback: 'Jadriya Mall',
    physical_item_fallback: 'Naseem',
    reviewed: ['Naseem', 52], confirmed: ['Jadriya Mall', 60, 2, 3],
    same_order: true, single_order: 1, private: true,
  });
});

test('a branch rejection safely moves an unaccepted online order and preserves the confirmed checkout', async () => {
  const auth = randomUUID(), customer = randomUUID(), address = randomUUID(), command = randomUUID();
  const [actor, otherActor] = await Promise.all([
    q("select to_jsonb(id) from cc_users where username='audit-admin';"),
    q("select to_jsonb(id) from cc_users where username='audit-second-admin';"),
  ]);
  assert.ok(actor && otherActor, 'Synthetic staff identities must be seeded');
  const items = onlineItems([salad, salad, salad, hummus]);
  const create = () => `public.cc_create_customer_channel_order_v1(
    ${lit(auth)},'customer_web',${lit(randomUUID())},'delivery',${lit(address)},null,${items})`;
  const id = table => `(select saved->>'id' from ${table})`;
  const action = (order, branch, reason = 'item-unavailable', version = 1, options = {}) => {
    const request = options.command ?? randomUUID();
    const verb = options.verb ?? 'reject';
    return `public.cc_execute_order_action_v1(${lit(request)},${id(order)},${lit(verb)},'waiting',
      ${version},'Synthetic',${lit(options.actor ?? actor)},'Branch Manager',${lit(branch)},
      ${lit(reason)},${lit(reason ? 'Synthetic ' + reason : null)})`;
  };
  const snapshot = table => `(select snapshot from cc_orders where order_id=${id(table)})`;
  const result = await withModifiers(`
    insert into auth.users(id) values(${lit(auth)});
    insert into cc_customers_core(id,auth_user_id,phone,normalized_phone,first_name,last_name)
      values(${lit(customer)},${lit(auth)},'07000000000',${lit('qa-'+customer)},'Synthetic','Rejection');
    insert into cc_customer_addresses_core(id,customer_id,area,street)
      values(${lit(address)},${lit(customer)},'Mansour','Synthetic street');
    update cc_live_state set updated_at=clock_timestamp(),
      value=(select jsonb_agg(case when area->>'id'='ar_demo_mansour' then
        area || '{"backupMode":"manual","eta":40,"backups":[{"branch":"Naseem","rank":1},{"branch":"Jadriya Mall","rank":2}]}'::jsonb
        else area end order by position) from jsonb_array_elements(value) with ordinality as routes(area,position))
    where key='cc6_area_routes';
    update cc_channel_branches c set extra_delay_minutes=12
      from cc_branches_core b where c.branch_id=b.id and c.channel_code='customer_web' and b.legacy_name='Naseem';
    create temp table moved as select ${create()}->'order' as saved;
    create temp table wrong_address as select ${create()}->'order' as saved;
    create temp table price_changed as select ${create()}->'order' as saved;
    create temp table exhausted as select ${create()}->'order' as saved;
    create temp table stock_blocked as select ${create()}->'order' as saved;
    create temp table redirected as select ${action('moved','Harithiya','item-unavailable',1,{command})} as result;
    create temp table move_snapshot as select ${snapshot('moved')} as saved;
    create temp table print_before as select count(*) as jobs from cc_print_jobs where order_id=${id('moved')};
    create temp table replay as select ${action('moved','Harithiya','item-unavailable',1,{command})} as result;
    create temp table stranger as select ${action('moved','Harithiya','item-unavailable',1,{command,actor:otherActor})} as result;
    create temp table stale_accept as select ${action('moved','Harithiya',null,1,{verb:'accept'})} as result;
    do $test$ begin
      update cc_orders set branch='Harithiya' where order_id=${id('moved')};
      raise exception 'Expected the declined branch to stay excluded';
    exception when raise_exception then
      if sqlerrm <> 'An online order cannot return to a branch that rejected it' then raise; end if;
    end $test$;
    create temp table accepted as select ${action('moved','Naseem',null,2,{verb:'accept'})} as result;
    create temp table replay_after_accept as select ${action('moved','Harithiya','item-unavailable',1,{command})} as result;
    create temp table address_result as select ${action('wrong_address','Harithiya','wrong-address')} as result;
    update cc_channel_menu_items set price_override=90000 where channel_code='customer_web' and sku=${lit(sku)};
    create temp table price_result as select ${action('price_changed','Harithiya','item-unavailable')} as result;
    update cc_channel_menu_items set price_override=null where channel_code='customer_web' and sku=${lit(sku)};
    select ${action('exhausted','Harithiya','branch-unavailable')};
    select ${action('exhausted','Naseem','item-unavailable',2)};
    create temp table no_backup as select ${action('exhausted','Jadriya Mall','item-unavailable',3)} as result;
    update cc_live_state set value='{"Naseem":{"qa-cabbage":false}}'::jsonb where key='cc6_modifier_avail';
    create temp table stock_result as select ${action('stock_blocked','Harithiya','item-unavailable')} as result;
    select jsonb_build_object(
      'original_branch',(select saved->>'branch' from moved),
      'redirected',(select jsonb_build_array(result->>'code',result#>>'{order,branch}',
        result#>>'{order,status}',result#>'{order,contentVersion}',result->'order' ? 'items') from redirected),
      'confirmed_preserved',(select (moved.saved->'items',moved.saved->'finalTotal',moved.saved->'discount')
        is not distinct from (move_snapshot.saved->'items',move_snapshot.saved->'finalTotal',move_snapshot.saved->'discount')
        from moved,move_snapshot),
      'new_eta',(select saved->'eta' from move_snapshot),
      'declined_reason',(select saved#>>'{rerouteHistory,-1,reasonId}' from move_snapshot),
      'rejection_events',(select count(*) from cc_order_events where event_key=${lit('order-action:'+command)}),
      'waiting_has_no_cancel_reason',(select not (saved ? 'cancelReasonId') from move_snapshot),
      'replay',(select jsonb_build_array(result->'replayed',result->'changed',result->'order' ? 'phone') from replay),
      'replay_after_accept',(select jsonb_build_array(result->'replayed',result#>>'{order,status}',result->'order' ? 'items') from replay_after_accept),
      'stranger',(select jsonb_build_array(result->>'code',result ? 'order') from stranger),
      'stale_accept',(select result->>'code' from stale_accept),
      'accepted',(select result#>>'{order,status}' from accepted),
      'receipt',(select jsonb_build_array((select jobs from print_before),count(*),
        max((receipt_snapshot#>>'{items,0,modifiers,0,quantity}')::integer))
        from cc_print_jobs where order_id=${id('moved')}),
      'wrong_address',(select result#>>'{order,cancelReasonId}' from address_result),
      'higher_current_price',(select result#>>'{order,status}' from price_result),
      'stock_selected',(select result#>>'{order,branch}' from stock_result),
      'no_backup',(select jsonb_build_array(result#>>'{order,status}',result#>>'{order,cancelReasonId}',
        result#>>'{order,rerouteHistory,0,to}',result#>>'{order,rerouteHistory,1,to}') from no_backup));
  `);
  assert.deepEqual(result, {
    original_branch: 'Harithiya', redirected: ['ORDER_REROUTED', 'Naseem', 'waiting', 2, false],
    confirmed_preserved: true, new_eta: 52, declined_reason: 'item-unavailable', waiting_has_no_cancel_reason: true, rejection_events: 1,
    replay: [true, false, false], replay_after_accept: [true, 'waiting', false],
    stranger: ['ORDER_BRANCH_MISMATCH', false], stale_accept: 'ORDER_BRANCH_MISMATCH',
    accepted: 'accepted', receipt: [0, 1, 3], wrong_address: 'wrong-address',
    higher_current_price: 'cancelled', stock_selected: 'Jadriya Mall',
    no_backup: ['cancelled', 'item-unavailable', 'Naseem', 'Jadriya Mall'],
  });
});

test('a branch response timeout uses the saved settings, reroutes once, and flags orders without a backup', async () => {
  const auth = randomUUID(), customer = randomUUID(), address = randomUUID();
  const actor = await q("select to_jsonb(id) from cc_users where username='audit-admin';");
  const create = () => `public.cc_create_customer_channel_order_v1(
    ${lit(auth)},'customer_web',${lit(randomUUID())},'delivery',${lit(address)},null,
    ${onlineItems([salad, salad, salad, hummus])})`;
  const settings = (enabled, minutes, revision, by = actor) =>
    `public.cc_branch_response_timeout_settings_v1(${lit(enabled)},${minutes},${revision},${lit(by)})`;
  const id = table => `(select saved->>'id' from ${table})`;
  const makeDue = table => `update cc_orders set branch_response_due_at=clock_timestamp()-interval '1 second' where order_id=${id(table)};`;
  const accept = (table, name, version) => `public.cc_execute_order_action_v1(
    ${lit(randomUUID())},${id(table)},'accept','waiting',${version},'Synthetic',${lit(actor)},'Branch Manager',${lit(name)})`;
  const result = await withModifiers(`
    update private.cc_branch_response_policy set timer_generation=timer_generation+100;
    insert into auth.users(id) values(${lit(auth)});
    insert into cc_customers_core(id,auth_user_id,phone,normalized_phone,first_name,last_name)
      values(${lit(customer)},${lit(auth)},'07000000000',${lit('qa-'+customer)},'Synthetic','Response timeout');
    insert into cc_customer_addresses_core(id,customer_id,area,street)
      values(${lit(address)},${lit(customer)},'Mansour','Synthetic street');
    update cc_live_state set updated_at=clock_timestamp(),
      value=(select jsonb_agg(case when area->>'id'='ar_demo_mansour' then
        area || '{"backupMode":"manual","eta":40,"backups":[{"branch":"Naseem","rank":1},{"branch":"Jadriya Mall","rank":2}]}'::jsonb
        else area end order by position) from jsonb_array_elements(value) with ordinality as routes(area,position))
    where key='cc6_area_routes';
    update cc_channel_branches c set extra_delay_minutes=12
      from cc_branches_core b where c.branch_id=b.id and c.channel_code='customer_web' and b.legacy_name='Naseem';

    create temp table original_policy as select public.cc_branch_response_timeout_settings_v1() as config;
    create temp table original as select ${create()}->'order' as saved;
    create temp table original_due as select branch_response_due_at as deadline
      from cc_orders where order_id=${id('original')};
    select ${settings(true, 4, 1)};
    create temp table longer as select ${create()}->'order' as saved;
    create temp table deadlines as select
      (select branch_response_due_at=original_due.deadline from cc_orders,original_due where order_id=${id('original')}) as kept,
      (select round(extract(epoch from branch_response_due_at-created_at)) from cc_orders where order_id=${id('longer')}) as seconds;
    create temp table scheduled as select ${create()}->'order' as saved;
    -- Model a future assignment directly while scheduled checkout is disabled.
    update cc_orders set snapshot=snapshot || jsonb_build_object(
      'deliveryWhen','later','scheduledAt',clock_timestamp()+interval '2 hours'
    ) where order_id=${id('scheduled')};
    do $expected$ begin
      perform ${settings(false, 4, 1)};
      raise exception 'Expected a stale settings conflict';
    exception when serialization_failure then null; end $expected$;
    do $expected$ begin
      perform ${settings(true, 0, 2)};
      raise exception 'Expected invalid settings to be rejected';
    exception when invalid_parameter_value then null; end $expected$;
    do $expected$ begin
      perform ${settings(false, 4, 2, randomUUID())};
      raise exception 'Expected an Admin account to be required';
    exception when insufficient_privilege then null; end $expected$;
    ${makeDue('original')}
    select ${settings(false, 4, 2)};
    create temp table disabled as select private.cc_retry_unanswered_online_orders() as processed;
    create temp table while_disabled as select ${create()}->'order' as saved;
    select ${settings(true, 2, 3)};
    create temp table old_timers as select private.cc_retry_unanswered_online_orders() as processed;
    create temp table moved as select ${create()}->'order' as saved;
    create temp table escalation as select ${create()}->'order' as saved;

    ${makeDue('moved')}
    create temp table first_batch as select private.cc_retry_unanswered_online_orders() as processed;
    create temp table after_move as select snapshot, branch, branch_response_due_at,
      (select count(*) from cc_print_jobs where order_id=${id('moved')}) as jobs
      from cc_orders where order_id=${id('moved')};
    create temp table stale_accept as select ${accept('moved','Harithiya',1)} as result;
    do $expected$ begin
      update cc_orders set branch='Harithiya' where order_id=${id('moved')};
      raise exception 'Expected the original branch to stay excluded';
    exception when raise_exception then
      if sqlerrm <> 'An online order cannot return to a branch whose response timed out' then raise; end if;
    end $expected$;
    select ${accept('moved','Naseem',2)};

    update cc_channel_menu_items set price_override=90000 where channel_code='customer_web' and sku=${lit(sku)};
    ${makeDue('escalation')}
    select private.cc_retry_unanswered_online_orders();
    create temp table escalated as select public.cc_order_projection_one_v1(${id('escalation')}) as saved;
    create temp table another_batch as select private.cc_retry_unanswered_online_orders() as processed;
    select ${accept('escalation','Harithiya',1)};
    select jsonb_build_object(
      'original', (select config from original_policy),
      'expected_wait', (select jsonb_build_array(kept,seconds) from deadlines),
      'config_writes', (select count(*) from cc_channel_admin_audit where resource_type='branch_response_timeout'),
      'eligibility', (select bool_and(branch_response_due_at is null) from cc_orders
        where order_id in (${id('scheduled')},${id('while_disabled')},${id('moved')},${id('escalation')})),
      'stopped', (select disabled.processed=0 and old_timers.processed=0 from disabled,old_timers),
      'moved', (select jsonb_build_array(after_move.branch, after_move.snapshot->>'status', after_move.snapshot->'eta',
        after_move.snapshot#>>'{rerouteHistory,-1,kind}', after_move.branch_response_due_at>clock_timestamp(), jobs)
        from after_move),
      'confirmed_checkout', (select (after_move.snapshot->'items',after_move.snapshot->'finalTotal',after_move.snapshot->'discount')
        is not distinct from (moved.saved->'items',moved.saved->'finalTotal',moved.saved->'discount')
        from after_move,moved),
      'moved_once', (select first_batch.processed=1 and another_batch.processed=0 from first_batch,another_batch),
      'stale_accept', (select result->>'code' from stale_accept),
      'escalated', (select jsonb_build_array(saved->>'status',saved->>'branch',saved ? 'branchResponseTimedOutAt') from escalated),
      'escalation_cleared', (select status='accepted' and not (snapshot ? 'branchResponseTimedOutAt')
        from cc_orders where order_id=${id('escalation')}),
      'receipts', (select jsonb_build_array(count(*),min(branch)) from cc_print_jobs where order_id=${id('moved')}),
      'timeout_events', (select count(*) from cc_order_events where event_type='branch_response_timeout'
        and order_id in (${id('moved')},${id('escalation')})),
      'permissions', jsonb_build_array(
        has_function_privilege('service_role','public.cc_branch_response_timeout_settings_v1(boolean,integer,integer,uuid)','execute'),
        has_function_privilege('authenticated','public.cc_branch_response_timeout_settings_v1(boolean,integer,integer,uuid)','execute'),
        has_function_privilege('service_role','private.cc_retry_unanswered_online_orders()','execute')));
  `);
  assert.deepEqual(result, {
    original: { enabled: true, waitMinutes: 2, revision: 1 },
    expected_wait: [true, 240], config_writes: 3, eligibility: true, stopped: true,
    moved: ['Naseem','waiting',52,'branch-response-timeout',true,0], confirmed_checkout: true,
    moved_once: true, stale_accept: 'ORDER_BRANCH_MISMATCH',
    escalated: ['waiting','Harithiya',true], escalation_cleared: true, receipts: [1,'Naseem'],
    timeout_events: 2, permissions: [true,false,false],
  });
});

test('the timeout worker skips a due order while the accepting branch holds its lock', async () => {
  const auth = randomUUID(), customer = randomUUID(), address = randomUUID();
  const actor = await q("select to_jsonb(id) from cc_users where username='audit-admin';");
  const order = await q(`
    begin;
    insert into auth.users(id) values(${lit(auth)});
    insert into cc_customers_core(id,auth_user_id,phone,normalized_phone,first_name,last_name)
      values(${lit(customer)},${lit(auth)},'07000000000',${lit('qa-'+customer)},'Synthetic','Concurrent acceptance');
    insert into cc_customer_addresses_core(id,customer_id,area,street)
      values(${lit(address)},${lit(customer)},'Mansour','Synthetic street');
    create temp table placed as select public.cc_create_customer_channel_order_v1(
      ${lit(auth)},'customer_web',${lit(randomUUID())},'delivery',${lit(address)},null,
      '[{"sku":"CC-1001","qty":1}]') -> 'order' as order_value;
    update cc_orders set branch_response_due_at=clock_timestamp()-interval '1 second'
      where order_id=(select order_value->>'id' from placed);
    commit;
    select order_value from placed;
  `);
  const session = 'qa-accept-before-timeout-' + randomUUID().slice(0, 8);
  const acceptance = q(`
    set application_name=${lit(session)};
    begin;
    select public.cc_execute_order_action_v1(
      ${lit(randomUUID())},${lit(order.id)},'accept','waiting',1,'Synthetic',${lit(actor)},'Branch Manager',${lit(order.branch)});
    select pg_sleep(3);
    commit;
  `);
  try {
    let holdingLock = false;
    for (let attempts = 0; attempts < 35 && !holdingLock; attempts++) {
      holdingLock = await q(`
        select to_jsonb(exists(select 1 from pg_stat_activity
          where application_name=${lit(session)} and wait_event='PgSleep'));
      `);
      if (!holdingLock) await delay(30);
    }
    assert(holdingLock, 'Acceptance must hold the order lock while the worker runs');
    assert.equal(await q('select to_jsonb(private.cc_retry_unanswered_online_orders());'), 0);
  } finally {
    await acceptance;
  }
  const result = await q(`
    select jsonb_build_object('status',status,'branch',branch,'timer',branch_response_due_at,
      'events',(select count(*) from cc_order_events where order_id=${lit(order.id)} and event_type='branch_response_timeout'),
      'receipts',(select count(*) from cc_print_jobs where order_id=${lit(order.id)}))
    from cc_orders where order_id=${lit(order.id)};
  `);
  assert.deepEqual(result, { status: 'accepted', branch: order.branch, timer: null, events: 0, receipts: 1 });
});

test('the server safely handles offline, closed and busy branches for orders still waiting', async () => {
  const auth = randomUUID(), customer = randomUUID(), address = randomUUID();
  const actor = await q("select to_jsonb(id) from cc_users where username='audit-admin';");
  const create = () => `public.cc_create_customer_channel_order_v1(
    ${lit(auth)},'customer_web',${lit(randomUUID())},'delivery',${lit(address)},null,
    ${onlineItems([salad, salad, salad, hummus])})`;
  const id = table => `(select saved->>'id' from ${table})`;
  const accept = (table, name, version) => `public.cc_execute_order_action_v1(
    ${lit(randomUUID())},${id(table)},'accept','waiting',${version},'Synthetic',${lit(actor)},'Branch Manager',${lit(name)})`;
  const primarySettings = values => `update cc_live_state set updated_at=clock_timestamp(),
    value=jsonb_set(value,'{Harithiya}',coalesce(value->'Harithiya','{}') || ${lit(values)})
    where key='cc6_branch_load';`;
  const primaryHours = enabled => `update cc_channel_branch_hours h set enabled=${lit(enabled)}
    from cc_branches_core b where b.id=h.branch_id and b.legacy_name='Harithiya' and h.channel_code='customer_web';`;
  const heartbeat = age => `update cc_branch_device_heartbeats set last_seen_at=clock_timestamp()-make_interval(secs=>${age})
    where branch='Harithiya';`;
  const projection = name => `public.cc_order_projection_one_v1(${id(name)})`;
  const result = await withModifiers(`
    insert into auth.users(id) values(${lit(auth)});
    insert into cc_customers_core(id,auth_user_id,phone,normalized_phone,first_name,last_name)
      values(${lit(customer)},${lit(auth)},'07000000000',${lit('qa-'+customer)},'Synthetic','Unavailable branch');
    insert into cc_customer_addresses_core(id,customer_id,area,street)
      values(${lit(address)},${lit(customer)},'Mansour','Synthetic street');
    update cc_live_state set updated_at=clock_timestamp(),
      value=(select jsonb_agg(case when area->>'id'='ar_demo_mansour' then
        area || '{"backupMode":"manual","eta":40,"backups":[{"branch":"Naseem","rank":1},{"branch":"Jadriya Mall","rank":2}]}'::jsonb
        else area end order by position) from jsonb_array_elements(value) with ordinality as routes(area,position))
    where key='cc6_area_routes';
    ${primarySettings({ autoBusy: false, manualBusy: false, maxActive: 99 })}
    update private.cc_branch_response_policy set enabled=false where singleton;

    create temp table already_accepted as select ${create()}->'order' as saved;
    select ${accept('already_accepted','Harithiya',1)};
    create temp table offline as select ${create()}->'order' as saved;
    do $expected$ begin
      perform public.cc_submit_order_change_v1(${id('offline')},'waiting',1,'waiting',
        (select saved || '{"branch":"Naseem"}' from offline),'{"kind":"automatic-reroute"}',
        ${lit(randomUUID())},'Synthetic',${lit(actor)},'Admin');
      raise exception 'Expected the cached browser to be blocked';
    exception when raise_exception then
      if sqlerrm <> 'Automatic reassignment for this order runs on the server' then raise; end if;
    end $expected$;
    ${heartbeat(10)}
    select private.cc_review_online_branch_assignments();
    create temp table grace as select ${projection('offline')} as saved;
    ${heartbeat(40)}
    update cc_live_state set value='{"Naseem":{"qa-cabbage":false}}' where key='cc6_modifier_avail';
    select private.cc_review_online_branch_assignments();
    create temp table offline_result as select ${projection('offline')} as saved;
    create temp table print_before as select count(*) as jobs from cc_print_jobs where order_id=${id('offline')};
    create temp table stale_accept as select ${accept('offline','Harithiya',1)} as result;
    do $expected$ begin
      update cc_orders set branch='Harithiya' where order_id=${id('offline')};
      raise exception 'Expected the unavailable branch to stay excluded';
    exception when raise_exception then
      if sqlerrm <> 'An online order cannot return to a branch that was unavailable for it' then raise; end if;
    end $expected$;
    select ${accept('offline','Jadriya Mall',2)};
    ${heartbeat(0)}
    update cc_live_state set value='{}' where key='cc6_modifier_avail';

    create temp table busy as select ${create()}->'order' as saved;
    ${primarySettings({ autoBusy: true, manualBusy: false, maxActive: 1 })}
    select private.cc_reassign_unavailable_online_orders();
    create temp table at_capacity as select ${projection('busy')} as saved;
    ${primarySettings({ manualBusy: true })}
    select private.cc_reassign_unavailable_online_orders();
    create temp table busy_result as select ${projection('busy')} as saved;
    select ${accept('busy','Naseem',2)};
    ${primarySettings({ autoBusy: false, manualBusy: false, maxActive: 99 })}

    create temp table closed as select ${create()}->'order' as saved;
    ${primaryHours(false)}
    select private.cc_reassign_unavailable_online_orders();
    create temp table closed_result as select ${projection('closed')} as saved;
    select ${accept('closed','Naseem',2)};
    ${primaryHours(true)}

    create temp table blocked as select ${create()}->'order' as saved;
    update cc_channel_menu_items set price_override=90000 where channel_code='customer_web' and sku=${lit(sku)};
    ${primarySettings({ areaOverrides: { ar_demo_mansour: { closed: true } } })}
    select private.cc_reassign_unavailable_online_orders();
    create temp table blocked_result as select entry as saved
      from jsonb_array_elements(public.cc_order_working_set_v1()#>'{row,value}') entry
      where entry->>'id'=${id('blocked')};
    select private.cc_reassign_unavailable_online_orders();
    ${primarySettings({ areaOverrides: {} })}
    select private.cc_reassign_unavailable_online_orders();

    select jsonb_build_object(
      'grace',(select saved->>'branch' from grace),
      'already_accepted',jsonb_build_array(${projection('already_accepted')}->>'status', ${projection('already_accepted')}->>'branch'),
      'offline',(select jsonb_build_array(offline_result.saved->>'branch', offline_result.saved#>>'{rerouteHistory,-1,reasonId}',
        (offline.saved->'orderNo',offline.saved->'items',offline.saved->'finalTotal',offline.saved->'deliveryFee')
        is not distinct from (offline_result.saved->'orderNo',offline_result.saved->'items',
          offline_result.saved->'finalTotal',offline_result.saved->'deliveryFee'))
        from offline,offline_result),
      'stale_accept',(select result->>'code' from stale_accept),
      'receipt',(select jsonb_build_array((select jobs from print_before),count(*),min(branch))
        from cc_print_jobs where order_id=${id('offline')}),
      'at_capacity',(select saved->>'branch' from at_capacity),
      'busy',(select jsonb_build_array(saved->>'branch',saved#>>'{rerouteHistory,-1,reasonId}') from busy_result),
      'closed',(select jsonb_build_array(saved->>'branch',saved#>>'{rerouteHistory,-1,reasonId}') from closed_result),
      'blocked',(select jsonb_build_array(saved->>'status',saved->>'branch',saved->>'branchUnavailabilityReason') from blocked_result),
      'blocked_events',(select count(*) from cc_order_events where event_type='branch_unavailability' and order_id=${id('blocked')}),
      'recovered',(select jsonb_build_array(latest->>'branch',latest ? 'branchUnavailabilityReason',
        (latest->>'deliveryEstimateStartedAt')::timestamptz > (saved->>'branchReceivedAt')::timestamptz,
        (latest->'createdAt',latest->'branchReceivedAt') is not distinct from (saved->'createdAt',saved->'branchReceivedAt'))
        from blocked cross join lateral (select public.cc_order_projection_one_v1(saved->>'id') latest) projection),
      'private',not has_function_privilege('service_role','private.cc_reassign_unavailable_online_orders()','execute'));
  `);
  assert.deepEqual(result, {
    grace: 'Harithiya', already_accepted: ['accepted','Harithiya'],
    offline: ['Jadriya Mall','offline',true], stale_accept: 'ORDER_BRANCH_MISMATCH',
    receipt: [0,1,'Jadriya Mall'], at_capacity: 'Harithiya',
    busy: ['Naseem','marked-busy'], closed: ['Naseem','closed'],
    blocked: ['waiting','Harithiya','area-closed'], blocked_events: 1,
    recovered: ['Harithiya',false,true,true], private: true,
  });
});

test('an agent can retry a flagged online order safely after a backup restocks', async () => {
  const auth = randomUUID(), customer = randomUUID(), address = randomUUID();
  const agent = randomUUID(), moveCommand = randomUUID();
  const admin = await q("select to_jsonb(id) from cc_users where username='audit-admin';");
  const create = () => `public.cc_create_customer_channel_order_v1(
    ${lit(auth)},'customer_web',${lit(randomUUID())},'delivery',${lit(address)},null,
    ${onlineItems([salad,salad,salad,hummus])})`;
  const id = table => `(select saved->>'id' from ${table})`;
  const branchSeen = (branch, age) => `update cc_branch_device_heartbeats set last_seen_at=clock_timestamp()-make_interval(secs=>${age})
    where branch=${lit(branch)};`;
  const retry = (table, options = {}) => `public.cc_execute_order_action_v1(
    ${lit(options.command ?? randomUUID())},${id(table)},'retry_backup','waiting',${options.version ?? 1},
    'Synthetic routing agent',${lit(options.actor ?? agent)},${lit(options.role ?? 'Call Center Agent')},${lit(options.branch ?? null)})`;
  const accept = (table, name, version) => `public.cc_execute_order_action_v1(${lit(randomUUID())},${id(table)},
    'accept','waiting',${version},'Synthetic',${lit(admin)},'Branch Manager',${lit(name)})`;
  const result = await withModifiers(`
    insert into cc_users(id,username,full_name,role,active,salt_b64,hash_b64,iterations)
      values(${lit(agent)},${lit('qa-staff-'+agent)},'Synthetic routing agent','Call Center Agent',true,'synthetic','synthetic',210000);
    insert into auth.users(id) values(${lit(auth)});
    insert into cc_customers_core(id,auth_user_id,phone,normalized_phone,first_name,last_name)
      values(${lit(customer)},${lit(auth)},'07000000000',${lit('qa-'+customer)},'Synthetic','Retry backup');
    insert into cc_customer_addresses_core(id,customer_id,area,street)
      values(${lit(address)},${lit(customer)},'Mansour','Synthetic street');
    update cc_live_state set updated_at=clock_timestamp(),
      value=(select jsonb_agg(case when area->>'id'='ar_demo_mansour' then
        area || '{"backupMode":"manual","eta":40,"backups":[{"branch":"Naseem","rank":1}]}'::jsonb
        else area end order by position) from jsonb_array_elements(value) with ordinality as routes(area,position))
    where key='cc6_area_routes';
    update cc_channel_branches c set extra_delay_minutes=12 from cc_branches_core b
      where c.branch_id=b.id and c.channel_code='customer_web' and b.legacy_name='Naseem';

    create temp table recovery as select ${create()}->'order' as saved;
    create temp table accepted_race as select ${create()}->'order' as saved;
    create temp table unflagged as select ${retry('recovery')} as reply;
    ${branchSeen('Harithiya',40)}
    ${branchSeen('Naseem',40)}
    select private.cc_reassign_unavailable_online_orders();
    create temp table denied as select ${retry('recovery',{role:'Branch Manager',branch:'Harithiya'})} as reply;
    create temp table offline as select ${retry('recovery')} as reply;

    ${branchSeen('Naseem',0)}
    update cc_live_state set value='{"Naseem":{"qa-cabbage":false}}' where key='cc6_modifier_avail';
    create temp table no_stock as select ${retry('recovery')} as reply;
    update cc_live_state set value='{}' where key='cc6_modifier_avail';
    update cc_channel_menu_items set price_override=90000 where channel_code='customer_web' and sku=${lit(sku)};
    create temp table different_price as select ${retry('recovery')} as reply;
    update cc_channel_menu_items set price_override=null where channel_code='customer_web' and sku=${lit(sku)};
    update cc_sales_channels set default_min_order=90000 where code='customer_web';
    create temp table higher_minimum as select ${retry('recovery')} as reply;
    update cc_sales_channels set default_min_order=0 where code='customer_web';

    select ${accept('accepted_race','Harithiya',1)};
    create temp table accepted_first as select ${retry('accepted_race',{role:'Admin',actor:admin})} as reply;
    create temp table redirected as select ${retry('recovery',{command:moveCommand})} as reply;
    create temp table repeated_request as select ${retry('recovery',{command:moveCommand})} as reply;
    create temp table second_press as select ${retry('recovery')} as reply;
    create temp table actor_record as select updated_by_role from cc_orders where order_id=${id('recovery')};
    create temp table prints_before as select count(*) as jobs from cc_print_jobs where order_id=${id('recovery')};
    create temp table old_branch as select ${accept('recovery','Harithiya',1)} as reply;
    select ${accept('recovery','Naseem',2)};
    create temp table replay_after_accept as select ${retry('recovery',{command:moveCommand})} as reply;
    select jsonb_build_object(
      'unflagged',(select reply->>'code' from unflagged),
      'denied',(select jsonb_build_array(reply->>'code',reply ? 'order') from denied),
      'offline',(select jsonb_build_array(reply->'ok',reply->>'code',reply#>>'{order,status}',reply#>>'{order,branch}') from offline),
      'stock',(select reply->>'code' from no_stock),
      'price',(select reply->>'code' from different_price),
      'minimum',(select reply->>'code' from higher_minimum),
      'accepted_first',(select jsonb_build_array(reply->>'code',reply#>>'{order,status}',reply#>>'{order,branch}') from accepted_first),
      'moved',(select jsonb_build_array(reply->>'code',reply#>>'{order,branch}',reply#>'{order,eta}',
        reply#>>'{order,rerouteHistory,-1,kind}',reply->'order' ? 'branchUnavailabilityReason') from redirected),
      'same_checkout',(select (saved->'orderNo',saved->'items',saved->'finalTotal',saved->'discount')
        is not distinct from (reply#>'{order,orderNo}',reply#>'{order,items}',reply#>'{order,finalTotal}',reply#>'{order,discount}')
        from recovery,redirected),
      'role',(select updated_by_role from actor_record),
      'same_command',(select reply->'replayed' from repeated_request),
      'second_press',(select reply->>'code' from second_press),
      'old_branch',(select reply->>'code' from old_branch),
      'after_accept',(select jsonb_build_array(reply->'replayed',reply#>>'{order,status}') from replay_after_accept),
      'events',(select count(*) from cc_order_events where event_key=${lit('order-action:'+moveCommand)}),
      'receipt',(select jsonb_build_array((select jobs from prints_before),count(*),min(branch))
        from cc_print_jobs where order_id=${id('recovery')}));
  `);
  assert.deepEqual(result, {
    unflagged: 'BACKUP_REVIEW_CLEARED', denied: ['ACTION_FORBIDDEN',false],
    offline: [true,'NO_ELIGIBLE_BACKUP','waiting','Harithiya'],
    stock: 'BACKUP_CART_UNAVAILABLE', price: 'BACKUP_PRICE_CHANGED', minimum: 'BACKUP_MINIMUM_CHANGED',
    accepted_first: ['ACTION_NOT_ALLOWED','accepted','Harithiya'],
    moved: ['ORDER_REROUTED','Naseem',52,'staff-backup-retry',false],
    same_checkout: true, role: 'Call Center Agent', same_command: true, second_press: 'ORDER_CONTENT_CHANGED',
    old_branch: 'ORDER_BRANCH_MISMATCH', after_accept: [true,'accepted'], events: 1, receipt: [0,1,'Naseem'],
  });
});

test('the internal modifier projections are only accessible by the service role', async () => {
  const result = await withModifiers(`
    set local role service_role;
    select jsonb_build_object('groups',(select count(*) from cc_effective_channel_modifier_groups where id=${lit(groupAlias)}),
      'options',(select count(*) from cc_effective_channel_modifier_options where group_id=${lit(groupAlias)}),
      'anon',has_table_privilege('anon','cc_effective_channel_modifier_options','select'),
      'customer',has_table_privilege('authenticated','cc_effective_channel_modifier_groups','select'));
  `);
  assert.deepEqual(result, { groups: 1, options: 3, anon: false, customer: false });
});
