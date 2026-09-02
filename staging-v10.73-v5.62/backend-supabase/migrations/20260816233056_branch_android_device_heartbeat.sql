-- Exported from the LIVE Supabase migration history.
-- Version: 20260816233056
-- Name: branch_android_device_heartbeat

create table if not exists public.cc_branch_device_heartbeats (
  branch text primary key,
  device_id text not null,
  app_version text,
  user_id uuid,
  last_seen_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp()
);

alter table public.cc_branch_device_heartbeats enable row level security;
revoke all on table public.cc_branch_device_heartbeats from public, anon, authenticated;
grant select, insert, update, delete on table public.cc_branch_device_heartbeats to service_role;

create index if not exists cc_branch_device_heartbeats_last_seen_idx
  on public.cc_branch_device_heartbeats(last_seen_at desc);


