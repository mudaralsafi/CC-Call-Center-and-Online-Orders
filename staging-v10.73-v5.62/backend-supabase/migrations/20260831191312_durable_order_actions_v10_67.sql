-- Durable, intent-based lifecycle actions.
--
-- This migration intentionally leaves cc_transition_order_v1 in place for
-- rollback compatibility. New clients and the legacy /status HTTP route use
-- cc_execute_order_action_v1 so authorization and transition decisions are
-- made from the locked server row, not from a possibly stale client status.

begin;

create table if not exists public.cc_order_action_requests (
  request_id text primary key,
  order_id text not null references public.cc_orders(order_id) on delete restrict,
  action text not null,
  request_payload jsonb not null default '{}'::jsonb,
  observed_status text,
  observed_content_version integer,
  reason_id text,
  reason text,
  details text,
  actor_user_id uuid,
  actor_label text,
  actor_role text not null,
  actor_branch text,
  outcome text not null default 'processing',
  outcome_code text,
  from_status text,
  to_status text,
  result jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default pg_catalog.clock_timestamp(),
  updated_at timestamptz not null default pg_catalog.clock_timestamp(),
  completed_at timestamptz,
  constraint cc_order_action_requests_action_check check (
    action in ('accept','reject','agent_cancel','admin_cancel','dispatch','deliver','fail')
  ),
  constraint cc_order_action_requests_outcome_check check (
    outcome in ('processing','applied','noop','rejected')
  ),
  constraint cc_order_action_requests_observed_version_check check (
    observed_content_version is null or observed_content_version >= 1
  ),
  constraint cc_order_action_requests_payload_object_check check (
    pg_catalog.jsonb_typeof(request_payload) = 'object'
  ),
  constraint cc_order_action_requests_result_object_check check (
    pg_catalog.jsonb_typeof(result) = 'object'
  )
);

create index if not exists cc_order_action_requests_order_created_idx
  on public.cc_order_action_requests(order_id, created_at desc);
create index if not exists cc_order_action_requests_actor_created_idx
  on public.cc_order_action_requests(actor_user_id, created_at desc)
  where actor_user_id is not null;

alter table public.cc_order_action_requests enable row level security;
revoke all on table public.cc_order_action_requests from public, anon, authenticated;

-- stateUpdatedAt belongs to the read projection, not the mutable order
-- snapshot. Browsers edit a cloned projection, so normalization must remove it
-- before content comparison or notes-only validation.
create or replace function public.cc_normalize_order_snapshot_v1(
  p_snapshot jsonb,
  p_status text,
  p_version integer
) returns jsonb
language plpgsql
immutable
set search_path = ''
as $function$
declare
  v_snapshot jsonb;
  v_status text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_status, '')));
  v_version integer := greatest(1, coalesce(p_version, 1));
begin
  if pg_catalog.jsonb_typeof(p_snapshot) <> 'object' then
    raise exception 'invalid order snapshot';
  end if;
  if v_status not in ('waiting','accepted','dispatched','delivered','failed','cancelled') then
    raise exception 'invalid order status';
  end if;
  v_snapshot := p_snapshot
    - 'revision'
    - 'revisionAck'
    - 'revisionAckAt'
    - 'noteNotice'
    - 'stateUpdatedAt';
  v_snapshot := pg_catalog.jsonb_set(v_snapshot, '{status}', pg_catalog.to_jsonb(v_status), true);
  v_snapshot := pg_catalog.jsonb_set(v_snapshot, '{contentVersion}', pg_catalog.to_jsonb(v_version), true);
  return v_snapshot;
end
$function$;

