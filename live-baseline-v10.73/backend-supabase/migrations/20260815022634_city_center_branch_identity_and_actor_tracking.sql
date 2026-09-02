-- Exported from the LIVE Supabase migration history.
-- Version: 20260815022634
-- Name: city_center_branch_identity_and_actor_tracking

create or replace function public.cc_preserve_branch_identity(p_old_name text,p_new_name text) returns uuid language plpgsql security definer set search_path=public,private,pg_catalog as $$
declare bid uuid;oldv text:=trim(coalesce(p_old_name,''));newv text:=trim(coalesce(p_new_name,''));
begin if oldv='' or newv='' then raise exception 'branch names are required';end if;bid:=private.cc_branch_id(oldv,false);if bid is null then bid:=private.cc_branch_id(oldv,true);end if;if exists(select 1 from public.cc_branches_core where lower(legacy_name)=lower(newv) and id<>bid) or exists(select 1 from public.cc_branch_aliases where lower(alias)=lower(newv) and branch_id<>bid) then raise exception 'new branch name belongs to another branch';end if;insert into public.cc_branch_aliases(alias,branch_id) values(oldv,bid) on conflict(alias) do update set branch_id=excluded.branch_id;insert into public.cc_branch_aliases(alias,branch_id) values(newv,bid) on conflict(alias) do update set branch_id=excluded.branch_id;update public.cc_branches_core set legacy_name=newv,name_en=case when name_en=oldv then newv else name_en end,active=true,updated_at=now() where id=bid;return bid;end $$;
revoke all on function public.cc_preserve_branch_identity(text,text) from public,anon,authenticated;grant execute on function public.cc_preserve_branch_identity(text,text) to service_role;

create or replace function public.cc_update_branch_load_atomic_v2(p_branch text,p_manual_busy boolean default null,p_delay_minutes integer default null,p_auto_busy boolean default null,p_max_active integer default null,p_actor_user_id uuid default null,p_actor_label text default null,p_actor_role text default null) returns jsonb language plpgsql security definer set search_path=public,pg_catalog as $$
declare v_state jsonb;v_branch jsonb;v_now timestamptz:=clock_timestamp();
begin
 if coalesce(trim(p_branch),'')='' then raise exception 'branch is required';end if;if p_delay_minutes is not null and(p_delay_minutes<0 or p_delay_minutes>180) then raise exception 'delay must be between 0 and 180 minutes';end if;if p_max_active is not null and(p_max_active<1 or p_max_active>99) then raise exception 'max active must be between 1 and 99';end if;
 select value into v_state from public.cc_live_state where key='cc6_branch_load' for update;if v_state is null or jsonb_typeof(v_state)<>'object' then v_state:='{}';end if;v_branch:=coalesce(v_state->p_branch,'{}');
 v_branch:=jsonb_build_object('manualBusy',coalesce(p_manual_busy,(v_branch->>'manualBusy')::boolean,false),'autoBusy',coalesce(p_auto_busy,(v_branch->>'autoBusy')::boolean,true),'maxActive',coalesce(p_max_active,nullif(v_branch->>'maxActive','')::integer,8),'delayMinutes',coalesce(p_delay_minutes,nullif(v_branch->>'delayMinutes','')::integer,0),'acceptingOrders',coalesce((v_branch->>'acceptingOrders')::boolean,true));v_state:=jsonb_set(v_state,array[p_branch],v_branch,true);
 update public.cc_live_state set value=v_state,updated_at=v_now,updated_by_user_id=p_actor_user_id,updated_by_label=p_actor_label,updated_by_role=p_actor_role where key='cc6_branch_load';if not found then insert into public.cc_live_state(key,value,updated_at,updated_by_user_id,updated_by_label,updated_by_role) values('cc6_branch_load',v_state,v_now,p_actor_user_id,p_actor_label,p_actor_role);end if;
 return jsonb_build_object('branch',p_branch,'settings',v_branch,'state',v_state,'updatedAt',v_now);
end $$;
revoke all on function public.cc_update_branch_load_atomic_v2(text,boolean,integer,boolean,integer,uuid,text,text) from public,anon,authenticated;grant execute on function public.cc_update_branch_load_atomic_v2(text,boolean,integer,boolean,integer,uuid,text,text) to service_role;

revoke all on function public.cc_guard_orders_monotonic() from public,anon,authenticated;

