-- Exported from the LIVE Supabase migration history.
-- Version: 20260815113916
-- Name: step2_role_permission_probes

create or replace function private.cc_step2_queue_role_probes()
returns table(test_label text, request_id bigint)
language plpgsql
security definer
set search_path='private','public','pg_catalog'
as $$
declare
  t_agent text; t_branch text; rid bigint;
  base text := 'https://YOUR_SUPABASE_PROJECT.supabase.co/functions/v1/';
begin
  select s.token into t_agent from private.cc_step2_http_test_secrets s where s.label='agent';
  select s.token into t_branch from private.cc_step2_http_test_secrets s where s.label='branch';

  rid := net.http_post(url:=base||'city-center-branch-ops-api',body:=jsonb_build_object('branch','Harithiya','manualBusy',false),timeout_milliseconds:=8000);
  insert into private.cc_step2_http_results values('unauth_branch_ops',rid,now()) on conflict(label) do update set request_id=excluded.request_id,queued_at=excluded.queued_at;
  rid := net.http_post(url:=base||'city-center-branch-ops-api',body:=jsonb_build_object('branch','Harithiya','manualBusy',false),headers:=jsonb_build_object('Authorization','Bearer '||t_agent,'Content-Type','application/json'),timeout_milliseconds:=8000);
  insert into private.cc_step2_http_results values('agent_branch_ops',rid,now()) on conflict(label) do update set request_id=excluded.request_id,queued_at=excluded.queued_at;
  rid := net.http_post(url:=base||'city-center-branch-ops-api',body:=jsonb_build_object('branch','Baghdad Mall','manualBusy',false),headers:=jsonb_build_object('Authorization','Bearer '||t_branch,'Content-Type','application/json'),timeout_milliseconds:=8000);
  insert into private.cc_step2_http_results values('branch_other_branch_ops',rid,now()) on conflict(label) do update set request_id=excluded.request_id,queued_at=excluded.queued_at;
  rid := net.http_post(url:=base||'city-center-branch-ops-api',body:=jsonb_build_object('branch','Harithiya','autoBusy',true),headers:=jsonb_build_object('Authorization','Bearer '||t_branch,'Content-Type','application/json'),timeout_milliseconds:=8000);
  insert into private.cc_step2_http_results values('branch_forbidden_auto_busy',rid,now()) on conflict(label) do update set request_id=excluded.request_id,queued_at=excluded.queued_at;
  rid := net.http_post(url:=base||'city-center-user-delete',body:=jsonb_build_object('id','00000000-0000-0000-0000-000000000000'),timeout_milliseconds:=8000);
  insert into private.cc_step2_http_results values('unauth_user_delete',rid,now()) on conflict(label) do update set request_id=excluded.request_id,queued_at=excluded.queued_at;
  rid := net.http_post(url:=base||'city-center-user-delete',body:=jsonb_build_object('id','00000000-0000-0000-0000-000000000000'),headers:=jsonb_build_object('Authorization','Bearer '||t_agent,'Content-Type','application/json'),timeout_milliseconds:=8000);
  insert into private.cc_step2_http_results values('agent_user_delete',rid,now()) on conflict(label) do update set request_id=excluded.request_id,queued_at=excluded.queued_at;
  rid := net.http_post(url:=base||'city-center-user-delete',body:=jsonb_build_object('id','00000000-0000-0000-0000-000000000000'),headers:=jsonb_build_object('Authorization','Bearer '||t_branch,'Content-Type','application/json'),timeout_milliseconds:=8000);
  insert into private.cc_step2_http_results values('branch_user_delete',rid,now()) on conflict(label) do update set request_id=excluded.request_id,queued_at=excluded.queued_at;
  return query select r.label,r.request_id from private.cc_step2_http_results r where r.label in ('unauth_branch_ops','agent_branch_ops','branch_other_branch_ops','branch_forbidden_auto_busy','unauth_user_delete','agent_user_delete','branch_user_delete') order by r.request_id;
end $$;
revoke all on function private.cc_step2_queue_role_probes() from public,anon,authenticated;
grant execute on function private.cc_step2_queue_role_probes() to service_role;

