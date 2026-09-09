-- Additive, Staging-first storage for the approved customer-site design configuration.
-- Business data (menu, prices, availability, routing) remains in its normalized tables.
alter table public.cc_customer_web_theme
  add column if not exists published_config jsonb,
  add column if not exists draft_config jsonb,
  add column if not exists published_at timestamptz,
  add column if not exists draft_updated_at timestamptz;

comment on column public.cc_customer_web_theme.published_config is
  'Published customer presentation configuration; normalized menu/routing data overrides it at read time.';
comment on column public.cc_customer_web_theme.draft_config is
  'Unpublished customer presentation configuration edited by administrators.';

alter table public.cc_customer_web_theme enable row level security;
revoke all on table public.cc_customer_web_theme from public, anon, authenticated;
grant select, insert, update on table public.cc_customer_web_theme to service_role;
