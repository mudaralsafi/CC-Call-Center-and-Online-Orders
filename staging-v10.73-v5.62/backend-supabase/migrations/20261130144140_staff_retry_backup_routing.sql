begin;

alter table public.cc_order_action_requests
  drop constraint cc_order_action_requests_action_check,
  add constraint cc_order_action_requests_action_check check (
    action in ('accept','reject','agent_cancel','admin_cancel','dispatch','deliver','fail','retry_backup')
  );

do $migration$
declare
  definition text;
  attempt_types constant text := $anchor$in ('branch-rejection', 'branch-response-timeout', 'branch-unavailable')$anchor$;
  expired_branch constant text := $anchor$      raise exception 'An online order cannot return to a branch that was unavailable for it';$anchor$;
  invalid_cart constant text := $anchor$  if requested_items is null then return null; end if;$anchor$;
  unavailable_cart constant text := $anchor$    -- A removed item, invalid choices or a stock rejection cannot be fulfilled.
    return null;$anchor$;
  quote_check constant text := $anchor$  if route->>'ok' is distinct from 'true'$anchor$;
  history_actor constant text := $anchor$'status', 'sent to backup branch', 'at', p_now, 'by', 'System'$anchor$;
  update_actor constant text := $anchor$updated_by_role = case when p_kind = 'branch-rejection' then 'Branch Manager' else 'System' end$anchor$;
