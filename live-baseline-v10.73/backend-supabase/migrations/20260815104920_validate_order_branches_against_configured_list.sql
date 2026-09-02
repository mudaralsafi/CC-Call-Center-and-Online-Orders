-- Exported from the LIVE Supabase migration history.
-- Version: 20260815104920
-- Name: validate_order_branches_against_configured_list

create or replace function private.cc_is_configured_branch(p_name text)
returns boolean
language sql
stable
security definer
set search_path to 'public','private','pg_catalog'
as $f$
  select exists(
    select 1
    from jsonb_array_elements_text(coalesce((select value from public.cc_live_state where key='cc6_branches'),'[]'::jsonb)) b(name)
    where lower(trim(b.name))=lower(trim(coalesce(p_name,'')))
  );
$f$;

do $do$
declare d text;
begin
  select pg_get_functiondef(p.oid) into d
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.proname='cc_create_order_atomic_v2' and p.prokind='f' limit 1;
  if d is null then raise exception 'cc_create_order_atomic_v2 not found'; end if;
  d := replace(d,
    'if coalesce(trim(v_order->>''branch''),'''')='''' then raise exception ''Branch is required''; end if;',
    'if coalesce(trim(v_order->>''branch''),'''')='''' then raise exception ''Branch is required''; end if; if not private.cc_is_configured_branch(v_order->>''branch'') then raise exception ''Invalid branch''; end if;');
  d := replace(d,
    'if coalesce(trim(v_order->>''primaryBranch''),'''')<>'''' then',
    'if coalesce(trim(v_order->>''primaryBranch''),'''')<>'''' then if not private.cc_is_configured_branch(v_order->>''primaryBranch'') then raise exception ''Invalid primary branch''; end if;');
  d := replace(d,
    'if coalesce(trim(v_order->>''autoBranch''),'''')<>'''' then',
    'if coalesce(trim(v_order->>''autoBranch''),'''')<>'''' then if not private.cc_is_configured_branch(v_order->>''autoBranch'') then raise exception ''Invalid auto branch''; end if;');
  execute d;
end $do$;