-- Add a per-order authoritative timestamp to the compatibility projection.
-- The web client uses this to merge branched terminal states (delivered,
-- failed, cancelled) without relying on an invalid linear status ranking.
create or replace function public.cc_order_projection_one_v1(p_order_id text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $function$
  select (
    case
      when c.change_id is null then o.snapshot
      when c.mode = 'note' then
        o.snapshot || pg_catalog.jsonb_build_object(
          'noteNotice',
          pg_catalog.jsonb_build_object(
            'id', c.change_id,
            'eventId', c.change_id,
            'at', c.created_at,
            'text', coalesce(nullif(c.revision ->> 'note', ''), 'Order notes updated'),
            'by', coalesce(c.submitted_by_label, ''),
            'byRole', coalesce(c.submitted_by_role, '')
          )
        )
      else
        o.snapshot || pg_catalog.jsonb_build_object(
          'revision',
          c.revision || pg_catalog.jsonb_build_object(
            'eventId', c.change_id,
            'id', c.change_id,
            'at', c.created_at,
            'snapshot', c.after_snapshot
          ),
          'revisionAck', false
        )
    end
  ) || pg_catalog.jsonb_build_object(
    'stateUpdatedAt', greatest(o.updated_at, coalesce(c.updated_at, o.updated_at))
  )
  from public.cc_orders o
  left join public.cc_order_changes c
    on c.order_id = o.order_id
   and c.status = 'pending'
  where o.order_id = p_order_id
  limit 1
$function$;

create or replace function public.cc_order_projection_state_v1()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $function$
  with projected as (
    select
      o.order_id,
      o.updated_at as order_updated_at,
      c.updated_at as change_updated_at,
      (
        case
          when c.change_id is null then o.snapshot
          when c.mode = 'note' then
            o.snapshot || pg_catalog.jsonb_build_object(
              'noteNotice',
              pg_catalog.jsonb_build_object(
                'id', c.change_id,
                'eventId', c.change_id,
                'at', c.created_at,
                'text', coalesce(nullif(c.revision ->> 'note', ''), 'Order notes updated'),
                'by', coalesce(c.submitted_by_label, ''),
                'byRole', coalesce(c.submitted_by_role, '')
              )
            )
          else
            o.snapshot || pg_catalog.jsonb_build_object(
              'revision',
              c.revision || pg_catalog.jsonb_build_object(
                'eventId', c.change_id,
                'id', c.change_id,
                'at', c.created_at,
                'snapshot', c.after_snapshot
              ),
              'revisionAck', false
            )
        end
      ) || pg_catalog.jsonb_build_object(
        'stateUpdatedAt', greatest(o.updated_at, coalesce(c.updated_at, o.updated_at))
      ) as snapshot
    from public.cc_orders o
    left join public.cc_order_changes c
      on c.order_id = o.order_id
     and c.status = 'pending'
  )
  select pg_catalog.jsonb_build_object(
    'key', 'cc6_orders',
    'value', coalesce(
      pg_catalog.jsonb_agg(snapshot order by coalesce(snapshot ->> 'createdAt', ''), order_id),
      '[]'::jsonb
    ),
    'updated_at', coalesce(
      greatest(pg_catalog.max(order_updated_at), pg_catalog.max(change_updated_at)),
      '1970-01-01T00:00:00Z'::timestamptz
    )
  )
  from projected
$function$;

create or replace function public.cc_execute_order_action_v1(
  p_request_id text,
  p_order_id text,
  p_action text,
  p_observed_status text,
  p_expected_content_version integer,
  p_actor text,
  p_actor_user_id uuid default null,
  p_actor_role text default null,
  p_actor_branch text default null,
  p_reason_id text default null,
  p_reason text default null,
  p_details text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_order public.cc_orders%rowtype;
  v_existing public.cc_order_action_requests%rowtype;
  v_action text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_action, '')));
  v_request_id text := pg_catalog.btrim(coalesce(p_request_id, ''));
  v_reason_id text := pg_catalog.btrim(coalesce(p_reason_id, ''));
  v_reason text := pg_catalog.btrim(coalesce(p_reason, ''));
  v_details text := pg_catalog.btrim(coalesce(p_details, ''));
  v_observed_status text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_observed_status, '')));
  v_expected_version integer := case
    when p_expected_content_version is null then null
    else greatest(1, p_expected_content_version)
  end;
  v_strict_version boolean;
  v_request_payload jsonb;
  v_inserted integer := 0;
  v_authorized boolean := false;
  v_state_allowed boolean := false;
  v_goal_reached boolean := false;
  v_ok boolean := false;
  v_changed boolean := false;
  v_outcome text := 'rejected';
  v_code text := 'ACTION_NOT_ALLOWED';
  v_message text := 'This action is not allowed for the current order state.';
  v_target_status text;
  v_from_status text;
  v_print_job_id text;
  v_transition jsonb;
  v_result jsonb;
  v_projection jsonb;
  v_now timestamptz := pg_catalog.clock_timestamp();
