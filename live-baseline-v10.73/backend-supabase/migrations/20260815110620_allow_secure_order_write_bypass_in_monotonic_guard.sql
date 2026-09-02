-- Exported from the LIVE Supabase migration history.
-- Version: 20260815110620
-- Name: allow_secure_order_write_bypass_in_monotonic_guard

create or replace function public.cc_guard_orders_monotonic()
returns trigger
language plpgsql
set search_path to 'public','pg_catalog'
as $function$
declare
  v_result jsonb;
  v_old_order jsonb;
  v_new_order jsonb;
  v_id text;
  v_old_status text;
  v_new_status text;
  v_idx integer;
  v_valid boolean;
begin
  if old.key <> 'cc6_orders' or new.key <> 'cc6_orders' then
    return new;
  end if;

  if current_setting('city_center.secure_order_write', true) = '1' then
    return new;
  end if;

  if jsonb_typeof(old.value) <> 'array' or jsonb_typeof(new.value) <> 'array' then
    return new;
  end if;

  v_result := new.value;

  for v_old_order in select elem from jsonb_array_elements(old.value) as t(elem)
  loop
    v_id := v_old_order->>'id';
    if coalesce(v_id,'') = '' then continue; end if;

    v_new_order := null;
    v_idx := null;
    select (ord - 1)::integer, elem
      into v_idx, v_new_order
      from jsonb_array_elements(v_result) with ordinality as t(elem, ord)
     where elem->>'id' = v_id
     limit 1;

    if v_new_order is null then
      v_result := v_result || jsonb_build_array(v_old_order);
      continue;
    end if;

    v_old_status := coalesce(v_old_order->>'status','waiting');
    v_new_status := coalesce(v_new_order->>'status','waiting');

    v_valid :=
      v_old_status = v_new_status
      or (v_old_status = 'waiting' and v_new_status in ('accepted','cancelled'))
      or (v_old_status = 'accepted' and v_new_status in ('dispatched','cancelled'))
      or (v_old_status = 'dispatched' and v_new_status in ('delivered','cancelled'));

    if not v_valid then
      v_result := jsonb_set(v_result, array[v_idx::text], v_old_order, false);
    end if;
  end loop;

  new.value := v_result;
  return new;
end;
$function$;

