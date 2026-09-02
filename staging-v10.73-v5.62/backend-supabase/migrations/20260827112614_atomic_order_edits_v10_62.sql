-- Exported from the LIVE Supabase migration history.
-- Version: 20260827112614
-- Name: atomic_order_edits_v10_62

-- City Center v10.62: atomic waiting/accepted order edits and stale-accept protection.

create or replace function public.cc_edit_order_atomic_v1(
  p_order_id text,
  p_expected_status text,
  p_expected_content_version integer,
  p_change_mode text,
  p_snapshot jsonb,
  p_revision jsonb,
  p_actor text,
  p_actor_user_id uuid default null,
  p_actor_role text default null
) returns jsonb
language plpgsql
security definer
set search_path to 'public', 'private', 'pg_catalog'
as $function$
declare
  v_orders jsonb;
  v_order jsonb;
  v_idx integer;
  v_status text;
  v_version integer;
  v_now timestamptz := clock_timestamp();
  v_history jsonb;
  v_key text;
  v_old_items_without_notes jsonb;
  v_new_items_without_notes jsonb;
  v_event_id text;
  v_note_text text;
begin
  perform set_config('statement_timeout', '5s', true);
  perform set_config('city_center.secure_order_write', '1', true);
  if coalesce(p_actor_role, '') not in ('Call Center Agent', 'Admin') then
    raise exception 'Call Center permission required';
  end if;
  if p_change_mode not in ('waiting', 'revision', 'note') then
    raise exception 'invalid edit mode';
  end if;
  if jsonb_typeof(p_snapshot) <> 'object' or jsonb_typeof(p_revision) <> 'object' then
    raise exception 'invalid order edit';
  end if;

  select value into v_orders
    from public.cc_live_state
   where key = 'cc6_orders'
   for update;
  select (ord - 1)::integer, elem into v_idx, v_order
    from jsonb_array_elements(coalesce(v_orders, '[]'::jsonb)) with ordinality t(elem, ord)
   where elem ->> 'id' = p_order_id
   limit 1;
  if v_order is null then raise exception 'order not found'; end if;

  v_status := lower(coalesce(v_order ->> 'status', 'waiting'));
  v_version := greatest(1, coalesce(nullif(v_order ->> 'contentVersion', '')::integer, 1));
  if v_status <> lower(coalesce(p_expected_status, '')) then
    raise exception 'status conflict: expected %, current %', p_expected_status, v_status;
  end if;
  if v_version <> greatest(1, coalesce(p_expected_content_version, 1)) then
    raise exception 'content conflict: expected version %, current version %', p_expected_content_version, v_version;
  end if;
  if v_status not in ('waiting', 'accepted') then
    raise exception 'order is no longer editable';
  end if;
  if v_order ? 'revision' and coalesce((v_order ->> 'revisionAck')::boolean, false) = false then
    raise exception 'a previous modification is waiting for branch approval';
  end if;

  v_history := case when jsonb_typeof(v_order -> 'statusHistory') = 'array'
    then v_order -> 'statusHistory' else '[]'::jsonb end;

  if p_change_mode = 'waiting' then
    if v_status <> 'waiting' then raise exception 'waiting edit lost the acceptance race'; end if;
    foreach v_key in array array[
      'address','items','generalNotes','zoneId','primaryBranch','autoBranch','branch',
      'deviceHealthAware','rerouteReason','overrideReason','branchOverride','deliveryFee',
      'subtotal','discount','discountType','manualDiscountPct','finalTotal','payment',
      'cashChange','deliveryWhen','scheduledAt','etaBase','branchDelayMinutes','eta'
    ] loop
      if p_snapshot ? v_key then v_order := jsonb_set(v_order, array[v_key], p_snapshot -> v_key, true);
      else v_order := v_order - v_key;
      end if;
    end loop;
    v_version := v_version + 1;
    v_order := jsonb_set(v_order, '{contentVersion}', to_jsonb(v_version), true);
    v_order := v_order - 'revision' - 'revisionAckAt' - 'noteNotice';
    v_order := jsonb_set(v_order, '{revisionAck}', 'false'::jsonb, true);
    v_history := v_history || jsonb_build_array(jsonb_build_object(
      'status', 'waiting order updated before acceptance', 'at', v_now,
      'by', p_actor, 'contentVersion', v_version
    ));
  elsif p_change_mode = 'note' then
    if v_status <> 'accepted' then raise exception 'notes-only acknowledgement is only available after acceptance'; end if;
    select coalesce(jsonb_agg(value - 'note' order by ord), '[]'::jsonb)
      into v_old_items_without_notes
      from jsonb_array_elements(coalesce(v_order -> 'items', '[]'::jsonb)) with ordinality t(value, ord);
    select coalesce(jsonb_agg(value - 'note' order by ord), '[]'::jsonb)
      into v_new_items_without_notes
      from jsonb_array_elements(coalesce(p_snapshot -> 'items', '[]'::jsonb)) with ordinality t(value, ord);
    if v_old_items_without_notes is distinct from v_new_items_without_notes then
      raise exception 'notes-only edit changed item contents';
    end if;
    foreach v_key in array array[
      'address','zoneId','primaryBranch','autoBranch','branch','deviceHealthAware',
      'rerouteReason','overrideReason','branchOverride','deliveryFee','subtotal','discount',
      'discountType','manualDiscountPct','finalTotal','payment','cashChange','deliveryWhen',
      'scheduledAt','etaBase','branchDelayMinutes','eta'
    ] loop
      if (v_order -> v_key) is distinct from (p_snapshot -> v_key) then
        raise exception 'notes-only edit changed %', v_key;
      end if;
    end loop;
    v_event_id := coalesce(p_revision ->> 'eventId', p_revision ->> 'id', '');
    if v_event_id = '' then raise exception 'note event id is required'; end if;
    v_note_text := coalesce(p_revision ->> 'note', 'Order notes updated');
    v_order := jsonb_set(v_order, '{items}', coalesce(p_snapshot -> 'items', '[]'::jsonb), true);
    v_order := jsonb_set(v_order, '{generalNotes}', coalesce(p_snapshot -> 'generalNotes', '""'::jsonb), true);
    v_order := jsonb_set(v_order, '{noteNotice}', jsonb_build_object(
      'id', v_event_id, 'eventId', v_event_id, 'at', v_now,
      'text', v_note_text, 'by', p_actor, 'byRole', p_actor_role
    ), true);
    v_version := v_version + 1;
    v_order := jsonb_set(v_order, '{contentVersion}', to_jsonb(v_version), true);
    v_history := v_history || jsonb_build_array(jsonb_build_object(
      'status', 'order note pending branch acknowledgement', 'at', v_now,
      'by', p_actor, 'eventId', v_event_id, 'contentVersion', v_version
    ));
  else
    if v_status <> 'accepted' then raise exception 'full revision requires an accepted order'; end if;
    v_event_id := coalesce(p_revision ->> 'eventId', p_revision ->> 'id', '');
    if v_event_id = '' then raise exception 'revision event id is required'; end if;
    -- Submitting a full revision is itself a new content event. Advance the
    -- canonical version immediately, and give the pending snapshot that same
    -- version so approval never returns the order to a stale version.
    v_version := v_version + 1;
    p_revision := jsonb_set(
      p_revision,
      '{snapshot,contentVersion}',
      to_jsonb(v_version),
      true
    );
    v_order := jsonb_set(v_order, '{contentVersion}', to_jsonb(v_version), true);
    v_order := jsonb_set(v_order, '{revision}', p_revision, true);
    v_order := jsonb_set(v_order, '{revisionAck}', 'false'::jsonb, true);
    v_order := v_order - 'revisionAckAt';
    v_history := v_history || jsonb_build_array(jsonb_build_object(
      'status', 'order modification pending branch approval', 'at', v_now,
      'by', p_actor, 'eventId', v_event_id, 'summary', coalesce(p_revision -> 'summary', '[]'::jsonb)
    ));
  end if;

  v_order := jsonb_set(v_order, '{statusHistory}', v_history, true);
  v_orders := jsonb_set(v_orders, array[v_idx::text], v_order, false);
  update public.cc_live_state
     set value = v_orders, updated_at = v_now, updated_by_user_id = p_actor_user_id,
         updated_by_label = p_actor, updated_by_role = p_actor_role
   where key = 'cc6_orders';
  return jsonb_build_object('changed', true, 'order', v_order, 'updatedAt', v_now);
