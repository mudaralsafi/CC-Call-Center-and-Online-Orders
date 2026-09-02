-- Exported from the LIVE Supabase migration history.
-- Version: 20260814153430
-- Name: city_center_call_companion

create table if not exists public.cc_call_pair_codes (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique,
  user_id uuid not null references public.cc_users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  consumed_at timestamptz
);

create table if not exists public.cc_call_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.cc_users(id) on delete cascade,
  device_token_hash text not null unique,
  device_name text not null,
  platform text not null default 'android',
  app_version text,
  active boolean not null default true,
  paired_at timestamptz not null default now(),
  last_seen_at timestamptz,
  last_event_at timestamptz
);

create table if not exists public.cc_call_events (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null references public.cc_call_devices(id) on delete cascade,
  user_id uuid not null references public.cc_users(id) on delete cascade,
  phone_number text not null,
  normalized_phone text not null,
  direction text not null default 'incoming',
  occurred_at timestamptz not null,
  received_at timestamptz not null default now(),
  acknowledged_at timestamptz
);

create index if not exists cc_call_pair_codes_user_idx on public.cc_call_pair_codes(user_id);
create index if not exists cc_call_pair_codes_expiry_idx on public.cc_call_pair_codes(expires_at);
create index if not exists cc_call_devices_user_idx on public.cc_call_devices(user_id);
create index if not exists cc_call_events_user_received_idx on public.cc_call_events(user_id, received_at desc);
create index if not exists cc_call_events_device_idx on public.cc_call_events(device_id);

alter table public.cc_call_pair_codes enable row level security;
alter table public.cc_call_devices enable row level security;
alter table public.cc_call_events enable row level security;

revoke all on public.cc_call_pair_codes from anon, authenticated;
revoke all on public.cc_call_devices from anon, authenticated;
revoke all on public.cc_call_events from anon, authenticated;


