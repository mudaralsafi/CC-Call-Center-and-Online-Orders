-- Exported from the LIVE Supabase migration history.
-- Version: 20260815104900
-- Name: prevent_orders_from_creating_branches

do $do$
declare d text;
begin
  select pg_get_functiondef(p.oid) into d
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='private' and p.proname='cc_sync_orders' and p.prokind='f' limit 1;
  if d is null then raise exception 'cc_sync_orders not found'; end if;
  d := replace(d, 'bb:=private.cc_branch_id(j->>''branch'',true);', 'bb:=private.cc_branch_id(j->>''branch'',false);');
  execute d;
end $do$;

