-- Each immediate online delivery gets a deadline when its current branch is assigned.
-- Disabling the policy invalidates older timers without rewriting outstanding orders.
begin;

create table private.cc_branch_response_policy (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default true,
  wait_minutes integer not null default 2 check (wait_minutes between 1 and 60),
  revision integer not null default 1,
  timer_generation integer not null default 1
);
alter table private.cc_branch_response_policy enable row level security;
revoke all on private.cc_branch_response_policy from public, anon, authenticated, service_role;
insert into private.cc_branch_response_policy default values;

create function public.cc_branch_response_timeout_settings_v1(
  p_enabled boolean default null,
  p_wait_minutes integer default null,
  p_expected_revision integer default null,
  p_actor uuid default null
) returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  policy private.cc_branch_response_policy;
  saved_by text;
begin
  if p_enabled is null and p_wait_minutes is null and p_expected_revision is null and p_actor is null then
    select * into strict policy from private.cc_branch_response_policy where singleton;
  else
    if p_enabled is null or p_wait_minutes is null or p_wait_minutes not between 1 and 60
       or p_expected_revision is null or p_actor is null then
      raise exception 'Invalid branch response timeout settings' using errcode = '22023';
    end if;
    select coalesce(nullif(full_name, ''), username) into saved_by
    from public.cc_users where id = p_actor and active and role = 'Admin';
    if not found then
      raise exception 'Admin permission required' using errcode = '42501';
    end if;

    select * into strict policy from private.cc_branch_response_policy where singleton for update;
    if policy.revision <> p_expected_revision then
      -- A lost response followed by the same save can safely return the committed settings.
      if policy.enabled is distinct from p_enabled or policy.wait_minutes is distinct from p_wait_minutes then
        raise exception 'Branch response timeout settings changed' using errcode = '40001';
      end if;
    elsif policy.enabled is distinct from p_enabled or policy.wait_minutes is distinct from p_wait_minutes then
      insert into public.cc_channel_admin_audit(
        channel_code, actor_user_id, actor_label, action, resource_type, resource_id, before_value, after_value
      ) values (
        'customer_web', p_actor, saved_by, 'save', 'branch_response_timeout', 'customer_web',
        jsonb_build_object('enabled', policy.enabled, 'waitMinutes', policy.wait_minutes),
        jsonb_build_object('enabled', p_enabled, 'waitMinutes', p_wait_minutes)
      );

      update private.cc_branch_response_policy
      set enabled = p_enabled, wait_minutes = p_wait_minutes, revision = revision + 1,
          timer_generation = timer_generation + (enabled is distinct from p_enabled)::integer
      where singleton returning * into policy;
    end if;
  end if;

  return jsonb_build_object('enabled', policy.enabled, 'waitMinutes', policy.wait_minutes, 'revision', policy.revision);