begin
  definition := pg_get_functiondef(
    'private.cc_try_backup_for_online_order(public.cc_orders,text,text,uuid,text,timestamptz,text)'::regprocedure
  );
  if strpos(definition, attempt_types) = 0 or strpos(definition, invalid_cart) = 0
     or strpos(definition, unavailable_cart) = 0 or strpos(definition, quote_check) = 0
     or strpos(definition, history_actor) = 0 or strpos(definition, update_actor) = 0 then
    raise exception 'Unexpected online backup function definition';
  end if;
  definition := replace(definition, attempt_types,
    $change$in ('branch-rejection', 'branch-response-timeout', 'branch-unavailable', 'staff-backup-retry')$change$);
  definition := replace(definition, invalid_cart, $change$  if requested_items is null then
    return case when p_kind = 'staff-backup-retry' then jsonb_build_object('backupProblem','BACKUP_CART_UNAVAILABLE') end;
  end if;$change$);
  definition := replace(definition, unavailable_cart, $change$    -- Only staff requesting a retry receive the diagnostic category.
    return case when p_kind = 'staff-backup-retry' then jsonb_build_object('backupProblem','BACKUP_CART_UNAVAILABLE') end;$change$);
  definition := replace(definition, quote_check, $change$  if p_kind = 'staff-backup-retry' and route->>'ok' = 'true' then
    if route#>'{itemQuote,subtotal}' is distinct from current_snapshot->'subtotal'
       or route->'deliveryFee' is distinct from current_snapshot->'deliveryFee' then
      return jsonb_build_object('backupProblem','BACKUP_PRICE_CHANGED');
    end if;
    if (route#>>'{itemQuote,subtotal}')::numeric < (route->>'minimumOrder')::numeric then
      return jsonb_build_object('backupProblem','BACKUP_MINIMUM_CHANGED');
    end if;
  end if;

$change$ || quote_check);
  definition := replace(definition, history_actor,
    $change$'status', 'sent to backup branch', 'at', p_now, 'by', case when p_kind = 'staff-backup-retry' then p_actor else 'System' end$change$);
  execute replace(definition, update_actor, $change$updated_by_role = case
        when p_kind = 'branch-rejection' then 'Branch Manager'
        when p_kind = 'staff-backup-retry' then (select role from public.cc_users where id = p_actor_user_id)
        else 'System'
      end$change$);

  definition := pg_get_functiondef('private.cc_guard_rejected_online_branch()'::regprocedure);
  if strpos(definition, attempt_types) = 0 or strpos(definition, expired_branch) = 0 then
    raise exception 'Unexpected backup loop guard';
  end if;
  definition := replace(definition, attempt_types,
    $change$in ('branch-rejection', 'branch-response-timeout', 'branch-unavailable', 'staff-backup-retry')$change$);
  execute replace(definition, expired_branch, expired_branch || $change$
    elsif prior_attempt = 'staff-backup-retry' then
      raise exception 'An online order cannot return to a branch already bypassed for it';$change$);
end
$migration$;

do $migration$
declare
  definition text;
  known_actions constant text := $anchor$in ('accept','reject','agent_cancel','admin_cancel','dispatch','deliver','fail')$anchor$;
  admin_actions constant text := $anchor$in ('accept','reject','admin_cancel','dispatch','deliver','fail')$anchor$;
  strict_version constant text := $anchor$v_strict_version := v_action in ('accept','reject','dispatch','deliver','fail');$anchor$;
  agent_guard constant text := $anchor$if v_action <> 'agent_cancel' then$anchor$;
  agent_actions constant text := $anchor$v_authorized := v_action = 'agent_cancel';$anchor$;
  target_state constant text := $anchor$    when 'accept' then 'accepted'$anchor$;
  state_gate constant text := $anchor$        when 'accept' then v_order.status = 'waiting'$anchor$;
  dispatch_guard constant text := $anchor$      elsif v_action = 'dispatch' and exists ($anchor$;
  existing_transition constant text := $anchor$      else
        begin
          if v_action = 'reject' and p_actor_role = 'Branch Manager'$anchor$;
  projection constant text := $anchor$  v_projection := coalesce(v_reassigned, public.cc_order_projection_one_v1(p_order_id));$anchor$;
begin
  definition := pg_get_functiondef(
    'public.cc_execute_order_action_v1(text,text,text,text,integer,text,uuid,text,text,text,text,text)'::regprocedure
  );
  if strpos(definition, known_actions) = 0 or strpos(definition, admin_actions) = 0
     or strpos(definition, strict_version) = 0 or strpos(definition, agent_guard) = 0
     or strpos(definition, agent_actions) = 0 or strpos(definition, state_gate) = 0
     or strpos(definition, target_state) = 0 or strpos(definition, dispatch_guard) = 0
     or strpos(definition, existing_transition) = 0
     or strpos(definition, projection) = 0 then
    raise exception 'Unexpected durable order action definition';
  end if;
  definition := replace(definition, known_actions,
    $change$in ('accept','reject','agent_cancel','admin_cancel','dispatch','deliver','fail','retry_backup')$change$);
  definition := replace(definition, admin_actions,
    $change$in ('accept','reject','admin_cancel','dispatch','deliver','fail','retry_backup')$change$);
  definition := replace(definition, strict_version,
    $change$v_strict_version := v_action in ('accept','reject','dispatch','deliver','fail','retry_backup');$change$);
  definition := replace(definition, agent_guard, $change$if v_action not in ('agent_cancel','retry_backup') then$change$);
  definition := replace(definition, agent_actions, $change$v_authorized := v_action in ('agent_cancel','retry_backup');$change$);
  definition := replace(definition, target_state, target_state || E'\n    when ''retry_backup'' then ''waiting''');
  definition := replace(definition, state_gate, state_gate || E'\n        when ''retry_backup'' then v_order.status = ''waiting'' and v_observed_status = ''waiting''');
  definition := replace(definition, dispatch_guard, $change$      elsif v_action = 'retry_backup' and (
        v_order.source_code is distinct from 'customer_web'
        or v_order.snapshot->>'serviceType' is distinct from 'delivery'
        or v_order.snapshot->>'deliveryWhen' is distinct from 'now'
        or (v_order.branch_unavailability_reason is null and v_order.branch_response_escalated_at is null)
      ) then
        v_code := 'BACKUP_REVIEW_CLEARED';
        v_message := 'The order is no longer flagged for backup routing.';
      elsif v_action = 'retry_backup' and exists (
        select 1 from public.cc_order_changes where order_id = p_order_id and status = 'pending'
      ) then
        v_code := 'PENDING_BRANCH_EVENT';
        v_message := 'A pending order change must be resolved before retrying backup routing.';
$change$ || dispatch_guard);
  definition := replace(definition, existing_transition, $change$      elsif v_action = 'retry_backup' then
        v_transition := private.cc_try_backup_for_online_order(v_order,'staff-backup-retry',
          'Staff retried backup routing',p_actor_user_id,p_actor,clock_timestamp(),'staff-backup-retry');
        v_reassigned := v_transition->'rerouteOrder';
        v_changed := v_reassigned is not null;
        v_ok := true;
        v_outcome := case when v_changed then 'applied' else 'noop' end;
        v_code := case when v_changed then 'ORDER_REROUTED'
          else coalesce(v_transition->>'backupProblem','NO_ELIGIBLE_BACKUP') end;
        v_message := case v_code
          when 'ORDER_REROUTED' then 'Order sent to a backup branch.'
          when 'BACKUP_CART_UNAVAILABLE' then 'The backups could not fulfill the full cart.'
          when 'BACKUP_PRICE_CHANGED' then 'Current pricing differs from the confirmed order.'
          when 'BACKUP_MINIMUM_CHANGED' then 'The order is below the current minimum.'
          else 'No configured backup branch can take the order right now.'
        end;
$change$ || existing_transition);
  execute replace(definition, projection, $change$  v_projection := case when p_actor_role = 'Branch Manager' and v_reassigned is not null
    then v_reassigned else public.cc_order_projection_one_v1(p_order_id) end;$change$);
end
$migration$;

commit;
