-- A linked online item inherits the shared catalog price unless it has an explicit override.
-- Retain the existing amount for online-only items and as a fallback if a source is removed.
set local lock_timeout = '8s';

alter table public.cc_channel_menu_items add column price_override numeric;
alter table public.cc_channel_menu_items
  add constraint cc_channel_menu_items_valid_price_override
    check (price_override is null or (price_override >= 0 and price_override < 'Infinity'::numeric));

-- Preserve existing intentional or historical differences at cutover.
update public.cc_channel_menu_items online
set price_override = online.price
from public.cc_menu_items_core shared
where shared.id = online.source_item_id
  and online.price is distinct from shared.price;

create view public.cc_effective_channel_menu_items
with (security_invoker = true)
as
select
  online.channel_code,
  online.id,
  online.source_item_id,
  online.sku,
  online.category_id,
  online.name_en,
  online.name_ar,
  online.description_en,
  online.description_ar,
  coalesce(online.price_override, shared.price, online.price) as price,
  online.image_url,
  online.allow_item_notes,
  online.sort_order,
  online.is_active,
  online.created_at,
  online.updated_at,
  case when shared.legacy_present then shared.sku end as base_sku,
  case when shared.legacy_present then shared.price end as base_price,
  online.price_override
from public.cc_channel_menu_items online
left join public.cc_menu_items_core shared on shared.id = online.source_item_id;

revoke all on public.cc_effective_channel_menu_items from public, anon, authenticated, service_role;
grant select on public.cc_effective_channel_menu_items to service_role;

-- Both paths use the same read projection. Keep the existing order, routing and modifier
-- behavior in the installed functions, and fail if their expected source has changed.
do $migration$
declare
  definition text;
  old_source constant text := 'from public.cc_channel_menu_items';
  new_source constant text := 'from public.cc_effective_channel_menu_items';
begin
  definition := pg_get_functiondef('private.cc_quote_customer_channel_items(text,uuid,jsonb)'::regprocedure);
  if strpos(definition, old_source || ' item') = 0 then
    raise exception 'Unexpected online quote function source';
  end if;
  execute replace(definition, old_source || ' item', new_source || ' item');

  definition := pg_get_functiondef('public.cc_customer_public_bootstrap_v2(text)'::regprocedure);
  if strpos(definition, old_source || chr(10)) = 0 then
    raise exception 'Unexpected online catalog function source';
  end if;
  execute replace(definition, old_source || chr(10), new_source || chr(10));
end
$migration$;

-- Compare the amount reviewed by the customer inside the same transaction as creation.
-- Raising on a mismatch rolls back the new order and any associated writes. A replay of
-- an already-committed order still returns the original order and its stored price.
create function public.cc_create_customer_channel_order_with_quote_v1(
  p_auth_user_id uuid,
  p_channel_code text,
  p_client_request_id text,
  p_service_type text,
  p_address_id uuid,
  p_branch_id uuid,
  p_items jsonb,
  p_promo_code text,
  p_delivery_when text,
  p_scheduled_at timestamptz,
  p_general_notes text,
  p_payment text,
  p_expected_subtotal numeric,
  p_expected_total numeric
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  result jsonb;
begin
  result := public.cc_create_customer_channel_order_v1(
    p_auth_user_id, p_channel_code, p_client_request_id, p_service_type, p_address_id,
    p_branch_id, p_items, p_promo_code, p_delivery_when, p_scheduled_at, p_general_notes, p_payment
  );
  if (result->>'changed')::boolean and (
    (result#>>'{order,subtotal}')::numeric is distinct from p_expected_subtotal or
    (result#>>'{order,finalTotal}')::numeric is distinct from p_expected_total
  ) then
    raise exception 'Checkout total changed. Review the new total before sending.';
  end if;
  return result;
end
$function$;

revoke all on function public.cc_create_customer_channel_order_with_quote_v1(
  uuid,text,text,text,uuid,uuid,jsonb,text,text,timestamptz,text,text,numeric,numeric
) from public, anon, authenticated, service_role;
grant execute on function public.cc_create_customer_channel_order_with_quote_v1(
  uuid,text,text,text,uuid,uuid,jsonb,text,text,timestamptz,text,text,numeric,numeric
) to service_role;
