-- Exported from the LIVE Supabase migration history.
-- Version: 20260815114048
-- Name: step2_session_revocation_probe

create or replace function private.cc_step2_queue_session_probe(p_action text)
returns bigint
language plpgsql
security definer
set search_path='private','public','pg_catalog'
as $$
declare t_agent text; rid bigint; base text := 'https://YOUR_SUPABASE_PROJECT.supabase.co/functions/v1/city-center-live-api-v3/';
begin
  select s.token into t_agent from private.cc_step2_http_test_secrets s where s.label='agent';
  if p_action='logout' then
    rid := net.http_post(url:=base||'logout',body:='{}'::jsonb,headers:=jsonb_build_object('Authorization','Bearer '||t_agent,'Content-Type','application/json'),timeout_milliseconds:=8000);
    insert into private.cc_step2_http_results values('session_logout',rid,now()) on conflict(label) do update set request_id=excluded.request_id,queued_at=excluded.queued_at;
  elsif p_action='reuse' then
    rid := net.http_get(url:=base||'bootstrap',headers:=jsonb_build_object('Authorization','Bearer '||t_agent),timeout_milliseconds:=8000);
    insert into private.cc_step2_http_results values('session_reuse_after_logout',rid,now()) on conflict(label) do update set request_id=excluded.request_id,queued_at=excluded.queued_at;
  else
    raise exception 'invalid action';
  end if;
  return rid;
end $$;
revoke all on function private.cc_step2_queue_session_probe(text) from public,anon,authenticated;
grant execute on function private.cc_step2_queue_session_probe(text) to service_role;