end
$function$;
revoke all on function public.cc_branch_response_timeout_settings_v1(boolean,integer,integer,uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.cc_branch_response_timeout_settings_v1(boolean,integer,integer,uuid)
  to service_role;

alter table public.cc_orders
  add column branch_response_due_at timestamptz,
  add column branch_response_generation integer,
  add column branch_response_escalated_at timestamptz;

create index cc_orders_branch_response_due_idx
  on public.cc_orders(branch_response_generation, branch_response_due_at, order_id)
  where status = 'waiting' and branch_response_due_at is not null;

create function private.cc_set_branch_response_deadline()
returns trigger
language plpgsql security definer set search_path = ''
as $function$
declare
  policy private.cc_branch_response_policy;
  new_assignment boolean := true;
begin
  -- Derive the staff marker from the authoritative column, including after client edits.
  new.snapshot := new.snapshot - 'branchResponseTimedOutAt';
  if new.source_code is distinct from 'customer_web' or new.status <> 'waiting'
     or new.snapshot->>'serviceType' is distinct from 'delivery'
     or new.snapshot->>'deliveryWhen' is distinct from 'now' then
    new.branch_response_due_at := null;
    new.branch_response_generation := null;
    new.branch_response_escalated_at := null;
    return new;
  end if;

  if tg_op = 'UPDATE' then
    new_assignment := old.branch is distinct from new.branch or old.status <> 'waiting'
      or old.source_code is distinct from 'customer_web'
      or old.snapshot->>'serviceType' is distinct from 'delivery'
      or old.snapshot->>'deliveryWhen' is distinct from 'now';
  end if;

  if new_assignment then
    select * into strict policy from private.cc_branch_response_policy where singleton;
    new.branch_response_escalated_at := null;
    new.branch_response_due_at := case when policy.enabled then
      clock_timestamp() + make_interval(mins => policy.wait_minutes) end;
    new.branch_response_generation := case when policy.enabled then policy.timer_generation end;
  elsif new.branch_response_escalated_at is not null then
    new.snapshot := new.snapshot || jsonb_build_object('branchResponseTimedOutAt', new.branch_response_escalated_at);
  end if;
  return new;
end
$function$;
revoke all on function private.cc_set_branch_response_deadline() from public, anon, authenticated, service_role;

create trigger cc_set_branch_response_deadline
before insert or update on public.cc_orders
for each row execute function private.cc_set_branch_response_deadline();

-- Share the cart, price and branch checks in the previous rejection migration.
do $migration$
declare
  definition text;
  helper constant text := 'private.cc_try_backup_after_online_rejection(';
  signature constant text := 'p_actor text, p_now timestamp with time zone)';
  history_kind constant text := 'where attempt->>''kind'' = ''branch-rejection''';
  audit_kind constant text := '''kind'', ''branch-rejection'', ''from''';
  actor_role constant text := 'updated_by_role = ''Branch Manager''';
begin
  definition := pg_get_functiondef(
    'private.cc_try_backup_after_online_rejection(public.cc_orders,text,text,uuid,text,timestamptz)'::regprocedure
  );
  if strpos(definition, helper) = 0 or strpos(definition, signature) = 0 or strpos(definition, history_kind) = 0
     or strpos(definition, audit_kind) = 0 or strpos(definition, actor_role) = 0 then
    raise exception 'Unexpected online backup function definition';
  end if;

  definition := replace(definition, helper, 'private.cc_try_backup_for_online_order(');
  definition := replace(definition, signature, 'p_actor text, p_now timestamp with time zone, p_kind text)');
  definition := replace(definition, history_kind,
    'where attempt->>''kind'' in (''branch-rejection'', ''branch-response-timeout'')');
  definition := replace(definition, audit_kind, '''kind'', p_kind, ''from''');
  definition := replace(definition, actor_role,
    'updated_by_role = case when p_kind = ''branch-rejection'' then ''Branch Manager'' else ''System'' end');
  execute definition;
end
$migration$;

create or replace function private.cc_try_backup_after_online_rejection(
  p_order public.cc_orders, p_reason_id text, p_reason text,
  p_actor_user_id uuid, p_actor text, p_now timestamptz
) returns jsonb
language sql set search_path = ''
as $function$
  select private.cc_try_backup_for_online_order(
    p_order, p_reason_id, p_reason, p_actor_user_id, p_actor, p_now, 'branch-rejection'
  );
$function$;

create or replace function private.cc_guard_rejected_online_branch()
returns trigger language plpgsql set search_path = ''
as $function$
declare
  prior_attempt text;
begin
  if old.source_code = 'customer_web' and old.status = 'waiting'
     and new.branch is distinct from old.branch then
    select attempt->>'kind' into prior_attempt
    from jsonb_array_elements(case when jsonb_typeof(old.snapshot->'rerouteHistory') = 'array'
      then old.snapshot->'rerouteHistory' else '[]'::jsonb end) attempt
    where attempt->>'kind' in ('branch-rejection', 'branch-response-timeout') and attempt->>'from' = new.branch
    limit 1;
    if prior_attempt = 'branch-rejection' then
      raise exception 'An online order cannot return to a branch that rejected it';
    elsif prior_attempt = 'branch-response-timeout' then
      raise exception 'An online order cannot return to a branch whose response timed out';
    end if;
  end if;
  return new;
end
$function$;

create function private.cc_retry_unanswered_online_orders()
returns integer language plpgsql set search_path = ''
as $function$
declare
  policy private.cc_branch_response_policy;
  pending_order public.cc_orders;
  check_time timestamptz := clock_timestamp();
  placement jsonb;
  processed integer := 0;
begin
  -- A committed disable stops the next batch. Concurrent accepts keep the same order-row lock.
  select * into strict policy from private.cc_branch_response_policy where singleton for share;
  if not policy.enabled then return 0; end if;

  for pending_order in
    select * from public.cc_orders
    where status = 'waiting' and branch_response_generation = policy.timer_generation
      and branch_response_due_at <= check_time
    order by branch_response_due_at, order_id
    limit 25
    for update skip locked
  loop
    placement := private.cc_try_backup_for_online_order(
      pending_order, 'branch-response-timeout', 'Branch response time expired',
      null, 'System', clock_timestamp(), 'branch-response-timeout'
    );
    if placement is null then
      -- The original branch may still accept. Escalation alone does not change the content version.
      update public.cc_orders
      set branch_response_due_at = null, branch_response_generation = null,
          branch_response_escalated_at = clock_timestamp(), updated_at = clock_timestamp()
      where order_id = pending_order.order_id;
    end if;

    insert into public.cc_order_events(event_key, order_id, event_type, actor_label, actor_role, payload)
    values (
      'branch-response-timeout:' || pending_order.order_id || ':' || pending_order.content_version,
      pending_order.order_id, 'branch_response_timeout', 'System', 'System',
      jsonb_build_object('from', pending_order.branch, 'to', placement#>'{rerouteOrder,branch}',
        'needsAgent', placement is null)
    );
    processed := processed + 1;
  end loop;
  return processed;
end
$function$;

revoke all on function private.cc_try_backup_for_online_order(public.cc_orders,text,text,uuid,text,timestamptz,text),
  private.cc_retry_unanswered_online_orders() from public, anon, authenticated, service_role;

-- The source rebuild also supports vanilla PostgreSQL, where the worker is tested directly.
-- Hosted Staging must verify the active job and a successful invocation before release.
do $migration$
begin
  if not exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    raise notice 'pg_cron unavailable. The branch response timeout job was not registered.';
    return;
  end if;
  create extension if not exists pg_cron;
  perform cron.schedule('cc-branch-response-timeout', '15 seconds', 'select private.cc_retry_unanswered_online_orders()');
  perform cron.schedule('cc-branch-response-timeout-log-cleanup', '37 3 * * *', $cleanup$
    delete from cron.job_run_details
    where jobid = (select jobid from cron.job where jobname = 'cc-branch-response-timeout')
      and end_time < now() - interval '7 days';
  $cleanup$);
end
$migration$;

commit;
