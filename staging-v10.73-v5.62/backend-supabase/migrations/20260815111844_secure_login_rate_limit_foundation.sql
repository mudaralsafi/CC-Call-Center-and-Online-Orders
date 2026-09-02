-- Exported from the LIVE Supabase migration history.
-- Version: 20260815111844
-- Name: secure_login_rate_limit_foundation

create table if not exists public.cc_login_rate_limits (
  scope_key text primary key,
  attempts integer not null default 0 check (attempts >= 0),
  window_started_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp()
);

alter table public.cc_login_rate_limits enable row level security;
revoke all on table public.cc_login_rate_limits from public, anon, authenticated;
grant select, insert, update, delete on table public.cc_login_rate_limits to service_role;

create or replace function public.cc_login_attempt_allow(
  p_ip_hash text,
  p_user_hash text,
  p_pair_hash text
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_window interval := interval '10 minutes';
  v_ip_attempts integer;
  v_user_attempts integer;
  v_pair_attempts integer;
  v_ip_start timestamptz;
  v_user_start timestamptz;
  v_pair_start timestamptz;
  v_allowed boolean;
  v_retry integer := 0;
begin
  if coalesce(length(p_ip_hash),0) < 32
     or coalesce(length(p_user_hash),0) < 32
     or coalesce(length(p_pair_hash),0) < 32 then
    raise exception 'invalid rate-limit key';
  end if;

  delete from public.cc_login_rate_limits
   where updated_at < v_now - interval '1 day';

  insert into public.cc_login_rate_limits as t(scope_key,attempts,window_started_at,updated_at)
  values ('pair:'||p_pair_hash,1,v_now,v_now)
  on conflict(scope_key) do update set
    attempts = case when t.window_started_at < v_now-v_window then 1 else t.attempts+1 end,
    window_started_at = case when t.window_started_at < v_now-v_window then v_now else t.window_started_at end,
    updated_at = v_now
  returning attempts, window_started_at into v_pair_attempts, v_pair_start;

  insert into public.cc_login_rate_limits as t(scope_key,attempts,window_started_at,updated_at)
  values ('user:'||p_user_hash,1,v_now,v_now)
  on conflict(scope_key) do update set
    attempts = case when t.window_started_at < v_now-v_window then 1 else t.attempts+1 end,
    window_started_at = case when t.window_started_at < v_now-v_window then v_now else t.window_started_at end,
    updated_at = v_now
  returning attempts, window_started_at into v_user_attempts, v_user_start;

  insert into public.cc_login_rate_limits as t(scope_key,attempts,window_started_at,updated_at)
  values ('ip:'||p_ip_hash,1,v_now,v_now)
  on conflict(scope_key) do update set
    attempts = case when t.window_started_at < v_now-v_window then 1 else t.attempts+1 end,
    window_started_at = case when t.window_started_at < v_now-v_window then v_now else t.window_started_at end,
    updated_at = v_now
  returning attempts, window_started_at into v_ip_attempts, v_ip_start;

  v_allowed := v_pair_attempts <= 10 and v_user_attempts <= 30 and v_ip_attempts <= 60;

  if not v_allowed then
    if v_pair_attempts > 10 then v_retry := greatest(v_retry, ceil(extract(epoch from (v_pair_start+v_window-v_now)))::int); end if;
    if v_user_attempts > 30 then v_retry := greatest(v_retry, ceil(extract(epoch from (v_user_start+v_window-v_now)))::int); end if;
    if v_ip_attempts > 60 then v_retry := greatest(v_retry, ceil(extract(epoch from (v_ip_start+v_window-v_now)))::int); end if;
  end if;

  return jsonb_build_object(
    'allowed',v_allowed,
    'retry_after_seconds',greatest(v_retry,0),
    'pair_attempts',v_pair_attempts,
    'user_attempts',v_user_attempts,
    'ip_attempts',v_ip_attempts
  );
end;
$$;

revoke all on function public.cc_login_attempt_allow(text,text,text) from public, anon, authenticated;
grant execute on function public.cc_login_attempt_allow(text,text,text) to service_role;

