-- Exported from the LIVE Supabase migration history.
-- Version: 20260815173727
-- Name: add_android_cloud_ui_config_rpc

create or replace function public.cc_set_android_ui_config(p_config jsonb, p_note text default '')
returns table(version bigint, config jsonb, note text, created_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare v_new public.cc_android_ui_config_versions%rowtype;
begin
  if p_config is null or jsonb_typeof(p_config) <> 'object' then
    raise exception 'config must be a JSON object';
  end if;
  update public.cc_android_ui_config_versions set is_active = false where is_active = true;
  insert into public.cc_android_ui_config_versions(config, note, is_active)
  values (p_config, coalesce(p_note,''), true)
  returning * into v_new;
  return query select v_new.version, v_new.config, v_new.note, v_new.created_at;
end;
$$;

create or replace function public.cc_activate_android_ui_config_version(p_version bigint)
returns table(version bigint, config jsonb, note text, created_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare v_row public.cc_android_ui_config_versions%rowtype;
begin
  select * into v_row from public.cc_android_ui_config_versions where cc_android_ui_config_versions.version = p_version;
  if not found then raise exception 'UI config version not found'; end if;
  update public.cc_android_ui_config_versions set is_active = false where is_active = true;
  update public.cc_android_ui_config_versions set is_active = true where cc_android_ui_config_versions.version = p_version
  returning * into v_row;
  return query select v_row.version, v_row.config, v_row.note, v_row.created_at;
end;
$$;

revoke all on function public.cc_set_android_ui_config(jsonb,text) from public, anon, authenticated;
revoke all on function public.cc_activate_android_ui_config_version(bigint) from public, anon, authenticated;
grant execute on function public.cc_set_android_ui_config(jsonb,text) to service_role;
grant execute on function public.cc_activate_android_ui_config_version(bigint) to service_role;

