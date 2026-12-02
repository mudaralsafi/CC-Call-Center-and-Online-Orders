begin;

create function private.cc_customer_website_design(p_channel text)
returns jsonb
language sql
stable
set search_path = ''
as $function$
  select coalesce(
    (select published_config -> 'quickDesign'
     from public.cc_customer_web_theme where channel_code = p_channel and p_channel = 'customer_web'),
    '{}'::jsonb
  );
$function$;

create function public.cc_customer_website_is_open_v1(p_now timestamptz default now())
returns boolean
language plpgsql
stable
set search_path = ''
as $function$
declare
  hours jsonb := private.cc_customer_website_design('customer_web') -> 'hours';
  baghdad timestamp := p_now at time zone 'Asia/Baghdad';
  opens time;
  closes time;
  applies_on date := baghdad::date;
begin
  if not exists (select 1 from public.cc_sales_channels where code = 'customer_web' and active)
     or coalesce((hours ->> 'closedNow')::boolean, false) then
    return false;
  end if;
  if not coalesce((hours ->> 'auto')::boolean, false) then return true; end if;
  opens := (hours ->> 'open')::time;
  closes := (hours ->> 'close')::time;
  if opens is null or closes is null then return false; end if;
  if opens < closes and (baghdad::time < opens or baghdad::time >= closes) then return false; end if;
  if opens > closes then
    if baghdad::time < closes then applies_on := applies_on - 1;
    elsif baghdad::time < opens then return false;
    end if;
  end if;
  return not coalesce(hours -> 'off', '[]'::jsonb) @> jsonb_build_array(extract(dow from applies_on)::int);
end;
$function$;

create function private.cc_apply_customer_website_quote_settings(p_channel text, p_quote jsonb, p_now timestamptz)
returns jsonb
language plpgsql
stable
set search_path = ''
as $function$
declare
  cart jsonb := private.cc_customer_website_design(p_channel) -> 'cart';
  subtotal numeric := (p_quote ->> 'subtotal')::numeric;
  min_order numeric := coalesce((cart ->> 'minOrder')::numeric, 0);
  free_after numeric := coalesce((cart ->> 'freeDeliveryOver')::numeric, 0);
begin
  if p_channel <> 'customer_web' then return p_quote; end if;
  if not public.cc_customer_website_is_open_v1(p_now) then raise exception 'customer channel is disabled'; end if;
  if subtotal < min_order then raise exception 'minimum order is % IQD', min_order; end if;
  if free_after > 0 and subtotal >= free_after then
    return p_quote || jsonb_build_object('deliveryFee', 0, 'rawTotal', subtotal, 'finalTotal', round(subtotal / 250) * 250);
  end if;
  return p_quote;
end;
$function$;

-- Quote and order creation use these same functions, preserving existing replay behavior.
do $migration$
declare
  quote_fn regprocedure;
  definition text;
  start_anchor constant text := '  return jsonb_build_object(';
  end_anchor constant text := E'\n  );\nend';
  position_start integer;
  position_end integer;
begin
  foreach quote_fn in array array[
    'public.cc_quote_customer_channel_order_secure(text,uuid,uuid,jsonb,text,timestamp with time zone,timestamp with time zone)'::regprocedure,
    'public.cc_quote_customer_channel_pickup_order_secure(text,uuid,uuid,jsonb,timestamp with time zone)'::regprocedure
  ] loop
    definition := pg_get_functiondef(quote_fn);
    position_start := strpos(definition, start_anchor);
    position_end := position_start - 1 + strpos(substr(definition, position_start), end_anchor);
    if position_start <= 0 or position_end <= position_start
       or strpos(substr(definition, position_start + length(start_anchor)), start_anchor) > 0 then
      raise exception 'Unexpected customer quote definition for %', quote_fn;
    end if;
    definition := substr(definition, 1, position_start - 1)
      || '  return private.cc_apply_customer_website_quote_settings(p_channel_code, jsonb_build_object('
      || substr(definition, position_start + length(start_anchor), position_end - position_start - length(start_anchor))
      || E'\n  ), p_now);\nend'
      || substr(definition, position_end + length(end_anchor));
    execute definition;
  end loop;
