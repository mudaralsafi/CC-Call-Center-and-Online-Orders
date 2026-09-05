-- STAGING Customer Web presentation settings.
-- The customer-facing copy and appearance remain isolated from Call Center data.

create table if not exists public.cc_customer_web_theme (
  channel_code text primary key references public.cc_sales_channels(code) on delete cascade,
  copy_ar jsonb not null default '{}'::jsonb,
  copy_en jsonb not null default '{}'::jsonb,
  typography jsonb not null default '{}'::jsonb,
  colors jsonb not null default '{}'::jsonb,
  assets jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint cc_customer_web_theme_copy_ar_object check (jsonb_typeof(copy_ar) = 'object'),
  constraint cc_customer_web_theme_copy_en_object check (jsonb_typeof(copy_en) = 'object'),
  constraint cc_customer_web_theme_typography_object check (jsonb_typeof(typography) = 'object'),
  constraint cc_customer_web_theme_colors_object check (jsonb_typeof(colors) = 'object'),
  constraint cc_customer_web_theme_assets_object check (jsonb_typeof(assets) = 'object')
);

alter table public.cc_customer_web_theme enable row level security;
revoke all on table public.cc_customer_web_theme from public, anon, authenticated;

insert into public.cc_customer_web_theme (channel_code)
values ('customer_web')
on conflict (channel_code) do nothing;

comment on table public.cc_customer_web_theme is
  'Admin-managed Customer Web text, typography, colors, logos, and icon artwork.';

