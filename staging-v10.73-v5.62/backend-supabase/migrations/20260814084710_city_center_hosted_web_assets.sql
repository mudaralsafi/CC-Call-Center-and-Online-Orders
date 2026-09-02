-- Exported from the LIVE Supabase migration history.
-- Version: 20260814084710
-- Name: city_center_hosted_web_assets

create table if not exists public.cc_web_assets (
  asset text not null,
  part integer not null,
  data text not null,
  updated_at timestamptz not null default now(),
  primary key (asset, part)
);
alter table public.cc_web_assets enable row level security;
revoke all on public.cc_web_assets from public, anon, authenticated;
grant select, insert, update, delete on public.cc_web_assets to service_role;


