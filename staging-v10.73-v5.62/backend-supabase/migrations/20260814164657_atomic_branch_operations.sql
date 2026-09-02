-- Exported from the LIVE Supabase migration history.
-- Version: 20260814164657
-- Name: atomic_branch_operations

create or replace function public.cc_update_branch_load_atomic(
  p_branch text,
  p_manual_busy boolean default null,
  p_delay_minutes integer default null,
  p_auto_busy boolean default null,
  p_max_active integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_state jsonb;
  v_branch jsonb;
  v_now timestamptz := clock_timestamp();
begin
  if coalesce(trim(p_branch),'') = '' then
    raise exception 'branch is required';
  end if;
  if p_delay_minutes is not null and (p_delay_minutes < 0 or p_delay_minutes > 180) then
    raise exception 'delay must be between 0 and 180 minutes';
  end if;
  if p_max_active is not null and (p_max_active < 1 or p_max_active > 99) then
    raise exception 'max active must be between 1 and 99';
  end if;

  select value into v_state
    from public.cc_live_state
   where key='cc6_branch_load'
   for update;

  if v_state is null or jsonb_typeof(v_state) <> 'object' then
    v_state := '{}'::jsonb;
  end if;

  v_branch := coalesce(v_state -> p_branch, '{}'::jsonb);
  v_branch := jsonb_build_object(
    'manualBusy', coalesce(p_manual_busy, (v_branch->>'manualBusy')::boolean, false),
    'autoBusy', coalesce(p_auto_busy, (v_branch->>'autoBusy')::boolean, true),
    'maxActive', coalesce(p_max_active, nullif(v_branch->>'maxActive','')::integer, 8),
    'delayMinutes', coalesce(p_delay_minutes, nullif(v_branch->>'delayMinutes','')::integer, 0)
  );

  v_state := jsonb_set(v_state, array[p_branch], v_branch, true);

  update public.cc_live_state
     set value=v_state,
         updated_at=v_now
   where key='cc6_branch_load';

  if not found then
    insert into public.cc_live_state(key,value,updated_at)
    values('cc6_branch_load',v_state,v_now);
  end if;

  return jsonb_build_object(
    'branch', p_branch,
    'settings', v_branch,
    'state', v_state,
    'updatedAt', v_now
  );
end;
$$;

revoke all on function public.cc_update_branch_load_atomic(text,boolean,integer,boolean,integer) from public, anon, authenticated;
grant execute on function public.cc_update_branch_load_atomic(text,boolean,integer,boolean,integer) to service_role;

