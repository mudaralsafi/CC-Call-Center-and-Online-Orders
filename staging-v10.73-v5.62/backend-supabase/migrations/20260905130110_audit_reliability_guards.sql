begin;
-- Audit remediation: preserve every historical migration; amend functions forward only.
-- Read RPCs are internal service-role endpoints, never callable by public clients.
create or replace function public.cc_order_sync_checkpoint_v1(p_branch text default '')
returns text language sql stable security definer set search_path = ''
as $$
 select pg_catalog.md5(coalesce(pg_catalog.string_agg(
   o.order_id || ':' || o.updated_at::text || ':' || coalesce(c.change_id,'') || ':' || coalesce(c.updated_at::text,''),
   ',' order by o.order_id), ''))
 from public.cc_orders o left join public.cc_order_changes c on c.order_id=o.order_id and c.status='pending'
 where coalesce(p_branch,'')='' or o.branch=pg_catalog.btrim(p_branch)
$$;
revoke all on function public.cc_order_sync_checkpoint_v1(text) from public,anon,authenticated;
grant execute on function public.cc_order_sync_checkpoint_v1(text) to service_role;
comment on function public.cc_order_sync_checkpoint_v1(text) is
 'Visibility fingerprint, not a time cursor: a late COMMIT changes it even when updated_at predates the last poll.';

create or replace function public.cc_staff_write_lock_v1()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(7184930221::bigint);
 return null;
end $$;
create or replace function public.cc_staff_account_guard_v1()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
 if old.active and old.role='Admin' and
    (tg_op='DELETE' or not new.active or new.role <> 'Admin') then
   if not exists(select 1 from public.cc_users where active and role='Admin' and id<>old.id) then
     raise exception 'At least one active administrator is required';
   end if;
 end if;
 if tg_op='DELETE' or new.hash_b64 is distinct from old.hash_b64
    or new.salt_b64 is distinct from old.salt_b64 or new.iterations is distinct from old.iterations
    or new.role is distinct from old.role or new.branch is distinct from old.branch
    or new.active is distinct from old.active then
   delete from public.cc_sessions where user_id=old.id;
 end if;
 if tg_op='DELETE' then return old; end if;
 return new;
end $$;
create trigger cc_staff_serialized_writes before update or delete on public.cc_users
 for each statement execute function public.cc_staff_write_lock_v1();
create trigger cc_staff_guard before update or delete on public.cc_users
 for each row execute function public.cc_staff_account_guard_v1();
revoke all on function public.cc_staff_write_lock_v1() from public,anon,authenticated;
revoke all on function public.cc_staff_account_guard_v1() from public,anon,authenticated;

create or replace function public.cc_create_customer_channel_order_v1(
  p_auth_user_id uuid,
  p_channel_code text,
  p_client_request_id text,
  p_service_type text,
  p_address_id uuid,
  p_branch_id uuid,
  p_items jsonb,
  p_promo_code text default '',
  p_delivery_when text default 'now',
  p_scheduled_at timestamptz default null,
  p_general_notes text default '',
  p_payment text default 'Cash'
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_customer public.cc_customers_core%rowtype;
  v_existing public.cc_orders%rowtype;
  v_promo public.cc_customer_promotions%rowtype;
  v_service_type text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_service_type, 'delivery')));
  v_client_request_id text := pg_catalog.btrim(coalesce(p_client_request_id, ''));
  v_channel_code text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_channel_code, '')));
  v_promo_code text := pg_catalog.upper(pg_catalog.btrim(coalesce(p_promo_code, '')));
  v_quote jsonb;
  v_route jsonb := '{}'::jsonb;
  v_address jsonb := '{}'::jsonb;
  v_items jsonb := '[]'::jsonb;
  v_snapshot jsonb;
  v_fingerprint text;
  v_order_id text;
  v_branch text;
  v_primary_branch text;
  v_provider_id text;
  v_provider_code text;
  v_provider text;
  v_zone_id text;
  v_rerouted boolean := false;
  v_reroute_reason text := '';
  v_subtotal numeric := 0;
  v_delivery_fee numeric := 0;
  v_discount numeric := 0;
  v_final_total numeric := 0;
  v_eta_base integer := 30;
  v_delay_minutes integer := 0;
  v_eta integer := 30;
  v_now timestamptz := pg_catalog.clock_timestamp();
