-- Exported from the LIVE Supabase migration history.
-- Version: 20260815113319
-- Name: cleanup_expired_internal_sessions_step2

create or replace function private.cc_cleanup_expired_sessions()
returns integer
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare v_count integer;
begin
  delete from public.cc_sessions where expires_at <= now();
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function private.cc_cleanup_expired_sessions() from public, anon, authenticated;
grant execute on function private.cc_cleanup_expired_sessions() to service_role;
select private.cc_cleanup_expired_sessions();