begin
  perform pg_catalog.set_config('statement_timeout', '8s', true);

  if v_request_id = '' or pg_catalog.length(v_request_id) > 200 then
    raise exception 'invalid order action request id';
  end if;
  if pg_catalog.btrim(coalesce(p_order_id, '')) = '' then
    raise exception 'order id is required';
  end if;
  if v_action not in ('accept','reject','agent_cancel','admin_cancel','dispatch','deliver','fail') then
    raise exception 'invalid order action';
  end if;

  v_strict_version := v_action in ('accept','reject','dispatch','deliver','fail');
  v_target_status := case v_action
    when 'accept' then 'accepted'
    when 'dispatch' then 'dispatched'
    when 'deliver' then 'delivered'
    when 'fail' then 'failed'
    else 'cancelled'
  end;
  v_request_payload := pg_catalog.jsonb_strip_nulls(
    pg_catalog.jsonb_build_object(
      'reasonId', nullif(v_reason_id, ''),
      'reason', nullif(v_reason, ''),
      'details', nullif(v_details, ''),
      'observedStatus', case when v_strict_version then nullif(v_observed_status, '') else null end,
      'expectedContentVersion', case when v_strict_version then v_expected_version else null end
    )
  );

  -- Every order lifecycle operation locks this row first. The existing change
  -- and acknowledgement RPCs use the same order-first lock order.
  select * into v_order
  from public.cc_orders
  where order_id = p_order_id
  for update;
  if not found then
    return pg_catalog.jsonb_build_object(
      'ok', false,
      'outcome', 'rejected',
      'code', 'ORDER_NOT_FOUND',
      'message', 'Order not found.',
      'retryable', false,
      'changed', false,
      'commandId', v_request_id,
      'requestId', v_request_id,
      'action', v_action
    );
  end if;
  v_from_status := v_order.status;

  -- Reject unauthorized callers before creating an idempotency/audit record or
  -- exposing any order projection. This also prevents a branch account from
  -- filling the action journal with requests for another branch's orders.
  if p_actor_role = 'Branch Manager' then
    if nullif(pg_catalog.btrim(coalesce(p_actor_branch, '')), '') is null
       or v_order.branch <> p_actor_branch then
      return pg_catalog.jsonb_build_object(
        'ok', false, 'outcome', 'rejected', 'code', 'ORDER_BRANCH_MISMATCH',
        'message', 'Order belongs to another branch.', 'retryable', false,
        'changed', false, 'commandId', v_request_id, 'requestId', v_request_id,
        'action', v_action
      );
    end if;
    if v_action not in ('accept','reject','dispatch','deliver','fail') then
      return pg_catalog.jsonb_build_object(
        'ok', false, 'outcome', 'rejected', 'code', 'ACTION_FORBIDDEN',
        'message', 'You do not have permission to perform this order action.',
        'retryable', false, 'changed', false, 'commandId', v_request_id,
        'requestId', v_request_id, 'action', v_action
      );
    end if;
  elsif p_actor_role = 'Call Center Agent' then
    if v_action <> 'agent_cancel' then
      return pg_catalog.jsonb_build_object(
        'ok', false, 'outcome', 'rejected', 'code', 'ACTION_FORBIDDEN',
        'message', 'You do not have permission to perform this order action.',
        'retryable', false, 'changed', false, 'commandId', v_request_id,
        'requestId', v_request_id, 'action', v_action
      );
    end if;
  elsif p_actor_role = 'Admin' then
    if v_action not in ('accept','reject','admin_cancel','dispatch','deliver','fail') then
      return pg_catalog.jsonb_build_object(
        'ok', false, 'outcome', 'rejected', 'code', 'ACTION_FORBIDDEN',
        'message', 'You do not have permission to perform this order action.',
        'retryable', false, 'changed', false, 'commandId', v_request_id,
        'requestId', v_request_id, 'action', v_action
      );
    end if;
  else
    return pg_catalog.jsonb_build_object(
      'ok', false, 'outcome', 'rejected', 'code', 'ACTION_FORBIDDEN',
      'message', 'You do not have permission to perform this order action.',
      'retryable', false, 'changed', false, 'commandId', v_request_id,
      'requestId', v_request_id, 'action', v_action
    );
  end if;

  insert into public.cc_order_action_requests(
    request_id, order_id, action, request_payload,
    observed_status, observed_content_version,
    reason_id, reason, details,
    actor_user_id, actor_label, actor_role, actor_branch,
    from_status, to_status, created_at, updated_at
  ) values (
    v_request_id, p_order_id, v_action, v_request_payload,
    nullif(v_observed_status, ''), v_expected_version,
    nullif(v_reason_id, ''), nullif(v_reason, ''), nullif(v_details, ''),
    p_actor_user_id, p_actor, coalesce(p_actor_role, ''), p_actor_branch,
    v_order.status, v_target_status, v_now, v_now
  ) on conflict (request_id) do nothing;
  get diagnostics v_inserted = row_count;

  if v_inserted = 0 then
    select * into v_existing
    from public.cc_order_action_requests
    where request_id = v_request_id;

    if not found
       or v_existing.order_id <> p_order_id
       or v_existing.action <> v_action
       or v_existing.request_payload <> v_request_payload
       or v_existing.actor_user_id is distinct from p_actor_user_id
       or v_existing.actor_role <> coalesce(p_actor_role, '')
       or v_existing.actor_branch is distinct from p_actor_branch then
      return pg_catalog.jsonb_build_object(
        'ok', false,
        'outcome', 'rejected',
        'code', 'IDEMPOTENCY_CONFLICT',
        'message', 'This action ID was already used for a different request.',
        'retryable', false,
        'changed', false,
        'commandId', v_request_id,
        'requestId', v_request_id,
        'action', v_action
      );
    end if;

    if v_existing.outcome = 'processing' then
      return pg_catalog.jsonb_build_object(
        'ok', false,
        'outcome', 'rejected',
        'code', 'ACTION_IN_PROGRESS',
        'message', 'This action is still being processed.',
        'retryable', true,
        'changed', false,
        'commandId', v_request_id,
        'requestId', v_request_id,
        'action', v_action,
        'order', public.cc_order_projection_one_v1(p_order_id),
        'currentOrder', public.cc_order_projection_one_v1(p_order_id),
        'updatedAt', v_order.updated_at
      );
    end if;

    return v_existing.result || pg_catalog.jsonb_build_object(
      'replayed', true,
      'order', public.cc_order_projection_one_v1(p_order_id),
      'currentOrder', public.cc_order_projection_one_v1(p_order_id),
      'updatedAt', v_order.updated_at
    );
  end if;

  -- Authorize before considering an already-reached goal. A caller may not
  -- turn an unauthorized same-target request into a successful no-op.
  if p_actor_role = 'Branch Manager' then
    v_authorized := v_action in ('accept','reject','dispatch','deliver','fail')
      and nullif(pg_catalog.btrim(coalesce(p_actor_branch, '')), '') is not null
      and v_order.branch = p_actor_branch;
    if not v_authorized and v_order.branch <> coalesce(p_actor_branch, '') then
      v_code := 'ORDER_BRANCH_MISMATCH';
      v_message := 'Order belongs to another branch.';
    end if;
  elsif p_actor_role = 'Call Center Agent' then
    v_authorized := v_action = 'agent_cancel';
  elsif p_actor_role = 'Admin' then
    v_authorized := v_action in ('accept','reject','admin_cancel','dispatch','deliver','fail');
  end if;

  if not v_authorized then
    if v_code <> 'ORDER_BRANCH_MISMATCH' then
      v_code := 'ACTION_FORBIDDEN';
      v_message := 'You do not have permission to perform this order action.';
    end if;
  elsif v_action in ('reject','fail') and (v_reason_id = '' or v_reason = '') then
    v_code := 'REASON_REQUIRED';
    v_message := 'Select a valid reason for this action.';
  elsif v_action in ('agent_cancel','admin_cancel') and v_reason = '' then
    v_code := 'REASON_REQUIRED';
    v_message := 'Cancellation reason is required.';
  else
    v_goal_reached :=
      (v_action in ('reject','agent_cancel','admin_cancel') and v_order.status = 'cancelled')
      or (v_action = 'accept' and v_order.status in ('accepted','dispatched','delivered','failed'))
      or (v_action = 'dispatch' and v_order.status in ('dispatched','delivered','failed'))
      or (v_action = 'deliver' and v_order.status = 'delivered')
      or (v_action = 'fail' and v_order.status = 'failed');

    if v_goal_reached then
      v_ok := true;
      v_outcome := 'noop';
      v_code := 'ACTION_ALREADY_APPLIED';
      v_message := 'The requested order action is already complete.';
    else
      v_state_allowed := case v_action
        when 'accept' then v_order.status = 'waiting'
        when 'reject' then v_order.status = 'waiting'
        when 'agent_cancel' then v_order.status in ('waiting','accepted')
        when 'admin_cancel' then v_order.status in ('waiting','accepted','dispatched','delivered','failed')
        when 'dispatch' then v_order.status = 'accepted'
        when 'deliver' then v_order.status = 'dispatched'
        when 'fail' then v_order.status = 'dispatched'
        else false
      end;

      if not v_state_allowed then
        v_code := 'ACTION_NOT_ALLOWED';
        v_message := 'This action is not allowed while the order is ' || v_order.status || '.';
      elsif v_strict_version and (
        v_expected_version is null or v_order.content_version <> v_expected_version
      ) then
        v_code := 'ORDER_CONTENT_CHANGED';
        v_message := 'Order contents changed. Review the latest order before trying again.';
      elsif v_action = 'dispatch' and exists (
        select 1
        from public.cc_order_changes
        where order_id = p_order_id
          and status = 'pending'
      ) then
        v_code := 'PENDING_BRANCH_EVENT';
        v_message := 'A pending order change must be approved or acknowledged before dispatch.';
      else
        begin
          v_transition := public.cc_transition_order_v1(
            p_order_id,
            v_order.status,
            v_order.content_version,
            v_target_status,
            p_actor,
            case when p_actor_role = 'Branch Manager' then p_actor_branch else null end,
            case when v_target_status in ('cancelled','failed') then v_reason else null end,
            case when v_target_status in ('cancelled','failed') then v_details else null end,
            p_actor_user_id,
            p_actor_role
          );
          v_changed := coalesce((v_transition ->> 'changed')::boolean, false);
          v_print_job_id := nullif(v_transition ->> 'printJobId', '');
          v_ok := true;
          v_outcome := case when v_changed then 'applied' else 'noop' end;
          v_code := case when v_changed then 'ACTION_APPLIED' else 'ACTION_ALREADY_APPLIED' end;
          v_message := case
            when v_changed then 'Order action completed.'
            else 'The requested order action is already complete.'
          end;
        exception
          when others then
            if pg_catalog.lower(sqlerrm) like '%pending order change%'
               or pg_catalog.lower(sqlerrm) like '%acknowledge the pending%' then
              v_code := 'PENDING_BRANCH_EVENT';
              v_message := sqlerrm;
            elsif pg_catalog.lower(sqlerrm) like '%status conflict%'
               or pg_catalog.lower(sqlerrm) like '%contents changed%' then
              v_code := 'ORDER_STATE_CONFLICT';
              v_message := sqlerrm;
            elsif pg_catalog.lower(sqlerrm) like '%not allowed%'
               or pg_catalog.lower(sqlerrm) like '%not permitted%' then
              v_code := 'ACTION_NOT_ALLOWED';
              v_message := sqlerrm;
            else
              raise;
            end if;
        end;
      end if;
    end if;
  end if;

  if v_ok and v_changed and v_reason_id <> '' then
    update public.cc_orders
       set snapshot = pg_catalog.jsonb_set(
             snapshot,
             case when v_target_status = 'failed' then '{failedReasonId}'::text[] else '{cancelReasonId}'::text[] end,
             pg_catalog.to_jsonb(v_reason_id),
             true
           ),
           updated_at = pg_catalog.clock_timestamp()
     where order_id = p_order_id;
  end if;

  select * into v_order
  from public.cc_orders
  where order_id = p_order_id;
  v_projection := public.cc_order_projection_one_v1(p_order_id);
  v_now := pg_catalog.clock_timestamp();

  v_result := pg_catalog.jsonb_strip_nulls(
    pg_catalog.jsonb_build_object(
      'ok', v_ok,
      'outcome', v_outcome,
      'code', v_code,
      'message', v_message,
      'retryable', false,
      'changed', v_changed,
      'commandId', v_request_id,
      'requestId', v_request_id,
      'action', v_action,
      'fromStatus', v_from_status,
      'toStatus', v_order.status,
      'printJobId', v_print_job_id
    )
  );

  update public.cc_order_action_requests
     set outcome = v_outcome,
         outcome_code = v_code,
         from_status = v_from_status,
         to_status = v_order.status,
         result = v_result,
         updated_at = v_now,
         completed_at = v_now
   where request_id = v_request_id;

  insert into public.cc_order_events(
    event_key, order_id, event_type,
    actor_user_id, actor_label, actor_role, payload, created_at
  ) values (
    'order-action:' || v_request_id,
    p_order_id,
    case
      when v_outcome = 'applied' then 'order_action_applied'
      when v_outcome = 'noop' then 'order_action_noop'
      else 'order_action_rejected'
    end,
    p_actor_user_id,
    p_actor,
    p_actor_role,
    pg_catalog.jsonb_build_object(
      'requestId', v_request_id,
      'action', v_action,
      'outcome', v_outcome,
      'code', v_code,
      'observedStatus', nullif(v_observed_status, ''),
      'observedContentVersion', v_expected_version,
      'from', v_from_status,
      'to', v_order.status,
      'reasonId', nullif(v_reason_id, ''),
      'reason', nullif(v_reason, ''),
      'details', nullif(v_details, ''),
      'printJobId', v_print_job_id
    ),
    v_now
  ) on conflict (event_key) do nothing;

  if v_code in ('ACTION_FORBIDDEN','ORDER_BRANCH_MISMATCH') then
    return v_result || pg_catalog.jsonb_build_object('replayed', false);
  end if;

  return v_result || pg_catalog.jsonb_build_object(
    'replayed', false,
    'order', v_projection,
    'currentOrder', v_projection,
    'updatedAt', v_order.updated_at
  );
