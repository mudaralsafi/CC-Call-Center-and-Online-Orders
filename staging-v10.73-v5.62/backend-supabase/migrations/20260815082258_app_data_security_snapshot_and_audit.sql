-- Exported from the LIVE Supabase migration history.
-- Version: 20260815082258
-- Name: app_data_security_snapshot_and_audit

create table if not exists private.app_data_security_snapshot (
  snapshot_id bigint generated always as identity primary key,
  captured_at timestamptz not null default now(),
  reason text not null,
  data jsonb not null
);

revoke all on private.app_data_security_snapshot from anon, authenticated;

insert into private.app_data_security_snapshot(reason,data)
select 'pre-security-hardening', coalesce(jsonb_object_agg(key,value),'{}'::jsonb)
from public.app_data;

create table if not exists private.app_data_change_audit (
  id bigint generated always as identity primary key,
  changed_at timestamptz not null default now(),
  operation text not null,
  data_key text,
  db_role text not null default current_user,
  old_hash text,
  new_hash text,
  request_meta jsonb not null default '{}'::jsonb
);

revoke all on private.app_data_change_audit from anon, authenticated;

create or replace function private.audit_app_data_change()
returns trigger
language plpgsql
security definer
set search_path = private, public, pg_catalog
as $$
declare
  v_headers jsonb := '{}'::jsonb;
begin
  begin
    v_headers := coalesce(current_setting('request.headers', true)::jsonb, '{}'::jsonb);
  exception when others then
    v_headers := '{}'::jsonb;
  end;

  insert into private.app_data_change_audit(operation,data_key,db_role,old_hash,new_hash,request_meta)
  values(
    tg_op,
    coalesce(new.key, old.key),
    current_user,
    case when tg_op in ('UPDATE','DELETE') then encode(digest(coalesce(old.value::text,''),'sha256'),'hex') end,
    case when tg_op in ('INSERT','UPDATE') then encode(digest(coalesce(new.value::text,''),'sha256'),'hex') end,
    jsonb_build_object(
      'origin', v_headers->>'origin',
      'referer', v_headers->>'referer',
      'user-agent', v_headers->>'user-agent'
    )
  );

  return coalesce(new,old);
end;
$$;

revoke all on function private.audit_app_data_change() from public, anon, authenticated;

drop trigger if exists app_data_change_audit_trg on public.app_data;
create trigger app_data_change_audit_trg
after insert or update or delete on public.app_data
for each row execute function private.audit_app_data_change();

