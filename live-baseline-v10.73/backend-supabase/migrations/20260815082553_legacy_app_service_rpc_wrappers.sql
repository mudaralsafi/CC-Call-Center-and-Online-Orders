-- Exported from the LIVE Supabase migration history.
-- Version: 20260815082553
-- Name: legacy_app_service_rpc_wrappers

create or replace function public.cc_legacy_verify_password(p_username text, p_password text)
returns table(user_id uuid, username text, role text, branches jsonb, first_name text, last_name text)
language sql
security definer
set search_path = private, public, pg_catalog
as $$ select * from private.legacy_verify_password(p_username,p_password); $$;

create or replace function public.cc_legacy_create_session(p_user_id uuid, p_token_hash text, p_hours integer default 12)
returns timestamptz
language sql
security definer
set search_path = private, public, pg_catalog
as $$ select private.legacy_create_session(p_user_id,p_token_hash,p_hours); $$;

create or replace function public.cc_legacy_session_user(p_token_hash text)
returns table(user_id uuid, username text, role text, branches jsonb, first_name text, last_name text, expires_at timestamptz)
language sql
security definer
set search_path = private, public, pg_catalog
as $$ select * from private.legacy_session_user(p_token_hash); $$;

create or replace function public.cc_legacy_delete_session(p_token_hash text)
returns void
language sql
security definer
set search_path = private, public, pg_catalog
as $$ select private.legacy_delete_session(p_token_hash); $$;

revoke all on function public.cc_legacy_verify_password(text,text) from public,anon,authenticated;
revoke all on function public.cc_legacy_create_session(uuid,text,integer) from public,anon,authenticated;
revoke all on function public.cc_legacy_session_user(text) from public,anon,authenticated;
revoke all on function public.cc_legacy_delete_session(text) from public,anon,authenticated;
grant execute on function public.cc_legacy_verify_password(text,text) to service_role;
grant execute on function public.cc_legacy_create_session(uuid,text,integer) to service_role;
grant execute on function public.cc_legacy_session_user(text) to service_role;
grant execute on function public.cc_legacy_delete_session(text) to service_role;