end
$function$;

-- Preserve the original normalized change implementation behind a guarded
-- wrapper. The per-key advisory lock closes the concurrent duplicate-submit
-- race, while the wrapper compares the complete semantic request before a
-- prior result may be replayed.
alter function public.cc_submit_order_change_v1(
  text,text,integer,text,jsonb,jsonb,text,text,uuid,text
) rename to cc_submit_order_change_legacy_v1;

create function public.cc_submit_order_change_v1(
  p_order_id text,
  p_expected_status text,
  p_expected_content_version integer,
  p_change_mode text,
  p_snapshot jsonb,
  p_revision jsonb,
  p_idempotency_key text,
  p_actor text,
  p_actor_user_id uuid default null,
  p_actor_role text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_order public.cc_orders%rowtype;
  v_existing public.cc_order_changes%rowtype;
  v_mode text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_change_mode, '')));
  v_expected_status text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_expected_status, '')));
  v_expected_version integer := greatest(1, coalesce(p_expected_content_version, 1));
  v_key text := pg_catalog.btrim(coalesce(p_idempotency_key, ''));
  v_incoming_snapshot jsonb;
  v_before jsonb;
  v_after jsonb;
  v_old_items_without_notes jsonb;
  v_new_items_without_notes jsonb;
  v_same_payload boolean;
