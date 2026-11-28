begin;

do $migration$
declare
  definition text := pg_catalog.pg_get_functiondef(
    'public.cc_create_customer_channel_order_v1(uuid,text,text,text,uuid,uuid,jsonb,text,text,timestamptz,text,text)'::regprocedure
  );
  anchor constant text := '  if v_promo_code <> '''' then';
begin
  if char_length(definition) - char_length(pg_catalog.replace(definition, anchor, '')) <> char_length(anchor) then
    raise exception 'Expected exactly one customer promotion validation block';
  end if;

  definition := pg_catalog.replace(definition, anchor, $replacement$  -- Serialize order creation per customer before checking first-order eligibility.
  -- Include orders without a promo so they count if they commit first. Existing
  -- idempotent replays return above this lock.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('customer-order:' || v_customer.id::text, 0)
  );

  if v_promo_code <> '' then$replacement$);
  execute definition;
end
$migration$;

commit;
