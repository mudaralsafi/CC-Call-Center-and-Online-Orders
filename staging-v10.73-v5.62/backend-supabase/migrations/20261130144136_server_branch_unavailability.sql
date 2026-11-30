begin;

alter table public.cc_orders add column branch_unavailability_reason text
  check (branch_unavailability_reason in ('offline','closed','marked-busy','not-accepting','area-closed'));

create index cc_orders_waiting_online_branch_idx on public.cc_orders(branch, updated_at, order_id)
  where status = 'waiting' and source_code = 'customer_web'
    and snapshot->>'serviceType' = 'delivery' and snapshot->>'deliveryWhen' = 'now';

do $migration$
declare
  definition text;
  alert_strip constant text := $anchor$new.snapshot := new.snapshot - 'branchResponseTimedOutAt';$anchor$;
  alert_reset constant text := '    new.branch_response_escalated_at := null;';
  alert_end constant text := '  return new;' || chr(10) || 'end';
  attempt_types constant text := $anchor$in ('branch-rejection', 'branch-response-timeout')$anchor$;
  guard_end constant text := $anchor$      raise exception 'An online order cannot return to a branch whose response timed out';$anchor$;
  legacy_edit constant text := $anchor$  v_before := public.cc_normalize_order_snapshot_v1(v_order.snapshot, v_order.status, v_order.content_version);$anchor$;
begin
  definition := pg_get_functiondef('private.cc_set_branch_response_deadline()'::regprocedure);
  if strpos(definition, alert_strip) = 0 or strpos(definition, alert_reset) = 0 or strpos(definition, alert_end) = 0 then
    raise exception 'Unexpected branch response snapshot trigger';
  end if;
  definition := replace(definition, alert_strip,
    $change$new.snapshot := new.snapshot - 'branchResponseTimedOutAt' - 'branchUnavailabilityReason';$change$);
  definition := replace(definition, alert_reset, alert_reset || E'\n    new.branch_unavailability_reason := null;');
  definition := replace(definition, alert_end, $change$  if new.branch_unavailability_reason is not null then
    new.snapshot := new.snapshot || jsonb_build_object('branchUnavailabilityReason', new.branch_unavailability_reason);
  end if;
$change$ || alert_end);
  execute definition;

  definition := pg_get_functiondef(
    'private.cc_try_backup_for_online_order(public.cc_orders,text,text,uuid,text,timestamptz,text)'::regprocedure
  );
  if strpos(definition, attempt_types) = 0 then raise exception 'Unexpected backup selection'; end if;
  execute replace(definition, attempt_types, $change$in ('branch-rejection', 'branch-response-timeout', 'branch-unavailable')$change$);

  definition := pg_get_functiondef('private.cc_guard_rejected_online_branch()'::regprocedure);
  if strpos(definition, attempt_types) = 0 or strpos(definition, guard_end) = 0 then
    raise exception 'Unexpected backup loop guard';
  end if;
  definition := replace(definition, attempt_types, $change$in ('branch-rejection', 'branch-response-timeout', 'branch-unavailable')$change$);
  execute replace(definition, guard_end, guard_end || $change$
    elsif prior_attempt = 'branch-unavailable' then
      raise exception 'An online order cannot return to a branch that was unavailable for it';$change$);

  -- Old tabs may still try to apply the browser's pre-migration routing decisions.
  definition := pg_get_functiondef(
    'public.cc_submit_order_change_v1(text,text,integer,text,jsonb,jsonb,text,text,uuid,text)'::regprocedure
  );
  if strpos(definition, legacy_edit) = 0 then raise exception 'Unexpected waiting-order edit function'; end if;
  execute replace(definition, legacy_edit, $change$  if v_order.source_code = 'customer_web' and v_order.status = 'waiting'
     and v_order.snapshot->>'serviceType' = 'delivery' and v_order.snapshot->>'deliveryWhen' = 'now'
     and p_revision->>'kind' = 'automatic-reroute' then
    raise exception 'Automatic reassignment for this order runs on the server';
  end if;

$change$ || legacy_edit);
end
$migration$;

create function private.cc_online_branch_unavailability(p_branch uuid, p_now timestamptz)
returns text language plpgsql stable set search_path = ''
as $function$
declare
  branch_state jsonb;