begin
  perform pg_catalog.set_config('statement_timeout', '8s', true);
  if coalesce(p_actor_role, '') not in ('Call Center Agent','Admin') then
    raise exception 'Call Center permission required';
  end if;
  if v_mode not in ('waiting','revision','note') then
    raise exception 'invalid edit mode';
  end if;
  if v_expected_status not in ('waiting','accepted') then
    raise exception 'invalid expected order status';
  end if;
  if pg_catalog.jsonb_typeof(p_snapshot) <> 'object'
     or pg_catalog.jsonb_typeof(p_revision) <> 'object' then
    raise exception 'invalid order edit';
  end if;
  if v_key = '' or pg_catalog.length(v_key) > 200 then
    raise exception 'invalid idempotency key';
  end if;

  -- This lock is transaction scoped and affects only this modification key.
  -- Different orders and different modification IDs remain fully concurrent.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_key, 8102026)
  );

  select * into v_existing
  from public.cc_order_changes
  where idempotency_key = v_key;

  if found then
    v_incoming_snapshot := public.cc_normalize_order_snapshot_v1(
      p_snapshot,
      v_expected_status,
      case when v_mode = 'waiting' then v_expected_version + 1 else v_expected_version end
    );
    v_same_payload :=
      v_existing.order_id = p_order_id
      and v_existing.mode = v_mode
      and v_existing.base_version = v_expected_version
      and v_existing.revision = p_revision
      and v_existing.submitted_by_user_id is not distinct from p_actor_user_id
      and v_existing.submitted_by_role = coalesce(p_actor_role, '')
      and (
        (v_mode = 'waiting' and
          (v_existing.after_snapshot - 'statusHistory') = (v_incoming_snapshot - 'statusHistory'))
        or
        (v_mode <> 'waiting' and v_existing.after_snapshot = v_incoming_snapshot)
      );
    if not v_same_payload then
      raise exception 'idempotency key was already used for a different modification payload';
    end if;
    return pg_catalog.jsonb_build_object(
      'changed', false,
      'changeId', v_existing.change_id,
      'changeStatus', v_existing.status,
      'replayed', true,
      'order', public.cc_order_projection_one_v1(p_order_id),
      'updatedAt', v_existing.updated_at
    );
  end if;

  -- Lock the order before validating note-only semantics. The legacy function
  -- takes the same row lock again in this transaction, which is safe/reentrant.
  select * into v_order
  from public.cc_orders
  where order_id = p_order_id
  for update;
  if not found then raise exception 'order not found'; end if;

  if v_mode = 'note' then
    v_before := public.cc_normalize_order_snapshot_v1(
      v_order.snapshot, v_order.status, v_order.content_version
    );
    v_after := public.cc_normalize_order_snapshot_v1(
      p_snapshot, v_order.status, v_order.content_version
    );

    -- Only the top-level order note and the note field on each existing item
    -- may differ. Every other current and future top-level field is protected.
    if (v_before - 'items' - 'generalNotes') is distinct from
       (v_after - 'items' - 'generalNotes') then
      raise exception 'notes-only edit changed protected order fields';
    end if;

    select coalesce(pg_catalog.jsonb_agg(value - 'note' order by ord), '[]'::jsonb)
      into v_old_items_without_notes
      from pg_catalog.jsonb_array_elements(coalesce(v_before -> 'items', '[]'::jsonb))
        with ordinality t(value, ord);
    select coalesce(pg_catalog.jsonb_agg(value - 'note' order by ord), '[]'::jsonb)
      into v_new_items_without_notes
      from pg_catalog.jsonb_array_elements(coalesce(v_after -> 'items', '[]'::jsonb))
        with ordinality t(value, ord);
    if v_old_items_without_notes is distinct from v_new_items_without_notes then
      raise exception 'notes-only edit changed item contents';
    end if;
  end if;

  return public.cc_submit_order_change_legacy_v1(
    p_order_id,
    v_expected_status,
    v_expected_version,
    v_mode,
    p_snapshot,
    p_revision,
    v_key,
    p_actor,
    p_actor_user_id,
    p_actor_role
  );
