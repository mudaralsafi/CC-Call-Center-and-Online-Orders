-- Exported from the LIVE Supabase migration history.
-- Version: 20260815082539
-- Name: legacy_app_secure_auth_compatibility

create table if not exists private.legacy_app_users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password_hash text not null,
  role text not null,
  branches jsonb not null default '[]'::jsonb,
  first_name text not null default '',
  last_name text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists private.legacy_app_sessions (
  token_hash text primary key,
  user_id uuid not null references private.legacy_app_users(id) on delete cascade,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index if not exists legacy_app_sessions_user_idx on private.legacy_app_sessions(user_id);
create index if not exists legacy_app_sessions_expiry_idx on private.legacy_app_sessions(expires_at);

revoke all on private.legacy_app_users from public, anon, authenticated;
revoke all on private.legacy_app_sessions from public, anon, authenticated;

do $$
declare
  a jsonb;
  uname text;
begin
  for a in
    select elem from public.app_data, lateral jsonb_array_elements(value) elem where key='accounts'
  loop
    uname := lower(trim(coalesce(a->>'username','')));
    if uname = '' or coalesce(a->>'password','') = '' then
      continue;
    end if;

    insert into private.legacy_app_users(username,password_hash,role,branches,first_name,last_name,active,updated_at)
    values(
      uname,
      extensions.crypt(a->>'password', extensions.gen_salt('bf', 12)),
      coalesce(a->>'role','staff'),
      case when jsonb_typeof(a->'branches')='array' then a->'branches' else '[]'::jsonb end,
      coalesce(a->>'firstName',''),
      coalesce(a->>'lastName',''),
      true,
      now()
    )
    on conflict (username) do update set
      password_hash = excluded.password_hash,
      role = excluded.role,
      branches = excluded.branches,
      first_name = excluded.first_name,
      last_name = excluded.last_name,
      active = true,
      updated_at = now();
  end loop;
end $$;

create or replace function private.legacy_verify_password(p_username text, p_password text)
returns table(user_id uuid, username text, role text, branches jsonb, first_name text, last_name text)
language sql
security definer
set search_path = private, extensions, pg_catalog
as $$
  select u.id, u.username, u.role, u.branches, u.first_name, u.last_name
  from private.legacy_app_users u
  where u.username = lower(trim(p_username))
    and u.active
    and extensions.crypt(p_password, u.password_hash) = u.password_hash
  limit 1;
$$;

create or replace function private.legacy_create_session(p_user_id uuid, p_token_hash text, p_hours integer default 12)
returns timestamptz
language plpgsql
security definer
set search_path = private, pg_catalog
as $$
declare v_exp timestamptz;
begin
  if p_hours < 1 or p_hours > 168 then raise exception 'invalid session duration'; end if;
  v_exp := now() + make_interval(hours => p_hours);
  delete from private.legacy_app_sessions where expires_at <= now();
  insert into private.legacy_app_sessions(token_hash,user_id,expires_at) values(p_token_hash,p_user_id,v_exp);
  return v_exp;
end $$;

create or replace function private.legacy_session_user(p_token_hash text)
returns table(user_id uuid, username text, role text, branches jsonb, first_name text, last_name text, expires_at timestamptz)
language plpgsql
security definer
set search_path = private, pg_catalog
as $$
begin
  update private.legacy_app_sessions s set last_seen_at=now()
  where s.token_hash=p_token_hash and s.expires_at>now();
  return query
  select u.id,u.username,u.role,u.branches,u.first_name,u.last_name,s.expires_at
  from private.legacy_app_sessions s
  join private.legacy_app_users u on u.id=s.user_id
  where s.token_hash=p_token_hash and s.expires_at>now() and u.active
  limit 1;
end $$;

create or replace function private.legacy_delete_session(p_token_hash text)
returns void
language sql
security definer
set search_path = private, pg_catalog
as $$ delete from private.legacy_app_sessions where token_hash=p_token_hash; $$;

revoke all on function private.legacy_verify_password(text,text) from public,anon,authenticated;
revoke all on function private.legacy_create_session(uuid,text,integer) from public,anon,authenticated;
revoke all on function private.legacy_session_user(text) from public,anon,authenticated;
revoke all on function private.legacy_delete_session(text) from public,anon,authenticated;
grant execute on function private.legacy_verify_password(text,text) to service_role;
grant execute on function private.legacy_create_session(uuid,text,integer) to service_role;
grant execute on function private.legacy_session_user(text) to service_role;
grant execute on function private.legacy_delete_session(text) to service_role;

