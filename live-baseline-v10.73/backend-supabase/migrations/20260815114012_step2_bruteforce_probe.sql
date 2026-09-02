-- Exported from the LIVE Supabase migration history.
-- Version: 20260815114012
-- Name: step2_bruteforce_probe

create table if not exists private.cc_step2_rate_limit_baseline(scope_key text primary key);
truncate private.cc_step2_rate_limit_baseline;
insert into private.cc_step2_rate_limit_baseline(scope_key) select scope_key from public.cc_login_rate_limits;
revoke all on private.cc_step2_rate_limit_baseline from public,anon,authenticated;

create or replace function private.cc_step2_queue_bruteforce_probe()
returns table(test_label text, request_id bigint)
language plpgsql
security definer
set search_path='private','public','pg_catalog'
as $$
declare i int; rid bigint; base text := 'https://YOUR_SUPABASE_PROJECT.supabase.co/functions/v1/city-center-live-api-v3/login';
begin
  for i in 1..12 loop
    rid := net.http_post(url:=base,body:=jsonb_build_object('username','rc2-no-such-user','password','definitely-wrong-password'),timeout_milliseconds:=8000);
    insert into private.cc_step2_http_results values('bruteforce_'||lpad(i::text,2,'0'),rid,now()) on conflict(label) do update set request_id=excluded.request_id,queued_at=excluded.queued_at;
  end loop;
  return query select r.label,r.request_id from private.cc_step2_http_results r where r.label like 'bruteforce_%' order by r.label;
end $$;
revoke all on function private.cc_step2_queue_bruteforce_probe() from public,anon,authenticated;
grant execute on function private.cc_step2_queue_bruteforce_probe() to service_role;