end
$function$;

create or replace function public.cc_transition_order_atomic_v3(
  p_order_id text,
  p_expected_status text,
  p_expected_content_version integer,
  p_new_status text,
  p_actor text,
  p_actor_branch text default null,
  p_cancel_reason text default null,
  p_cancel_details text default null,
  p_actor_user_id uuid default null,
  p_actor_role text default null
) returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_catalog'
as $function$
declare
  v_orders jsonb; v_order jsonb; v_idx integer; v_current text;
  v_role text := coalesce(p_actor_role, ''); v_now timestamptz := clock_timestamp();
  v_history jsonb; v_reason text := left(trim(coalesce(p_cancel_reason, '')), 200);
  v_details text := left(trim(coalesce(p_cancel_details, '')), 500); v_revision jsonb;
  v_content_version integer;
begin
  perform set_config('statement_timeout', '5s', true);
  perform set_config('city_center.secure_order_write', '1', true);
  p_new_status := lower(trim(coalesce(p_new_status, '')));
  if p_new_status not in ('accepted','dispatched','delivered','failed','cancelled') then raise exception 'invalid target status'; end if;
  if v_role not in ('Branch Manager','Call Center Agent','Admin') then raise exception 'role is not allowed to update orders'; end if;
  select value into v_orders from public.cc_live_state where key = 'cc6_orders' for update;
  select (ord - 1)::integer, elem into v_idx, v_order
    from jsonb_array_elements(coalesce(v_orders, '[]'::jsonb)) with ordinality t(elem, ord)
   where elem ->> 'id' = p_order_id limit 1;
  if v_order is null then raise exception 'order not found'; end if;
  if p_actor_branch is not null and coalesce(v_order ->> 'branch', '') <> p_actor_branch then raise exception 'order belongs to another branch'; end if;
  v_current := lower(coalesce(v_order ->> 'status', 'waiting'));
  v_content_version := greatest(1, coalesce(nullif(v_order ->> 'contentVersion', '')::integer, 1));
  if v_current = p_new_status then return jsonb_build_object('changed', false, 'order', v_order, 'updatedAt', (select updated_at from public.cc_live_state where key='cc6_orders')); end if;
  if coalesce(p_expected_status, '') <> '' and v_current <> lower(p_expected_status) then raise exception 'status conflict: expected %, current %', p_expected_status, v_current; end if;
  if v_current = 'waiting' and p_new_status = 'accepted' and v_content_version <> greatest(1, coalesce(p_expected_content_version, 1)) then
    raise exception 'order contents changed: refresh and accept the latest version';
  end if;
  if v_current = 'accepted' and p_new_status = 'dispatched' then
    if (v_order ? 'revision' and coalesce((v_order ->> 'revisionAck')::boolean, false) = false)
       or (v_order ? 'noteNotice' and not exists(
         select 1 from jsonb_array_elements(coalesce(v_order -> 'statusHistory', '[]'::jsonb)) h
          where h ->> 'status' = 'note acknowledged:' || coalesce(v_order #>> '{noteNotice,id}', v_order #>> '{noteNotice,at}', '')
       )) then
      raise exception 'acknowledge the pending order change before dispatch';
    end if;
  end if;
  if v_role = 'Branch Manager' then
    if not ((v_current='waiting' and p_new_status in ('accepted','cancelled')) or (v_current='accepted' and p_new_status='dispatched') or (v_current='dispatched' and p_new_status in ('delivered','failed'))) then raise exception 'branch is not allowed to perform this transition'; end if;
  elsif v_role = 'Call Center Agent' then
    if p_new_status <> 'cancelled' or v_current not in ('waiting','accepted') then raise exception 'call center may only cancel waiting or accepted orders'; end if;
  else
    if not ((v_current='waiting' and p_new_status in ('accepted','cancelled')) or (v_current='accepted' and p_new_status in ('dispatched','cancelled')) or (v_current='dispatched' and p_new_status in ('delivered','failed','cancelled')) or (v_current in ('failed','delivered') and p_new_status='cancelled')) then raise exception 'invalid admin status transition: % -> %', v_current, p_new_status; end if;
  end if;
  if p_new_status='cancelled' and v_reason='' then raise exception 'cancellation reason is required'; end if;
  if p_new_status='failed' and (v_reason='' or v_details='') then raise exception 'failed delivery reason and details are required'; end if;
  v_history := case when jsonb_typeof(v_order -> 'statusHistory')='array' then v_order -> 'statusHistory' else '[]'::jsonb end;
  v_history := v_history || jsonb_build_array(jsonb_build_object('status', case when p_new_status='cancelled' then 'cancelled: '||v_reason when p_new_status='failed' then 'failed delivery: '||v_reason else p_new_status end, 'at',v_now,'by',p_actor,'contentVersion',v_content_version));
  v_order := jsonb_set(v_order,'{status}',to_jsonb(p_new_status),true);
  v_order := jsonb_set(v_order,'{statusHistory}',v_history,true);
  if p_new_status='accepted' then v_order:=jsonb_set(v_order,'{acceptedAt}',to_jsonb(v_now),true);
  elsif p_new_status='dispatched' then v_order:=jsonb_set(v_order,'{dispatchedAt}',to_jsonb(v_now),true);
  elsif p_new_status='delivered' then v_order:=jsonb_set(v_order,'{deliveredAt}',to_jsonb(v_now),true);
  elsif p_new_status='failed' then v_order:=jsonb_set(jsonb_set(jsonb_set(jsonb_set(v_order,'{failedAt}',to_jsonb(v_now),true),'{failedReason}',to_jsonb(v_reason),true),'{failedDetails}',to_jsonb(v_details),true),'{deliveryIssue}',to_jsonb(v_reason||': '||v_details),true);
  else
    v_order:=jsonb_set(jsonb_set(jsonb_set(jsonb_set(v_order,'{cancelledAt}',to_jsonb(v_now),true),'{cancelNoticeAt}',to_jsonb(v_now),true),'{cancelReason}',to_jsonb(v_reason),true),'{cancelDetails}',to_jsonb(v_details),true)-'noteNotice';
    if v_order ? 'revision' then v_revision:=coalesce(v_order->'revision','{}'::jsonb)||jsonb_build_object('closedAt',v_now,'closedReason','order cancelled');v_order:=jsonb_set(jsonb_set(jsonb_set(v_order,'{revision}',v_revision,true),'{revisionAck}','true'::jsonb,true),'{revisionAckAt}',to_jsonb(v_now),true); end if;
  end if;
  v_orders:=jsonb_set(v_orders,array[v_idx::text],v_order,false);
  update public.cc_live_state set value=v_orders,updated_at=v_now,updated_by_user_id=p_actor_user_id,updated_by_label=p_actor,updated_by_role=p_actor_role where key='cc6_orders';
  return jsonb_build_object('changed',true,'order',v_order,'updatedAt',v_now);
end
$function$;

revoke all on function public.cc_edit_order_atomic_v1(text,text,integer,text,jsonb,jsonb,text,uuid,text) from public, anon, authenticated;
revoke all on function public.cc_transition_order_atomic_v3(text,text,integer,text,text,text,text,text,uuid,text) from public, anon, authenticated;
grant execute on function public.cc_edit_order_atomic_v1(text,text,integer,text,jsonb,jsonb,text,uuid,text) to service_role;
grant execute on function public.cc_transition_order_atomic_v3(text,text,integer,text,text,text,text,text,uuid,text) to service_role;



