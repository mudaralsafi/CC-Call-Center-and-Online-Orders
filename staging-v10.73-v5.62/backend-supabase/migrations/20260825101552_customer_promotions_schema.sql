-- Exported from the LIVE Supabase migration history.
-- Version: 20260825101552
-- Name: customer_promotions_schema

-- Add the customer promotions schema without copying environment-specific data.
-- LIVE starts with an empty table; promotions must be created explicitly in LIVE.

create table if not exists public.cc_customer_promotions (
  id uuid primary key default gen_random_uuid(),
  code text unique,
  title_en text not null,
  title_ar text,
  description_en text not null default '',
  description_ar text,
  terms_en text not null default '',
  terms_ar text,
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_value numeric not null check (discount_value >= 0),
  max_discount numeric check (max_discount is null or max_discount >= 0),
  min_order numeric not null default 0 check (min_order >= 0),
  first_order_only boolean not null default false,
  service_type text not null default 'all' check (service_type in ('all', 'delivery', 'pickup')),
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean not null default true,
  sort_order integer not null default 0,
  image_url text,
  banner_style jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists cc_customer_promotions_active_idx
  on public.cc_customer_promotions (active, starts_at, ends_at, sort_order);

alter table public.cc_customer_promotions enable row level security;

revoke all on table public.cc_customer_promotions from public, anon, authenticated;
grant all on table public.cc_customer_promotions to service_role;



