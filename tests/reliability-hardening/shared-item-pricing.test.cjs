const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { q, lit } = require('./postgres.cjs');

const sku = 'CC-1001';
const orderItems = [{ sku, qty: 1, optionIds: [] }];
const item = `channel_code='customer_web' and sku=${lit(sku)}`;
const publicPrice = `(
  select (entry->>'price')::numeric
  from jsonb_array_elements(public.cc_customer_public_bootstrap_v2('customer_web')->'items') entry
  where entry->>'sku'=${lit(sku)}
)`;
const quotedPrice = `(
  private.cc_quote_customer_channel_items('customer_web',null,${lit(orderItems)})#>>'{items,0,basePrice}'
)::numeric`;

function insideTransaction(sql) {
  return q('begin;\n' + sql + '\nrollback;');
}

test('sharing a price through the existing Call Center save updates online display and quote without rewriting online content', async () => {
  const result = await insideTransaction(`
    create temp table listing_before as
      select name_ar,image_url from cc_effective_channel_menu_items where ${item};
    update cc_channel_menu_items set price_override=null where ${item};
    update cc_live_state
    set value=(select jsonb_agg(
        case when x->>'sku'=${lit(sku)} then jsonb_set(x,'{price}','6250'::jsonb) else x end order by ord)
      from jsonb_array_elements(value) with ordinality line(x,ord)), updated_at=now()
    where key='cc74_menu';
    select jsonb_build_object(
      'base', (select price from cc_menu_items_core where sku=${lit(sku)}),
      'display', ${publicPrice}, 'quote', ${quotedPrice},
      'content_preserved', exists(select 1 from cc_effective_channel_menu_items, listing_before
        where ${item} and (cc_effective_channel_menu_items.name_ar,cc_effective_channel_menu_items.image_url)
          is not distinct from (listing_before.name_ar,listing_before.image_url)));
  `);
  assert.deepEqual(result, { base: 6250, display: 6250, quote: 6250, content_preserved: true });
});

test('explicit and zero-price online overrides are isolated and clearing the override restores inheritance', async () => {
  const result = await insideTransaction(`
    update cc_menu_items_core set price=5500 where sku=${lit(sku)};
    update cc_channel_menu_items set price_override=6750 where ${item};
    create temp table online_changed as select ${publicPrice} as display,${quotedPrice} as quote;
    update cc_channel_menu_items set price_override=0 where ${item};
    create temp table online_zero as select ${publicPrice} as display,${quotedPrice} as quote;
    update cc_channel_menu_items set price_override=null where ${item};
    select jsonb_build_object(
      'base', (select price from cc_menu_items_core where sku=${lit(sku)}),
      'changed', (select to_jsonb(online_changed) from online_changed),
      'zero', (select to_jsonb(online_zero) from online_zero),
      'cleared', jsonb_build_object('display', ${publicPrice}, 'quote', ${quotedPrice}));
  `);
  assert.deepEqual(result, { base: 5500, changed: { display: 6750, quote: 6750 },
    zero: { display: 0, quote: 0 }, cleared: { display: 5500, quote: 5500 } });
});

test('placed online orders keep their stored receipt price when catalog prices change', async () => {
  const auth = randomUUID(), customer = randomUUID(), address = randomUUID(), key = randomUUID();
  const place = (subtotal, total) => `public.cc_create_customer_channel_order_with_quote_v1(
    ${lit(auth)},'customer_web',${lit(key)},'delivery',${lit(address)},null,
    ${lit(orderItems)},'','now',null,'Synthetic pricing','Cash',${subtotal},${total}
  )`;
  const result = await insideTransaction(`
    insert into auth.users(id) values(${lit(auth)});
    insert into cc_customers_core(id,auth_user_id,phone,normalized_phone,first_name,last_name)
      values(${lit(customer)},${lit(auth)},'07000000000',${lit('qa-'+customer)},'Synthetic','Pricing');
    insert into cc_customer_addresses_core(id,customer_id,area,street)
      values(${lit(address)},${lit(customer)},'Mansour','Synthetic street');
    update cc_channel_menu_items set price_override=7000 where ${item};
    do $case$
    begin
      perform ${place(1, 1)};
      raise exception 'A stale price should have been rejected';
    exception when raise_exception then
      if sqlerrm <> 'Checkout total changed. Review the new total before sending.' then raise; end if;
    end
    $case$;
    create temp table after_stale as
      select count(*) as orders from cc_orders where create_idempotency_key=${lit(key)};
    create temp table placed as
      select ${place(7000, `round((7000 + (
        select delivery_fee from cc_channel_delivery_areas
        where channel_code='customer_web' and area='Mansour'
      )) / 250) * 250`)}->'order' as saved;
    update cc_channel_menu_items set price_override=8500 where ${item};
    create temp table replay as select ${place(7000, 1)} as result;
    select jsonb_build_object(
      'orders_after_stale', (select orders from after_stale),
      'shown_at_creation', (select (saved#>>'{items,0,basePrice}')::numeric from placed),
      'stored', (select (snapshot#>>'{items,0,basePrice}')::numeric from cc_orders
        join placed on order_id=placed.saved->>'id'),
      'replayed_same_order', (select not (result->>'changed')::boolean and
        result#>>'{order,id}'=(select saved->>'id' from placed) from replay),
      'new_quote', ${quotedPrice});
  `);
  assert.deepEqual(result, { orders_after_stale: 0, shown_at_creation: 7000, stored: 7000,
    replayed_same_order: true, new_quote: 8500 });
});

test('online-only prices stay usable and the pricing projection is private', async () => {
  const standalone = randomUUID();
  const result = await insideTransaction(`
    insert into cc_channel_menu_items(channel_code,id,sku,name_en,name_ar,price)
      values ('customer_web',${lit(standalone)},'CC-QA-ONLINE','Synthetic','صنف تجريبي',4500);
    update cc_menu_items_core set price=5250, legacy_present=false where sku=${lit(sku)};
    update cc_channel_menu_items set price_override=null where ${item};
    set local role service_role;
    select jsonb_build_object(
      'online_only', (select price from cc_effective_channel_menu_items where id=${lit(standalone)}),
      'retired_base', (select jsonb_build_object('price',price,'base_sku',base_sku)
        from cc_effective_channel_menu_items where ${item}),
      'anonymous', has_table_privilege('anon','public.cc_effective_channel_menu_items','select'),
      'customer', has_table_privilege('authenticated','public.cc_effective_channel_menu_items','select'));
  `);
  assert.deepEqual(result, { online_only: 4500, retired_base: { price: 5250, base_sku: null }, anonymous: false, customer: false });
});