begin
  perform pg_catalog.set_config('statement_timeout', '8s', true);

  if p_auth_user_id is null then raise exception 'authenticated customer is required'; end if;
  if v_channel_code <> 'customer_web' then raise exception 'invalid customer channel'; end if;
  if v_client_request_id = '' or pg_catalog.length(v_client_request_id) > 120 then
    raise exception 'client request id is required';
  end if;
  if v_service_type not in ('delivery', 'pickup') then raise exception 'invalid service type'; end if;
  if pg_catalog.lower(coalesce(p_delivery_when, 'now')) <> 'now' or p_scheduled_at is not null then
    raise exception 'scheduled orders are temporarily disabled';
  end if;
  if p_payment <> 'Cash' then raise exception 'only cash payment is currently available'; end if;
  if pg_catalog.jsonb_typeof(p_items) <> 'array'
     or pg_catalog.jsonb_array_length(p_items) < 1 then
    raise exception 'order items are required';
  end if;

  select * into v_customer
  from public.cc_customers_core
  where auth_user_id = p_auth_user_id;
  if not found then raise exception 'customer profile not found'; end if;
  -- Serialize retries before mutable catalog, routing and promotion checks.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('customer-create:' || v_client_request_id, 0));
  v_fingerprint := pg_catalog.md5(pg_catalog.jsonb_build_object(
    'authUserId', p_auth_user_id,
    'channel', v_channel_code,
    'serviceType', v_service_type,
    'addressId', p_address_id,
    'branchId', p_branch_id,
    'items', p_items,
    'promoCode', v_promo_code,
    'generalNotes', pg_catalog.left(coalesce(p_general_notes, ''), 1000),
    'payment', p_payment
  )::text);

  select * into v_existing
  from public.cc_orders
  where create_idempotency_key = v_client_request_id;
  if found then
    if v_existing.customer_id is distinct from v_customer.id
       or v_existing.source_code <> v_channel_code
       or v_existing.create_request_fingerprint is distinct from v_fingerprint then
      raise exception 'client request id was already used for a different order';
    end if;
    return pg_catalog.jsonb_build_object(
      'changed', false,
      'order', public.cc_order_projection_one_v1(v_existing.order_id),
      'updatedAt', v_existing.updated_at
    );
  end if;

  if v_customer.blacklist then raise exception 'customer account is blocked'; end if;
  if pg_catalog.btrim(coalesce(v_customer.first_name, '')) = ''
     or pg_catalog.btrim(coalesce(v_customer.last_name, '')) = '' then
    raise exception 'complete the customer profile before ordering';
  end if;

  if v_service_type = 'delivery' then
    if p_address_id is null then raise exception 'delivery address is required'; end if;
    v_quote := public.cc_quote_customer_channel_order_secure(
      v_channel_code, v_customer.id, p_address_id, p_items, 'now', null, v_now
    );
    v_route := coalesce(v_quote -> 'route', '{}'::jsonb);
    v_address := coalesce(v_quote -> 'address', '{}'::jsonb);
    v_branch := pg_catalog.btrim(coalesce(v_route ->> 'branch', ''));
    v_primary_branch := pg_catalog.btrim(coalesce(v_route ->> 'primaryBranch', v_branch));
    v_provider_id := nullif(pg_catalog.btrim(coalesce(v_route ->> 'providerId', '')), '');
    v_provider_code := pg_catalog.btrim(coalesce(v_route ->> 'providerCode', ''));
    v_provider := pg_catalog.btrim(coalesce(v_route ->> 'provider', ''));
    v_zone_id := pg_catalog.btrim(coalesce(v_route ->> 'routeId', ''));
    v_rerouted := coalesce((v_route ->> 'rerouted')::boolean, false);
    v_reroute_reason := case when v_rerouted
      then pg_catalog.left(coalesce(v_route ->> 'reason', ''), 300) else '' end;
    v_eta_base := greatest(1, coalesce(nullif(v_route ->> 'etaBase', '')::integer, 45));
    v_delay_minutes := greatest(0, coalesce(nullif(v_route ->> 'delayMinutes', '')::integer, 0));
    v_eta := greatest(1, coalesce(nullif(v_route ->> 'eta', '')::integer, v_eta_base + v_delay_minutes));
  else
    if p_branch_id is null then raise exception 'pickup branch is required'; end if;
    v_quote := public.cc_quote_customer_channel_pickup_order_secure(
      v_channel_code, v_customer.id, p_branch_id, p_items, v_now
    );
    v_branch := pg_catalog.btrim(coalesce(v_quote ->> 'branch', ''));
    v_primary_branch := v_branch;
    v_provider_id := nullif(pg_catalog.btrim(coalesce(v_quote ->> 'providerId', '')), '');
    v_provider_code := pg_catalog.btrim(coalesce(v_quote ->> 'providerCode', ''));
    v_provider := pg_catalog.btrim(coalesce(v_quote ->> 'provider', ''));
    v_zone_id := '';
    v_address := pg_catalog.jsonb_build_object(
      'id', '', 'label', 'Pickup', 'city', 'Baghdad',
      'area', '', 'street', '', 'details', ''
    );
    v_eta_base := greatest(1, coalesce(nullif(v_quote ->> 'etaBase', '')::integer, 30));
    v_delay_minutes := greatest(0, coalesce(nullif(v_quote ->> 'delayMinutes', '')::integer, 0));
    v_eta := greatest(1, coalesce(nullif(v_quote ->> 'eta', '')::integer, v_eta_base + v_delay_minutes));
  end if;

  if v_branch = '' then raise exception 'no branch is available for this order'; end if;
  v_items := coalesce(v_quote -> 'items', '[]'::jsonb);
  v_subtotal := greatest(0, coalesce(nullif(v_quote ->> 'subtotal', '')::numeric, 0));
  v_delivery_fee := greatest(0, coalesce(nullif(v_quote ->> 'deliveryFee', '')::numeric, 0));

  if v_promo_code <> '' then
    select * into v_promo
    from public.cc_customer_promotions
    where pg_catalog.upper(code) = v_promo_code
      and active
      and (starts_at is null or starts_at <= v_now)
      and (ends_at is null or ends_at >= v_now)
    limit 1;
    if not found then raise exception 'promo code is not valid'; end if;
    if v_promo.service_type <> 'all' and v_promo.service_type <> v_service_type then
      raise exception 'promo code does not apply to this order type';
    end if;
    if v_subtotal < v_promo.min_order then
      raise exception 'minimum order for this promo is % IQD', v_promo.min_order;
    end if;
    if v_promo.first_order_only and (
      exists (
        select 1 from public.cc_orders
        where customer_id = v_customer.id and status <> 'cancelled'
      ) or exists (
        select 1 from public.cc_orders_core
        where customer_id = v_customer.id and status <> 'cancelled'
      )
    ) then
      raise exception 'this promo is for the first order only';
    end if;
    v_discount := case when v_promo.discount_type = 'percent'
      then v_subtotal * (v_promo.discount_value / 100)
      else v_promo.discount_value end;
    if v_promo.max_discount is not null then
      v_discount := least(v_discount, v_promo.max_discount);
    end if;
    v_discount := greatest(0, least(v_subtotal, v_discount));
  end if;
  v_final_total := greatest(0, pg_catalog.round((v_subtotal - v_discount + v_delivery_fee) / 250) * 250);

  v_order_id := public.cc_next_counter('order_no')::text;
  if coalesce(v_order_id, '') = '' then raise exception 'order counter is not configured'; end if;

  v_snapshot := pg_catalog.jsonb_build_object(
    'source', 'customer_web',
    'salesChannel', v_channel_code,
    'serviceType', v_service_type,
    'promoCode', v_promo_code,
    'authUserId', p_auth_user_id,
    'customerId', v_customer.id,
    'phone', coalesce(nullif(v_customer.phone, ''), nullif(v_customer.phone_e164, ''), v_customer.normalized_phone),
    'firstName', v_customer.first_name,
    'lastName', v_customer.last_name,
    'address', v_address,
    'items', v_items,
    'customerFlags', pg_catalog.jsonb_build_object(
      'vip', v_customer.vip,
      'blacklist', v_customer.blacklist,
      'blacklistReason', v_customer.blacklist_reason,
      'allergy', v_customer.allergy,
      'allergyType', v_customer.allergy_type,
      'allergyDetails', v_customer.allergy_details,
      'allergyNotes', v_customer.allergy_notes
    ),
    'customerNotes', coalesce(v_customer.notes, ''),
    'generalNotes', pg_catalog.left(coalesce(p_general_notes, ''), 1000),
    'zoneId', v_zone_id,
    'primaryBranch', v_primary_branch,
    'autoBranch', v_branch,
    'branch', v_branch,
    'deliveryProviderId', v_provider_id,
    'deliveryProviderCode', v_provider_code,
    'deliveryProvider', v_provider,
    'rerouteReason', v_reroute_reason,
    'rerouteHistory', case when v_rerouted then pg_catalog.jsonb_build_array(
      pg_catalog.jsonb_build_object(
        'from', v_primary_branch, 'to', v_branch, 'at', v_now, 'reason', v_reroute_reason
      )
    ) else '[]'::jsonb end,
    'overrideReason', '',
    'deliveryFee', v_delivery_fee,
    'subtotal', v_subtotal,
    'discount', v_discount,
    'discountType', case when v_discount > 0 then 'promo' else 'none' end,
    'manualDiscountPct', 0,
    'finalTotal', v_final_total,
    'payment', 'Cash',
    'cashChange', '',
    'deliveryWhen', 'now',
    'scheduledAt', null,
    'etaBase', v_eta_base,
    'branchDelayMinutes', v_delay_minutes,
    'eta', v_eta,
    'createdAt', v_now,
    'branchReceivedAt', v_now,
    'acceptedAt', null,
    'dispatchedAt', null,
    'deliveredAt', null,
    'cancelledAt', null,
    'revision', null,
    'revisionAck', false,
    'statusHistory', pg_catalog.jsonb_build_array(
      pg_catalog.jsonb_build_object('status', 'waiting', 'at', v_now, 'by', 'Customer Web')
    ),
    'id', v_order_id,
    'orderNo', v_order_id,
    'clientRequestId', v_client_request_id
  );
  v_snapshot := public.cc_normalize_order_snapshot_v1(v_snapshot, 'waiting', 1);

  insert into public.cc_orders(
    order_id, create_idempotency_key, order_no, branch, status,
    content_version, snapshot, created_at, updated_at,
    create_request_fingerprint, customer_id, source_code,
    updated_by_user_id, updated_by_label, updated_by_role
  ) values (
    v_order_id, v_client_request_id, v_order_id, v_branch, 'waiting',
    1, v_snapshot, v_now, v_now,
    v_fingerprint, v_customer.id, v_channel_code,
    null, 'Customer Web', 'Customer'
  );

  insert into public.cc_order_events(
    event_key, order_id, event_type, actor_user_id,
    actor_label, actor_role, payload, created_at
  ) values (
    'create:' || v_client_request_id, v_order_id, 'order_created', null,
    'Customer Web', 'Customer',
    pg_catalog.jsonb_build_object(
      'contentVersion', 1,
      'status', 'waiting',
      'sourceCode', v_channel_code,
      'customerId', v_customer.id
    ),
    v_now
  );

  if v_promo.id is not null and v_discount > 0 then
    insert into public.cc_customer_promo_redemptions(
      promotion_id, customer_id, order_id, code, discount_amount, created_at
    ) values (
      v_promo.id, v_customer.id, v_order_id, v_promo_code, v_discount, v_now
    );
  end if;

  return pg_catalog.jsonb_build_object(
    'changed', true,
    'order', public.cc_order_projection_one_v1(v_order_id),
    'updatedAt', v_now
  );
