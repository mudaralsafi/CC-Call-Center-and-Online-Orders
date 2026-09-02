-- Exported from the LIVE Supabase migration history.
-- Version: 20260815022821
-- Name: city_center_legacy_actor_and_rename_bridge

create or replace function private.cc_sync_audit_metadata(p_value jsonb) returns void language plpgsql security definer set search_path=public,private,pg_catalog as $$
declare e jsonb;act text;detail text;actor text;actor_clean text;ts timestamptz;branch_name text;v_sku text;bid uuid;iid uuid;uid uuid;m text[];
begin
 if jsonb_typeof(p_value)<>'array' or jsonb_array_length(p_value)=0 then return;end if;e:=p_value->0;act:=coalesce(e->>'action','');if act<>'Availability changed' then return;end if;detail:=coalesce(e->>'detail','');actor:=coalesce(e->>'user','');m:=regexp_match(detail,'^(.*) (CC-[A-Za-z0-9_-]+) (available|sold out)$');if m is null then return;end if;branch_name:=m[1];v_sku:=m[2];bid:=private.cc_branch_id(branch_name,false);select id into iid from public.cc_menu_items_core where sku=v_sku;if bid is null or iid is null then return;end if;ts:=private.cc_safe_timestamptz(e->>'time');actor_clean:=regexp_replace(actor,'\s*\([^)]*\)\s*$','','g');select id into uid from public.cc_users where full_name=actor_clean or username=actor_clean order by case when full_name=actor_clean then 0 else 1 end limit 1;update public.cc_branch_item_availability_core set changed_at=coalesce(ts,changed_at),changed_by_user_id=coalesce(uid,changed_by_user_id),changed_by_label=case when actor<>'' then actor else changed_by_label end where branch_id=bid and item_id=iid;
end $$;

create or replace function public.cc_sync_core_from_live_state() returns trigger language plpgsql security definer set search_path=public,private,pg_catalog as $$
declare removed text;added text;removed_count int;added_count int;
begin
 if new.key='cc6_branches' then perform private.cc_sync_branches(new.value,new.updated_at);
 elsif new.key='cc6_branch_load' then
  if tg_op='UPDATE' and jsonb_typeof(old.value)='object' and jsonb_typeof(new.value)='object' then
   select count(*),min(k) into removed_count,removed from jsonb_object_keys(old.value) k where not(new.value?k);select count(*),min(k) into added_count,added from jsonb_object_keys(new.value) k where not(old.value?k);
   if removed_count=1 and added_count=1 and removed<>added then perform public.cc_preserve_branch_identity(removed,added);end if;
  end if;
  perform private.cc_sync_branch_load(new.value,new.updated_at,new.updated_by_user_id,new.updated_by_label);
 elsif new.key='cc6_hours' then perform private.cc_sync_hours(new.value,new.updated_at);
 elsif new.key='cc6_customers' then perform private.cc_sync_customers(new.value,new.updated_at);
 elsif new.key='cc76_categories' then perform private.cc_sync_categories(new.value,new.updated_at);
 elsif new.key='cc74_menu' then perform private.cc_sync_menu(new.value,new.updated_at);
 elsif new.key='cc6_layout' then perform private.cc_sync_layout(new.value,new.updated_at);
 elsif new.key='cc74_item_mods' then perform private.cc_sync_modifiers(new.value,new.updated_at);
 elsif new.key='cc6_avail' then perform private.cc_sync_availability(new.value,new.updated_at,new.updated_by_user_id,new.updated_by_label);
 elsif new.key='cc6_area_routes' then perform private.cc_sync_routes(new.value,new.updated_at);
 elsif new.key='cc6_orders' then perform private.cc_sync_orders(new.value,new.updated_at);
 elsif new.key='cc6_audit' then perform private.cc_sync_audit_metadata(new.value);
 end if;return new;
end $$;
revoke all on function private.cc_sync_audit_metadata(jsonb),public.cc_sync_core_from_live_state() from public,anon,authenticated;