end
$function$;

revoke all on function public.cc_order_projection_one_v1(text) from public, anon, authenticated;
revoke all on function public.cc_order_projection_state_v1() from public, anon, authenticated;
revoke all on function public.cc_normalize_order_snapshot_v1(jsonb,text,integer) from public, anon, authenticated;
revoke all on function public.cc_execute_order_action_v1(text,text,text,text,integer,text,uuid,text,text,text,text,text)
  from public, anon, authenticated;
revoke all on function public.cc_submit_order_change_legacy_v1(text,text,integer,text,jsonb,jsonb,text,text,uuid,text)
  from public, anon, authenticated, service_role;
revoke all on function public.cc_submit_order_change_v1(text,text,integer,text,jsonb,jsonb,text,text,uuid,text)
  from public, anon, authenticated;

grant execute on function public.cc_order_projection_one_v1(text) to service_role;
grant execute on function public.cc_order_projection_state_v1() to service_role;
grant execute on function public.cc_normalize_order_snapshot_v1(jsonb,text,integer) to service_role;
grant execute on function public.cc_execute_order_action_v1(text,text,text,text,integer,text,uuid,text,text,text,text,text)
  to service_role;
grant execute on function public.cc_submit_order_change_v1(text,text,integer,text,jsonb,jsonb,text,text,uuid,text)
  to service_role;

commit;
