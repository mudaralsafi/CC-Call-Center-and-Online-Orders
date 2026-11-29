const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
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

test('Call Center and Online Ordering both persist two portions of a repeated choice on branch receipt jobs', async () => {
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
    delete from cc_modifier_options_shared where id=${lit(salad)};
    ${expectRejection(`private.cc_quote_customer_channel_items('customer_web',${branch},
      ${lit([{ sku, qty: 1, optionIds: [saladAlias] }])})`, 'no longer available for this item')}
    delete from cc_modifier_groups_shared where id=${lit(group)};
    select jsonb_build_object(
      'deleted_group_visible',exists(select 1 from cc_effective_channel_modifier_groups where id=${lit(groupAlias)}),
      'phone',(select receipt_snapshot#>'{items,0,modifiers}' from cc_print_jobs,phone_order where order_id=saved->>'id'),
      'online',(select receipt_snapshot#>'{items,0,modifiers}' from cc_print_jobs,online_order where order_id=saved->>'id'));
  `);
  const portions = modifiers => modifiers.map(({ optionId, ...modifier }) => modifier);
  assert.equal(result.deleted_group_visible, false);
  const expected = repeated.map(modifier => ({ ...modifier, quantity: 2 }));
  assert.deepEqual(portions(result.phone), expected);
  assert.deepEqual(portions(result.online), expected);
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
