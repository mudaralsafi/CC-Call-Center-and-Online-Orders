-- Preserve published boundary validation in the cart-aware delivery quote and checkout.
do $migration$
declare
  definition text;
  address_marker constant text := 'address_row record;';
  route_marker constant text := 'p_channel_code, address_row.area, p_delivery_when, p_scheduled_at, p_now, coalesce(p_items,';
  guarded_area constant text := 'private.cc_delivery_area_for_address(p_channel_code,address_row)';
begin
  definition := pg_catalog.pg_get_functiondef(
    'public.cc_quote_customer_channel_order_secure(text,uuid,uuid,jsonb,text,timestamptz,timestamptz)'::regprocedure
  );
  if pg_catalog.strpos(definition, guarded_area) > 0 then return; end if;
  if pg_catalog.strpos(definition, address_marker) = 0 or pg_catalog.strpos(definition, route_marker) = 0 then
    raise exception 'Expected cart-aware customer delivery quote was not found';
  end if;
  definition := pg_catalog.replace(definition, address_marker, 'address_row public.cc_customer_addresses_core%rowtype;');
  execute pg_catalog.replace(definition, route_marker,
    'p_channel_code, ' || guarded_area || ', p_delivery_when, p_scheduled_at, p_now, coalesce(p_items,');
end
$migration$;
