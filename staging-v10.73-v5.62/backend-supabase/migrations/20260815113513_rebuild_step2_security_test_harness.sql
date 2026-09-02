-- Exported from the LIVE Supabase migration history.
-- Version: 20260815113513
-- Name: rebuild_step2_security_test_harness

drop function if exists private.cc_step2_queue_http_tests();
create function private.cc_step2_queue_http_tests()
returns table(test_label text, request_id bigint)
language plpgsql
security definer
set search_path='private','public','pg_catalog'
as $$
declare
  t_admin text; t_agent text; t_branch text; t_expired text; rid bigint;
  base text := 'https://YOUR_SUPABASE_PROJECT.supabase.co/functions/v1/';
begin
  select s.token into t_admin from private.cc_step2_http_test_secrets s where s.label='admin';
  select s.token into t_agent from private.cc_step2_http_test_secrets s where s.label='agent';
  select s.token into t_branch from private.cc_step2_http_test_secrets s where s.label='branch';
  select s.token into t_expired from private.cc_step2_http_test_secrets s where s.label='expired';
  truncate private.cc_step2_http_results;

  rid := net.http_get(url:=base||'city-center-live-api-v3/bootstrap', timeout_milliseconds:=8000); insert into private.cc_step2_http_results values('unauth_bootstrap',rid,now());
  rid := net.http_get(url:=base||'city-center-live-api-v3/bootstrap', headers:=jsonb_build_object('Authorization','Bearer definitely-invalid-token'), timeout_milliseconds:=8000); insert into private.cc_step2_http_results values('garbage_bootstrap',rid,now());
  rid := net.http_get(url:=base||'city-center-live-api-v3/bootstrap', headers:=jsonb_build_object('Authorization','Bearer '||t_expired), timeout_milliseconds:=8000); insert into private.cc_step2_http_results values('expired_bootstrap',rid,now());
  rid := net.http_get(url:=base||'city-center-live-api-v3/bootstrap', headers:=jsonb_build_object('Authorization','Bearer '||t_agent), timeout_milliseconds:=8000); insert into private.cc_step2_http_results values('agent_bootstrap',rid,now());
  rid := net.http_get(url:=base||'city-center-live-api-v3/bootstrap', headers:=jsonb_build_object('Authorization','Bearer '||t_branch), timeout_milliseconds:=8000); insert into private.cc_step2_http_results values('branch_bootstrap',rid,now());
  rid := net.http_get(url:=base||'city-center-live-api-v3/users', headers:=jsonb_build_object('Authorization','Bearer '||t_admin), timeout_milliseconds:=8000); insert into private.cc_step2_http_results values('admin_users',rid,now());
  rid := net.http_get(url:=base||'city-center-live-api-v3/users', headers:=jsonb_build_object('Authorization','Bearer '||t_agent), timeout_milliseconds:=8000); insert into private.cc_step2_http_results values('agent_users',rid,now());
  rid := net.http_get(url:=base||'city-center-live-api-v3/users', headers:=jsonb_build_object('Authorization','Bearer '||t_branch), timeout_milliseconds:=8000); insert into private.cc_step2_http_results values('branch_users',rid,now());
  rid := net.http_post(url:=base||'city-center-live-api-v3/branches', body:=jsonb_build_object('name','RC2-HACK-BRANCH'), headers:=jsonb_build_object('Authorization','Bearer '||t_branch,'Content-Type','application/json'), timeout_milliseconds:=8000); insert into private.cc_step2_http_results values('branch_create_branch',rid,now());
  rid := net.http_post(url:=base||'city-center-order-api/create', body:='{}'::jsonb, headers:=jsonb_build_object('Authorization','Bearer '||t_branch,'Content-Type','application/json'), timeout_milliseconds:=8000); insert into private.cc_step2_http_results values('branch_create_order',rid,now());
  rid := net.http_post(url:=base||'city-center-order-api/create', body:='{}'::jsonb, timeout_milliseconds:=8000); insert into private.cc_step2_http_results values('unauth_order',rid,now());
  rid := net.http_get(url:=base||'city-center-legacy-app-api/data?key=branches', timeout_milliseconds:=8000); insert into private.cc_step2_http_results values('unauth_legacy',rid,now());
  rid := net.http_get(url:=base||'city-center-customer-api/me', timeout_milliseconds:=8000); insert into private.cc_step2_http_results values('unauth_customer',rid,now());

  return query select r.label,r.request_id from private.cc_step2_http_results r order by r.request_id;
end $$;
revoke all on function private.cc_step2_queue_http_tests() from public, anon, authenticated;
grant execute on function private.cc_step2_queue_http_tests() to service_role;

