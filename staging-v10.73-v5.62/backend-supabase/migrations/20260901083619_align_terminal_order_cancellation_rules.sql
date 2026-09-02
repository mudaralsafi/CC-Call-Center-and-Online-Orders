-- Keep terminal-order cancellation rules consistent across the web UI,
-- durable action executor, direct transition RPC, and invariant trigger.

do $migration$
declare
  v_definition text;
  v_old text;
  v_new text;
begin
  select pg_catalog.pg_get_functiondef(p.oid)
    into v_definition
  from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.proname = 'cc_execute_order_action_v1';

  if v_definition is null then
    raise exception 'cc_execute_order_action_v1 is missing';
  end if;

  v_old := 'when ''admin_cancel'' then v_order.status in (''waiting'',''accepted'',''dispatched'',''delivered'',''failed'')';
  v_new := 'when ''admin_cancel'' then v_order.status in (''waiting'',''accepted'',''dispatched'')';

  if pg_catalog.strpos(v_definition, v_old) > 0 then
    execute pg_catalog.replace(v_definition, v_old, v_new);
  elsif pg_catalog.strpos(v_definition, v_new) = 0 then
    raise exception 'unexpected cc_execute_order_action_v1 cancellation rule';
  end if;

  select pg_catalog.pg_get_functiondef(p.oid)
    into v_definition
  from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.proname = 'cc_transition_order_v1';

  if v_definition is null then
    raise exception 'cc_transition_order_v1 is missing';
  end if;

  v_old := '(v_current in (''failed'',''delivered'') and v_new_status = ''cancelled'')';
  if pg_catalog.strpos(v_definition, v_old) > 0 then
    execute pg_catalog.replace(v_definition, v_old, 'false');
  elsif pg_catalog.strpos(
    v_definition,
    '(v_current = ''dispatched'' and v_new_status in (''delivered'',''failed'',''cancelled'')) or' || pg_catalog.chr(10) ||
    '      false'
  ) = 0 then
    raise exception 'unexpected cc_transition_order_v1 cancellation rule';
  end if;

  select pg_catalog.pg_get_functiondef(p.oid)
    into v_definition
  from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.proname = 'cc_guard_order_terminal_and_rejection_notice_v1';

  if v_definition is null then
    raise exception 'cc_guard_order_terminal_and_rejection_notice_v1 is missing';
  end if;

  v_old := 'old.status in (''delivered'',''failed'')';
  v_new := 'old.status in (''delivered'',''failed'',''cancelled'')';

  if pg_catalog.strpos(v_definition, v_old) > 0 then
    execute pg_catalog.replace(v_definition, v_old, v_new);
  elsif pg_catalog.strpos(v_definition, v_new) = 0 then
    raise exception 'unexpected terminal-order invariant rule';
  end if;
end
$migration$;

comment on function public.cc_execute_order_action_v1(
  text, text, text, text, integer, text, uuid, text, text, text, text, text
) is 'Durable idempotent order action executor. Admin cancellation is allowed only before a terminal outcome.';