end;
$migration$;

alter table public.cc_customer_promotions
  add column website_design_managed boolean not null default false;

alter table public.cc_customers_core
  add column website_birth_date date,
  add column website_gender text check (website_gender in ('male', 'female'));

alter table public.cc_customer_complaints
  add column category_label text;

create function private.cc_sync_customer_website_promotions()
returns trigger
language plpgsql
set search_path = ''
as $function$
declare
  design jsonb := new.published_config -> 'quickDesign';
  primary_coupon jsonb := design -> 'coupon';
  codes jsonb := coalesce(design #> '{promo,codes}', '[]'::jsonb);
  entry jsonb;
  seen text[] := '{}';
  available text[] := '{}';
  code_value text;
  percent_value numeric;
  minimum_value numeric;
begin
  if new.channel_code <> 'customer_web' then return new; end if;
  if coalesce(primary_coupon ->> 'code', '') <> '' and coalesce((primary_coupon ->> 'percent')::numeric, 0) > 0 then
    codes := jsonb_build_array(jsonb_build_object(
      'code', primary_coupon ->> 'code', 'percent', primary_coupon -> 'percent',
      'min', primary_coupon -> 'minOrder', 'on', true,
      'title', primary_coupon ->> 'title', 'details', primary_coupon ->> 'details'
    )) || codes;
  end if;
  for entry in select value from jsonb_array_elements(codes) loop
    code_value := upper(btrim(coalesce(entry ->> 'code', '')));
    if code_value = '' and not coalesce((entry ->> 'on')::boolean, false) then continue; end if;
    percent_value := (entry ->> 'percent')::numeric;
    minimum_value := (entry ->> 'min')::numeric;
    if code_value !~ '^[A-Z0-9_-]{1,40}$' or code_value = any(seen)
       or percent_value is null or percent_value not between 0 and 100
       or minimum_value is null or minimum_value < 0 then
      raise exception 'Invalid or duplicate website promo code';
    end if;
    seen := array_append(seen, code_value);
    if not coalesce((entry ->> 'on')::boolean, false) then continue; end if;
    if exists (select 1 from public.cc_customer_promotions
               where upper(code) = code_value and not website_design_managed) then
      raise exception 'Promo code is already managed by the main system';
    end if;
    available := array_append(available, code_value);
    insert into public.cc_customer_promotions (
      code, title_en, title_ar, description_ar, discount_type, discount_value, min_order, website_design_managed
    ) values (
      code_value, code_value, nullif(entry ->> 'title', ''), entry ->> 'details',
      'percent', percent_value, minimum_value, true
    )
    on conflict (code) do update set
      title_ar = excluded.title_ar, description_ar = excluded.description_ar,
      discount_value = excluded.discount_value, min_order = excluded.min_order,
      active = true, updated_at = now()
    where cc_customer_promotions.website_design_managed;
    if not found then raise exception 'Promo code is already managed by the main system'; end if;
  end loop;
  update public.cc_customer_promotions set active = false, updated_at = now()
  where website_design_managed and active and not (code = any(available));
  return new;
end;
$function$;

create trigger cc_sync_customer_website_promotions
after insert or update of published_config on public.cc_customer_web_theme
for each row execute function private.cc_sync_customer_website_promotions();

revoke all on function private.cc_customer_website_design(text),
  private.cc_apply_customer_website_quote_settings(text,jsonb,timestamptz),
  private.cc_sync_customer_website_promotions(),
  public.cc_customer_website_is_open_v1(timestamptz) from public, anon, authenticated;
grant execute on function private.cc_customer_website_design(text),
  private.cc_apply_customer_website_quote_settings(text,jsonb,timestamptz),
  public.cc_customer_website_is_open_v1(timestamptz) to service_role;

commit;