exception
  when unique_violation then
    select * into v_existing
    from public.cc_orders
    where create_idempotency_key = v_client_request_id;
    if found
       and v_existing.customer_id = v_customer.id
       and v_existing.source_code = v_channel_code
       and v_existing.create_request_fingerprint = v_fingerprint then
      return pg_catalog.jsonb_build_object(
        'changed', false,
        'order', public.cc_order_projection_one_v1(v_existing.order_id),
        'updatedAt', v_existing.updated_at
      );
    end if;
    raise;
end
$function$;

revoke all on function public.cc_create_customer_channel_order_v1(
  uuid,text,text,text,uuid,uuid,jsonb,text,text,timestamptz,text,text
) from public, anon, authenticated;
grant execute on function public.cc_create_customer_channel_order_v1(
  uuid,text,text,text,uuid,uuid,jsonb,text,text,timestamptz,text,text
) to service_role;

revoke all on function private.cc_customer_channel_touch_updated_at()
  from public, anon, authenticated;
revoke all on function private.cc_customer_channel_normalize_area()
  from public, anon, authenticated;
revoke all on function private.cc_customer_channel_branch_state(text,uuid,text,timestamptz,boolean,timestamptz)
  from public, anon, authenticated;
revoke all on function private.cc_quote_customer_channel_items(text,uuid,jsonb)
  from public, anon, authenticated;

commit;