begin
  -- Existing waiting orders count toward capacity. Only an explicit busy
  -- setting, a closure or an offline device should displace them.
  branch_state := private.cc_customer_channel_branch_state('customer_web',p_branch,'delivery',p_now,false,p_now);
  if branch_state->>'ok' is distinct from 'true' then
    return case branch_state->>'reason'
      when 'branch device offline' then 'offline'
      when 'closed' then 'closed'
      when 'closed for channel' then 'closed'
      else 'not-accepting'
    end;
  end if;
  if branch_state->>'manualBusy' = 'true' then return 'marked-busy'; end if;
  return null;
end
$function$;

create function private.cc_reassign_unavailable_online_orders()
returns integer language plpgsql set search_path = ''
as $function$
declare
  candidate record;
  pending_order public.cc_orders;
  check_time timestamptz := clock_timestamp();
  action_time timestamptz;
  placement jsonb;
  reason_label text;
  processed integer := 0;
begin
  for candidate in
    with assigned as materialized (
      select distinct branch from public.cc_orders
      where status = 'waiting' and source_code = 'customer_web'
        and snapshot->>'serviceType' = 'delivery' and snapshot->>'deliveryWhen' = 'now'
    ), branch_states as materialized (
      select a.branch, private.cc_online_branch_unavailability(b.id, check_time) as reason,
             live.value -> a.branch as settings
      from assigned a
      left join public.cc_branches_core b on b.legacy_name = a.branch
      left join public.cc_live_state live on live.key = 'cc6_branch_load'
    )
    select o as order_row, issue.reason
    from public.cc_orders o
    join branch_states b on b.branch = o.branch
    cross join lateral (
      select coalesce(b.reason, case when b.settings->'areaOverrides'->(
        coalesce((
          select a.shared_area_key
          from public.cc_effective_channel_delivery_areas a
          where a.channel_code = 'customer_web'
            and a.normalized_area = private.cc_area_norm(o.snapshot#>>'{address,area}') and a.active
          limit 1
        ), o.snapshot->>'zoneId')
      )->>'closed' = 'true' then 'area-closed' end) as reason
    ) issue
    where o.status = 'waiting' and o.source_code = 'customer_web'
      and o.snapshot->>'serviceType' = 'delivery' and o.snapshot->>'deliveryWhen' = 'now'
      and issue.reason is distinct from o.branch_unavailability_reason
    order by o.updated_at, o.order_id
    limit 25
    for update of o skip locked
  loop
    pending_order := candidate.order_row;
    action_time := clock_timestamp();
    if candidate.reason is null then
      -- A recovered branch can continue serving its original assignment.
      update public.cc_orders set branch_unavailability_reason = null, updated_at = action_time
      where order_id = pending_order.order_id;
    else
      reason_label := case candidate.reason
        when 'offline' then 'Branch device offline'
        when 'closed' then 'Branch closed'
        when 'marked-busy' then 'Branch marked busy'
        when 'area-closed' then 'Branch closed the delivery area'
        else 'Branch not accepting online orders'
      end;
      placement := private.cc_try_backup_for_online_order(
        pending_order, candidate.reason, reason_label, null, 'System', action_time, 'branch-unavailable'
      );
      if placement is null then
        -- Keep the order open and alert the agent once per observed reason.
        update public.cc_orders
        set branch_unavailability_reason = candidate.reason, updated_at = action_time
        where order_id = pending_order.order_id;
      end if;

      insert into public.cc_order_events(event_key,order_id,event_type,actor_label,actor_role,payload,created_at)
      values (
        'branch-unavailability:' || gen_random_uuid(), pending_order.order_id, 'branch_unavailability', 'System', 'System',
        jsonb_build_object('reasonId', candidate.reason, 'from', pending_order.branch,
          'to', placement#>'{rerouteOrder,branch}', 'needsAgent', placement is null), action_time
      );
    end if;
    processed := processed + 1;
  end loop;
  return processed;
end
$function$;

create function private.cc_review_online_branch_assignments()
returns void language plpgsql set search_path = ''
as $function$
begin
  -- Keep policy/order lock ordering consistent with the response timeout worker.
  perform 1 from private.cc_branch_response_policy where singleton for share;
  perform private.cc_reassign_unavailable_online_orders();
  perform private.cc_retry_unanswered_online_orders();
end
$function$;

revoke all on function private.cc_online_branch_unavailability(uuid,timestamptz),
  private.cc_reassign_unavailable_online_orders(), private.cc_review_online_branch_assignments()
  from public, anon, authenticated, service_role;

-- Reuse the existing job and its log retention. Vanilla PostgreSQL runs the
-- same functions directly in integration tests when the extension is absent.
do $migration$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('cc-branch-response-timeout','15 seconds','select private.cc_review_online_branch_assignments()');
  end if;
end
$migration$;

commit;
