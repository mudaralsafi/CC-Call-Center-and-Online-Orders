-- Correct the JSON path type used when persisting rejection/failure reason IDs.
-- The dynamic replacement keeps the deployed durable action implementation
-- otherwise byte-for-byte identical while repairing existing installations.

begin;

do $migration$
declare
  v_signature regprocedure := 'public.cc_execute_order_action_v1(text,text,text,text,integer,text,uuid,text,text,text,text,text)'::regprocedure;
  v_definition text;
  v_old text := 'case when v_target_status = ''failed'' then ''{failedReasonId}'' else ''{cancelReasonId}'' end';
  v_new text := 'case when v_target_status = ''failed'' then ''{failedReasonId}''::text[] else ''{cancelReasonId}''::text[] end';
begin
  select pg_catalog.pg_get_functiondef(v_signature) into v_definition;
  if pg_catalog.strpos(v_definition, v_old) = 0 then
    if pg_catalog.strpos(v_definition, v_new) = 0 then
      raise exception 'cc_execute_order_action_v1 reason path expression was not found';
    end if;
    return;
  end if;
  execute (pg_catalog.replace(v_definition, v_old, v_new));
end
$migration$;

commit;
