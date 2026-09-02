-- Independent Customer Web sales-channel configuration.
-- This migration is additive: existing call-center tables and synchronization keys
-- remain unchanged. The customer_web channel is seeded once from the current
-- normalized Staging configuration and is independent after that point.

begin;

create table if not exists public.cc_sales_channels (
  code text primary key,
  name_en text not null,
  name_ar text,
  active boolean not null default true,
  currency text not null default 'IQD',
  services text[] not null default array['delivery','pickup']::text[],
  payment_methods text[] not null default array['cash']::text[],
  default_min_order numeric not null default 0,
  allow_scheduled_orders boolean not null default true,
  inherit_physical_item_availability boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cc_sales_channels_code_format check (code ~ '^[a-z][a-z0-9_]{2,39}$'),
  constraint cc_sales_channels_currency_format check (currency ~ '^[A-Z]{3}$'),
  constraint cc_sales_channels_min_order_nonnegative check (default_min_order >= 0)
);

create table if not exists public.cc_channel_delivery_providers (
  channel_code text not null references public.cc_sales_channels(code) on delete cascade,
  id uuid not null default gen_random_uuid(),
  code text not null,
  name_en text not null,
  name_ar text,
  provider_type text not null default 'in_house',
  active boolean not null default true,
  eta_buffer_minutes integer not null default 0,
  contact_label text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (channel_code, id),
  unique (channel_code, code),
  constraint cc_channel_delivery_providers_code_format check (code ~ '^[a-z][a-z0-9_]{1,39}$'),
  constraint cc_channel_delivery_providers_type_check check (provider_type in ('in_house','third_party','pickup')),
  constraint cc_channel_delivery_providers_eta_check check (eta_buffer_minutes between 0 and 1440)
);

create table if not exists public.cc_channel_menu_categories (
  channel_code text not null references public.cc_sales_channels(code) on delete cascade,
  id uuid not null default gen_random_uuid(),
  source_category_id uuid references public.cc_menu_categories_core(id) on delete set null,
  code text,
  legacy_name text not null,
  name_en text not null,
  name_ar text,
  description_en text,
  description_ar text,
  image_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (channel_code, id),
  unique (channel_code, legacy_name)
);

create table if not exists public.cc_channel_menu_items (
  channel_code text not null references public.cc_sales_channels(code) on delete cascade,
  id uuid not null default gen_random_uuid(),
  source_item_id uuid references public.cc_menu_items_core(id) on delete set null,
  sku text not null,
  category_id uuid,
  name_en text not null,
  name_ar text,
  description_en text,
  description_ar text,
  price numeric not null default 0,
  image_url text,
  allow_item_notes boolean not null default true,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (channel_code, id),
  unique (channel_code, sku),
  foreign key (channel_code, category_id)
    references public.cc_channel_menu_categories(channel_code, id) on delete set null,
  constraint cc_channel_menu_items_price_nonnegative check (price >= 0),
  constraint cc_channel_menu_items_sku_nonblank check (btrim(sku) <> '')
);

create table if not exists public.cc_channel_modifier_groups (
  channel_code text not null references public.cc_sales_channels(code) on delete cascade,
  id uuid not null default gen_random_uuid(),
  source_group_id uuid references public.cc_menu_modifier_groups_core(id) on delete set null,
  item_id uuid not null,
  sort_order integer not null default 0,
  name_en text not null,
  name_ar text,
  selection_type text not null default 'multi',
  required boolean not null default false,
  min_select integer not null default 0,
  max_select integer not null default 99,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (channel_code, id),
  foreign key (channel_code, item_id)
    references public.cc_channel_menu_items(channel_code, id) on delete cascade,
  constraint cc_channel_modifier_groups_selection_check check (selection_type in ('single','multi')),
  constraint cc_channel_modifier_groups_range_check check (min_select >= 0 and max_select >= min_select)
);

create table if not exists public.cc_channel_modifier_options (
  channel_code text not null references public.cc_sales_channels(code) on delete cascade,
  id uuid not null default gen_random_uuid(),
  source_option_id uuid references public.cc_menu_modifier_options_core(id) on delete set null,
  group_id uuid not null,
  sort_order integer not null default 0,
  name_en text not null,
  name_ar text,
  price_delta numeric not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (channel_code, id),
  foreign key (channel_code, group_id)
    references public.cc_channel_modifier_groups(channel_code, id) on delete cascade
);

create table if not exists public.cc_channel_branches (
  channel_code text not null references public.cc_sales_channels(code) on delete cascade,
  branch_id uuid not null references public.cc_branches_core(id) on delete cascade,
  provider_id uuid,
  active boolean not null default true,
  delivery_enabled boolean not null default true,
  pickup_enabled boolean not null default true,
  accepting_orders boolean not null default true,
  pickup_eta_minutes integer not null default 30,
  extra_delay_minutes integer not null default 0,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (channel_code, branch_id),
  foreign key (channel_code, provider_id)
    references public.cc_channel_delivery_providers(channel_code, id) on delete set null,
  constraint cc_channel_branches_pickup_eta_check check (pickup_eta_minutes between 1 and 1440),
  constraint cc_channel_branches_extra_delay_check check (extra_delay_minutes between 0 and 1440)
);

create table if not exists public.cc_channel_branch_hours (
  channel_code text not null,
  branch_id uuid not null,
  day_of_week smallint not null,
  enabled boolean not null default true,
  open_time time not null default '00:00',
  close_time time not null default '23:59',
  updated_at timestamptz not null default now(),
  primary key (channel_code, branch_id, day_of_week),
  foreign key (channel_code, branch_id)
    references public.cc_channel_branches(channel_code, branch_id) on delete cascade,
  constraint cc_channel_branch_hours_day_check check (day_of_week between 0 and 6)
);

create table if not exists public.cc_channel_delivery_areas (
  channel_code text not null references public.cc_sales_channels(code) on delete cascade,
  id uuid not null default gen_random_uuid(),
  source_route_id uuid references public.cc_area_routes_core(id) on delete set null,
  city text not null default 'Baghdad',
  area text not null,
  normalized_area text not null,
  primary_branch_id uuid not null,
  provider_id uuid,
  delivery_fee numeric not null default 0,
  base_eta_minutes integer not null default 45,
  minimum_order numeric not null default 0,
  backup_mode text not null default 'auto',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (channel_code, id),
  unique (channel_code, normalized_area),
  foreign key (channel_code, primary_branch_id)
    references public.cc_channel_branches(channel_code, branch_id),
  foreign key (channel_code, provider_id)
    references public.cc_channel_delivery_providers(channel_code, id) on delete set null,
  constraint cc_channel_delivery_areas_fee_nonnegative check (delivery_fee >= 0),
  constraint cc_channel_delivery_areas_eta_check check (base_eta_minutes between 1 and 1440),
  constraint cc_channel_delivery_areas_minimum_nonnegative check (minimum_order >= 0),
  constraint cc_channel_delivery_areas_backup_mode_check check (backup_mode in ('auto','manual')),
  constraint cc_channel_delivery_areas_area_nonblank check (btrim(area) <> '')
);

create table if not exists public.cc_channel_area_backups (
  channel_code text not null,
  area_id uuid not null,
  branch_id uuid not null,
  rank integer not null default 1,
  active boolean not null default true,
  primary key (channel_code, area_id, branch_id),
  unique (channel_code, area_id, rank),
  foreign key (channel_code, area_id)
    references public.cc_channel_delivery_areas(channel_code, id) on delete cascade,
  foreign key (channel_code, branch_id)
    references public.cc_channel_branches(channel_code, branch_id) on delete cascade,
  constraint cc_channel_area_backups_rank_check check (rank > 0)
);

create table if not exists public.cc_channel_item_availability (
  channel_code text not null,
  branch_id uuid not null,
  item_id uuid not null,
  available boolean not null default true,
  changed_at timestamptz not null default now(),
  changed_by_user_id uuid references public.cc_users(id) on delete set null,
  changed_by_label text,
  primary key (channel_code, branch_id, item_id),
  foreign key (channel_code, branch_id)
    references public.cc_channel_branches(channel_code, branch_id) on delete cascade,
  foreign key (channel_code, item_id)
    references public.cc_channel_menu_items(channel_code, id) on delete cascade
);

create table if not exists public.cc_channel_admin_audit (
  id bigint generated always as identity primary key,
  channel_code text not null references public.cc_sales_channels(code) on delete cascade,
  actor_user_id uuid references public.cc_users(id) on delete set null,
  actor_label text not null,
  action text not null,
  resource_type text not null,
  resource_id text,
  before_value jsonb,
  after_value jsonb,
  created_at timestamptz not null default now()
);

create index if not exists cc_channel_menu_items_category_idx
  on public.cc_channel_menu_items(channel_code, category_id, is_active, sort_order);
create index if not exists cc_channel_modifier_groups_item_idx
  on public.cc_channel_modifier_groups(channel_code, item_id, is_active, sort_order);
create index if not exists cc_channel_modifier_options_group_idx
  on public.cc_channel_modifier_options(channel_code, group_id, is_active, sort_order);
create index if not exists cc_channel_branches_provider_idx
  on public.cc_channel_branches(channel_code, provider_id) where provider_id is not null;
create index if not exists cc_channel_delivery_areas_branch_idx
  on public.cc_channel_delivery_areas(channel_code, primary_branch_id, active);
create index if not exists cc_channel_delivery_areas_provider_idx
  on public.cc_channel_delivery_areas(channel_code, provider_id) where provider_id is not null;
create index if not exists cc_channel_area_backups_branch_idx
  on public.cc_channel_area_backups(channel_code, branch_id, active);
create index if not exists cc_channel_item_availability_item_idx
  on public.cc_channel_item_availability(channel_code, item_id, available);
create index if not exists cc_channel_admin_audit_recent_idx
  on public.cc_channel_admin_audit(channel_code, created_at desc);

alter table public.cc_sales_channels enable row level security;
alter table public.cc_channel_delivery_providers enable row level security;
alter table public.cc_channel_menu_categories enable row level security;
alter table public.cc_channel_menu_items enable row level security;
alter table public.cc_channel_modifier_groups enable row level security;
alter table public.cc_channel_modifier_options enable row level security;
alter table public.cc_channel_branches enable row level security;
alter table public.cc_channel_branch_hours enable row level security;
alter table public.cc_channel_delivery_areas enable row level security;
alter table public.cc_channel_area_backups enable row level security;
alter table public.cc_channel_item_availability enable row level security;
alter table public.cc_channel_admin_audit enable row level security;

revoke all on table public.cc_sales_channels from public, anon, authenticated;
revoke all on table public.cc_channel_delivery_providers from public, anon, authenticated;
revoke all on table public.cc_channel_menu_categories from public, anon, authenticated;
revoke all on table public.cc_channel_menu_items from public, anon, authenticated;
revoke all on table public.cc_channel_modifier_groups from public, anon, authenticated;
revoke all on table public.cc_channel_modifier_options from public, anon, authenticated;
revoke all on table public.cc_channel_branches from public, anon, authenticated;
revoke all on table public.cc_channel_branch_hours from public, anon, authenticated;
revoke all on table public.cc_channel_delivery_areas from public, anon, authenticated;
revoke all on table public.cc_channel_area_backups from public, anon, authenticated;
revoke all on table public.cc_channel_item_availability from public, anon, authenticated;
revoke all on table public.cc_channel_admin_audit from public, anon, authenticated;
grant select, insert, update, delete on table public.cc_sales_channels to service_role;
grant select, insert, update, delete on table public.cc_channel_delivery_providers to service_role;
grant select, insert, update, delete on table public.cc_channel_menu_categories to service_role;
grant select, insert, update, delete on table public.cc_channel_menu_items to service_role;
grant select, insert, update, delete on table public.cc_channel_modifier_groups to service_role;
grant select, insert, update, delete on table public.cc_channel_modifier_options to service_role;
grant select, insert, update, delete on table public.cc_channel_branches to service_role;
grant select, insert, update, delete on table public.cc_channel_branch_hours to service_role;
grant select, insert, update, delete on table public.cc_channel_delivery_areas to service_role;
grant select, insert, update, delete on table public.cc_channel_area_backups to service_role;
grant select, insert, update, delete on table public.cc_channel_item_availability to service_role;
grant select, insert, update, delete on table public.cc_channel_admin_audit to service_role;
grant usage, select on sequence public.cc_channel_admin_audit_id_seq to service_role;

create or replace function private.cc_customer_channel_touch_updated_at()
returns trigger
language plpgsql
set search_path = public, private, pg_catalog
as $$
begin
  new.updated_at := now();
  return new;
end
$$;

create or replace function private.cc_customer_channel_normalize_area()
returns trigger
language plpgsql
set search_path = public, private, pg_catalog
as $$
begin
  new.area := btrim(new.area);
  new.normalized_area := private.cc_area_norm(new.area);
  new.updated_at := now();
  return new;
end
$$;

drop trigger if exists cc_sales_channels_touch_updated_at on public.cc_sales_channels;
create trigger cc_sales_channels_touch_updated_at
before update on public.cc_sales_channels
for each row execute function private.cc_customer_channel_touch_updated_at();

drop trigger if exists cc_channel_delivery_providers_touch_updated_at on public.cc_channel_delivery_providers;
create trigger cc_channel_delivery_providers_touch_updated_at
before update on public.cc_channel_delivery_providers
for each row execute function private.cc_customer_channel_touch_updated_at();

drop trigger if exists cc_channel_menu_categories_touch_updated_at on public.cc_channel_menu_categories;
create trigger cc_channel_menu_categories_touch_updated_at
before update on public.cc_channel_menu_categories
for each row execute function private.cc_customer_channel_touch_updated_at();

drop trigger if exists cc_channel_menu_items_touch_updated_at on public.cc_channel_menu_items;
create trigger cc_channel_menu_items_touch_updated_at
before update on public.cc_channel_menu_items
for each row execute function private.cc_customer_channel_touch_updated_at();

drop trigger if exists cc_channel_modifier_groups_touch_updated_at on public.cc_channel_modifier_groups;
create trigger cc_channel_modifier_groups_touch_updated_at
before update on public.cc_channel_modifier_groups
for each row execute function private.cc_customer_channel_touch_updated_at();

drop trigger if exists cc_channel_modifier_options_touch_updated_at on public.cc_channel_modifier_options;
create trigger cc_channel_modifier_options_touch_updated_at
before update on public.cc_channel_modifier_options
for each row execute function private.cc_customer_channel_touch_updated_at();

drop trigger if exists cc_channel_branches_touch_updated_at on public.cc_channel_branches;
create trigger cc_channel_branches_touch_updated_at
before update on public.cc_channel_branches
for each row execute function private.cc_customer_channel_touch_updated_at();

drop trigger if exists cc_channel_branch_hours_touch_updated_at on public.cc_channel_branch_hours;
create trigger cc_channel_branch_hours_touch_updated_at
before update on public.cc_channel_branch_hours
for each row execute function private.cc_customer_channel_touch_updated_at();

drop trigger if exists cc_channel_delivery_areas_normalize on public.cc_channel_delivery_areas;
create trigger cc_channel_delivery_areas_normalize
before insert or update on public.cc_channel_delivery_areas
for each row execute function private.cc_customer_channel_normalize_area();

insert into public.cc_sales_channels (
  code, name_en, name_ar, active, currency, services, payment_methods,
  default_min_order, allow_scheduled_orders, inherit_physical_item_availability
)
values (
  'customer_web', 'Customer Web', 'تطبيق الزبائن', true, 'IQD',
  array['delivery','pickup']::text[], array['cash']::text[], 0, true, true
)
on conflict (code) do nothing;

insert into public.cc_channel_delivery_providers (
  channel_code, code, name_en, name_ar, provider_type, active, eta_buffer_minutes
)
values (
  'customer_web', 'city_center_delivery', 'City Center Delivery', 'توصيل سيتي سنتر',
  'in_house', true, 0
)
on conflict (channel_code, code) do nothing;

insert into public.cc_channel_menu_categories (
  channel_code, id, source_category_id, code, legacy_name, name_en, name_ar,
  description_en, description_ar, image_url, sort_order, is_active
)
select 'customer_web', c.id, c.id, c.code, c.legacy_name, c.name_en, c.name_ar,
       c.description_en, c.description_ar, c.image_url, c.sort_order,
       (c.is_active and c.legacy_present)
from public.cc_menu_categories_core c
on conflict (channel_code, id) do nothing;

insert into public.cc_channel_menu_items (
  channel_code, id, source_item_id, sku, category_id, name_en, name_ar,
  description_en, description_ar, price, image_url, allow_item_notes,
  sort_order, is_active
)
select 'customer_web', i.id, i.id, i.sku, i.category_id, i.name_en, i.name_ar,
       i.description_en, i.description_ar, i.price, i.image_url,
       i.allow_item_notes, i.sort_order, (i.is_active and i.legacy_present)
from public.cc_menu_items_core i
on conflict (channel_code, id) do nothing;

insert into public.cc_channel_modifier_groups (
  channel_code, id, source_group_id, item_id, sort_order, name_en, name_ar,
  selection_type, required, min_select, max_select, is_active
)
select 'customer_web', g.id, g.id, g.item_id, g.sort_order, g.name_en, g.name_ar,
       g.selection_type, g.required, g.min_select, g.max_select, g.is_active
from public.cc_menu_modifier_groups_core g
join public.cc_channel_menu_items i
  on i.channel_code = 'customer_web' and i.id = g.item_id
on conflict (channel_code, id) do nothing;

insert into public.cc_channel_modifier_options (
  channel_code, id, source_option_id, group_id, sort_order, name_en, name_ar,
  price_delta, is_active
)
select 'customer_web', o.id, o.id, o.group_id, o.sort_order, o.name_en, o.name_ar,
       o.price_delta, o.is_active
from public.cc_menu_modifier_options_core o
join public.cc_channel_modifier_groups g
  on g.channel_code = 'customer_web' and g.id = o.group_id
on conflict (channel_code, id) do nothing;

insert into public.cc_channel_branches (
  channel_code, branch_id, provider_id, active, delivery_enabled, pickup_enabled,
  accepting_orders, pickup_eta_minutes, extra_delay_minutes, sort_order
)
select 'customer_web', b.id,
       (select p.id from public.cc_channel_delivery_providers p
        where p.channel_code = 'customer_web' and p.code = 'city_center_delivery'),
       b.active, true, true, b.accepting_orders, 30, 0,
       row_number() over (order by b.name_en)::integer
from public.cc_branches_core b
on conflict (channel_code, branch_id) do nothing;

insert into public.cc_channel_branch_hours (
  channel_code, branch_id, day_of_week, enabled, open_time, close_time
)
select 'customer_web', h.branch_id, h.day_of_week, h.enabled, h.open_time, h.close_time
from public.cc_branch_hours h
join public.cc_channel_branches b
  on b.channel_code = 'customer_web' and b.branch_id = h.branch_id
on conflict (channel_code, branch_id, day_of_week) do nothing;

insert into public.cc_channel_delivery_areas (
  channel_code, id, source_route_id, city, area, normalized_area,
  primary_branch_id, provider_id, delivery_fee, base_eta_minutes,
  minimum_order, backup_mode, active
)
select 'customer_web', r.id, r.id, r.city, r.area, r.normalized_area,
       r.primary_branch_id,
       (select p.id from public.cc_channel_delivery_providers p
        where p.channel_code = 'customer_web' and p.code = 'city_center_delivery'),
       r.delivery_fee, r.base_eta_minutes, 0, r.backup_mode, r.active
from public.cc_area_routes_core r
join public.cc_channel_branches b
  on b.channel_code = 'customer_web' and b.branch_id = r.primary_branch_id
on conflict (channel_code, id) do nothing;

insert into public.cc_channel_area_backups (
  channel_code, area_id, branch_id, rank, active
)
select 'customer_web', x.route_id, x.branch_id, x.rank, x.active
from public.cc_area_route_backups_core x
join public.cc_channel_delivery_areas a
  on a.channel_code = 'customer_web' and a.id = x.route_id
join public.cc_channel_branches b
  on b.channel_code = 'customer_web' and b.branch_id = x.branch_id
on conflict (channel_code, area_id, branch_id) do nothing;

insert into public.cc_channel_item_availability (
  channel_code, branch_id, item_id, available, changed_at,
  changed_by_user_id, changed_by_label
)
select 'customer_web', a.branch_id, a.item_id, a.available, a.changed_at,
       a.changed_by_user_id, a.changed_by_label
from public.cc_branch_item_availability_core a
join public.cc_channel_branches b
  on b.channel_code = 'customer_web' and b.branch_id = a.branch_id
join public.cc_channel_menu_items i
  on i.channel_code = 'customer_web' and i.id = a.item_id
on conflict (channel_code, branch_id, item_id) do nothing;

create or replace function private.cc_customer_channel_branch_state(
  p_channel_code text,
  p_branch_id uuid,
  p_service_type text,
  p_at timestamptz,
  p_check_busy boolean,
  p_now timestamptz
)
returns jsonb
language plpgsql
stable
set search_path = public, private, pg_catalog
as $$
declare
  cb record;
  br record;
  hr record;
  physical jsonb;
  local_at timestamp;
  local_time time;
  local_dow smallint;
  channel_open boolean := true;
  delayv integer := 0;
  provider record;
begin
  select * into cb
  from public.cc_channel_branches
  where channel_code = p_channel_code and branch_id = p_branch_id;

  select * into br from public.cc_branches_core where id = p_branch_id;
  if cb is null or br is null or not cb.active or not br.active then
    return jsonb_build_object('ok', false, 'reason', 'disabled for channel');
  end if;
  if not cb.accepting_orders or not br.accepting_orders then
    return jsonb_build_object('ok', false, 'reason', 'not accepting orders');
  end if;
  if p_service_type = 'pickup' and not cb.pickup_enabled then
    return jsonb_build_object('ok', false, 'reason', 'pickup disabled for channel');
  end if;
  if p_service_type <> 'pickup' and not cb.delivery_enabled then
    return jsonb_build_object('ok', false, 'reason', 'delivery disabled for channel');
  end if;

  local_at := p_at at time zone 'Asia/Baghdad';
  local_time := local_at::time;
  local_dow := extract(dow from local_at)::smallint;
  select * into hr
  from public.cc_channel_branch_hours
  where channel_code = p_channel_code
    and branch_id = p_branch_id
    and day_of_week = local_dow;

  if hr is not null then
    if not hr.enabled then
      channel_open := false;
    elsif hr.open_time <= hr.close_time then
      channel_open := local_time >= hr.open_time and local_time <= hr.close_time;
    else
      channel_open := local_time >= hr.open_time or local_time <= hr.close_time;
    end if;
  end if;
  if not channel_open then
    return jsonb_build_object('ok', false, 'reason', 'closed for channel');
  end if;

  physical := private.cc_branch_route_state(p_branch_id, p_at, p_check_busy, p_now);
  if not coalesce((physical->>'ok')::boolean, false) then
    return physical;
  end if;

  delayv := greatest(0, coalesce((physical->>'delayMinutes')::integer, 0))
            + greatest(0, cb.extra_delay_minutes);
  select p.* into provider
  from public.cc_channel_delivery_providers p
  where p.channel_code = p_channel_code and p.id = cb.provider_id and p.active;

  return physical || jsonb_build_object(
    'ok', true,
    'delayMinutes', delayv,
    'channelExtraDelayMinutes', cb.extra_delay_minutes,
    'providerId', provider.id,
    'providerCode', provider.code,
    'provider', coalesce(provider.name_en, '')
  );
end
$$;

create or replace function public.cc_route_customer_channel_order_secure(
  p_channel_code text,
  p_area text,
  p_delivery_when text default 'now',
  p_scheduled_at timestamptz default null,
  p_now timestamptz default now()
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private, pg_catalog
as $$
declare
  channel_row record;
  route_row record;
  dt timestamptz;
  mins_away numeric;
  check_busy boolean;
  primary_state jsonb;
  candidate_state jsonb;
  candidate record;
  chosen uuid;
  chosen_name text;
  delayv integer;
  attempts jsonb := '[]'::jsonb;
  base_eta integer;
  selection text;
  provider_row record;
begin
  select * into channel_row
  from public.cc_sales_channels
  where code = p_channel_code and active;
  if channel_row is null or not ('delivery' = any(channel_row.services)) then
    return jsonb_build_object('ok', false, 'error', 'CHANNEL_DISABLED', 'reason', 'Delivery channel is disabled');
  end if;

  select * into route_row
  from public.cc_channel_delivery_areas
  where channel_code = p_channel_code
    and normalized_area = private.cc_area_norm(p_area)
    and active
  limit 1;
  if route_row is null then
    return jsonb_build_object('ok', false, 'error', 'AREA_NOT_CONFIGURED', 'reason', 'No customer delivery rule for this area');
  end if;

  if p_delivery_when = 'later' then
    if not channel_row.allow_scheduled_orders then
      return jsonb_build_object('ok', false, 'error', 'SCHEDULE_DISABLED', 'reason', 'Scheduled delivery is disabled');
    end if;
    if p_scheduled_at is null then
      return jsonb_build_object('ok', false, 'error', 'SCHEDULE_REQUIRED', 'reason', 'Scheduled time is required');
    end if;
    dt := p_scheduled_at;
  else
    dt := p_now;
  end if;

  base_eta := greatest(1, coalesce(route_row.base_eta_minutes, 45));
  mins_away := extract(epoch from (dt - p_now)) / 60.0;
  check_busy := p_delivery_when <> 'later' or mins_away <= greatest(15, base_eta);
  primary_state := private.cc_customer_channel_branch_state(
    p_channel_code, route_row.primary_branch_id, 'delivery', dt, check_busy, p_now
  );
  attempts := attempts || jsonb_build_array(
    jsonb_build_object(
      'branchId', route_row.primary_branch_id,
      'branch', (select legacy_name from public.cc_branches_core where id = route_row.primary_branch_id),
      'coverage', 'primary'
    ) || primary_state
  );

  if coalesce((primary_state->>'ok')::boolean, false) then
    chosen := route_row.primary_branch_id;
    chosen_name := (select legacy_name from public.cc_branches_core where id = chosen);
    delayv := case when check_busy then greatest(0, coalesce((primary_state->>'delayMinutes')::integer, 0)) else 0 end;
  else
    for candidate in
      select backup.rank, b.id, b.legacy_name,
             private.cc_customer_channel_branch_state(
               p_channel_code, b.id, 'delivery', dt, check_busy, p_now
             ) as state
      from public.cc_channel_area_backups backup
      join public.cc_branches_core b on b.id = backup.branch_id
      where backup.channel_code = p_channel_code
        and backup.area_id = route_row.id
        and backup.active
        and b.id <> route_row.primary_branch_id
      order by
        case when route_row.backup_mode = 'manual' then backup.rank end asc,
        case when route_row.backup_mode = 'auto' then
          (private.cc_customer_channel_branch_state(
            p_channel_code, b.id, 'delivery', dt, check_busy, p_now
          )->>'loadRatio')::numeric
        end asc nulls last,
        case when route_row.backup_mode = 'auto' then
          (private.cc_customer_channel_branch_state(
            p_channel_code, b.id, 'delivery', dt, check_busy, p_now
          )->>'count')::integer
        end asc nulls last,
        backup.rank asc,
        b.legacy_name
    loop
      candidate_state := candidate.state;
      attempts := attempts || jsonb_build_array(
        jsonb_build_object(
          'branchId', candidate.id,
          'branch', candidate.legacy_name,
          'coverage', 'backup',
          'rank', candidate.rank
        ) || candidate_state
      );
      if coalesce((candidate_state->>'ok')::boolean, false) then
        chosen := candidate.id;
        chosen_name := candidate.legacy_name;
        delayv := case when check_busy then greatest(0, coalesce((candidate_state->>'delayMinutes')::integer, 0)) else 0 end;
        selection := case when route_row.backup_mode = 'manual'
          then 'manual rank #' || candidate.rank
          else 'auto load ' || coalesce(candidate_state->>'count', '0') || '/' || coalesce(candidate_state->>'max', '8')
        end;
        exit;
      end if;
    end loop;
  end if;

  if chosen is null then
    return jsonb_build_object(
      'ok', false, 'error', 'NO_BRANCH_AVAILABLE', 'reason', 'No customer-web branch is available',
      'routeId', route_row.id, 'area', route_row.area,
      'primaryBranchId', route_row.primary_branch_id, 'attempts', attempts
    );
  end if;

  select p.* into provider_row
  from public.cc_channel_delivery_providers p
  where p.channel_code = p_channel_code
    and p.id = coalesce(
      route_row.provider_id,
      (select provider_id from public.cc_channel_branches
       where channel_code = p_channel_code and branch_id = chosen)
    )
    and p.active;

  return jsonb_build_object(
    'ok', true,
    'channel', p_channel_code,
    'routeId', route_row.id,
    'legacyRouteId', route_row.id::text,
    'area', route_row.area,
    'branchId', chosen,
    'branch', chosen_name,
    'primaryBranchId', route_row.primary_branch_id,
    'primaryBranch', (select legacy_name from public.cc_branches_core where id = route_row.primary_branch_id),
    'rerouted', chosen <> route_row.primary_branch_id,
    'reason', case when chosen = route_row.primary_branch_id
      then 'Customer-web primary branch available'
      else (select legacy_name from public.cc_branches_core where id = route_row.primary_branch_id)
           || ' ' || coalesce(primary_state->>'reason', 'unavailable') || ' → '
           || chosen_name || ' (' || coalesce(selection, 'backup') || ')'
    end,
    'backupMode', route_row.backup_mode,
    'deliveryFee', route_row.delivery_fee,
    'minimumOrder', greatest(channel_row.default_min_order, route_row.minimum_order),
    'etaBase', base_eta + coalesce(provider_row.eta_buffer_minutes, 0),
    'delayMinutes', delayv,
    'eta', base_eta + coalesce(provider_row.eta_buffer_minutes, 0) + delayv,
    'providerId', provider_row.id,
    'providerCode', provider_row.code,
    'provider', coalesce(provider_row.name_en, ''),
    'attempts', attempts
  );
end
$$;

create or replace function private.cc_quote_customer_channel_items(
  p_channel_code text,
  p_branch_id uuid,
  p_items jsonb
)
returns jsonb
language plpgsql
stable
set search_path = public, private, pg_catalog
as $$
declare
  channel_row record;
  requested jsonb;
  menu_item record;
  quantity_value integer;
  selected_options jsonb;
  option_text text;
  option_id uuid;
  modifier_group record;
  selected_count integer;
  modifier_option record;
  modifier_total numeric;
  unit_value numeric;
  subtotal_value numeric := 0;
  lines jsonb := '[]'::jsonb;
  modifiers jsonb;
  note_value text;
begin
  select * into channel_row from public.cc_sales_channels where code = p_channel_code and active;
  if channel_row is null then raise exception 'customer channel is disabled'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'order items are required';
  end if;

  for requested in select value from jsonb_array_elements(p_items)
  loop
    select item.*, category.name_en as category_name, category.is_active as category_active
    into menu_item
    from public.cc_channel_menu_items item
    left join public.cc_channel_menu_categories category
      on category.channel_code = item.channel_code and category.id = item.category_id
    where item.channel_code = p_channel_code
      and item.sku = requested->>'sku'
      and item.is_active;
    if menu_item is null or not coalesce(menu_item.category_active, true) then
      raise exception 'item % is unavailable', coalesce(requested->>'sku', '');
    end if;

    begin
      quantity_value := greatest(1, least(99, coalesce(nullif(requested->>'qty', '')::integer, 1)));
    exception when others then
      quantity_value := 1;
    end;

    if exists (
      select 1 from public.cc_channel_item_availability availability
      where availability.channel_code = p_channel_code
        and availability.branch_id = p_branch_id
        and availability.item_id = menu_item.id
        and not availability.available
    ) then
      raise exception 'item % is sold out for customer web at selected branch', menu_item.sku;
    end if;
    if channel_row.inherit_physical_item_availability
       and menu_item.source_item_id is not null
       and exists (
         select 1 from public.cc_branch_item_availability_core availability
         where availability.branch_id = p_branch_id
           and availability.item_id = menu_item.source_item_id
           and not availability.available
       ) then
      raise exception 'item % is sold out at selected branch', menu_item.sku;
    end if;

    selected_options := case when jsonb_typeof(requested->'optionIds') = 'array'
      then requested->'optionIds' else '[]'::jsonb end;
    modifiers := '[]'::jsonb;
    modifier_total := 0;

    for modifier_group in
      select * from public.cc_channel_modifier_groups
      where channel_code = p_channel_code and item_id = menu_item.id and is_active
      order by sort_order
    loop
      select count(*) into selected_count
      from jsonb_array_elements_text(selected_options) selected
      join public.cc_channel_modifier_options option_row
        on option_row.id::text = selected.value
       and option_row.channel_code = p_channel_code
       and option_row.group_id = modifier_group.id
       and option_row.is_active;
      if selected_count < modifier_group.min_select or selected_count > modifier_group.max_select then
        raise exception 'invalid choices for %', modifier_group.name_en;
      end if;
    end loop;

    for option_text in select value from jsonb_array_elements_text(selected_options)
    loop
      begin option_id := option_text::uuid;
      exception when others then raise exception 'invalid modifier option';
      end;
      select option_row.*, group_row.item_id
      into modifier_option
      from public.cc_channel_modifier_options option_row
      join public.cc_channel_modifier_groups group_row
        on group_row.channel_code = option_row.channel_code and group_row.id = option_row.group_id
      where option_row.channel_code = p_channel_code
        and option_row.id = option_id
        and option_row.is_active
        and group_row.is_active
        and group_row.item_id = menu_item.id;
      if modifier_option is null then
        raise exception 'modifier option does not belong to item %', menu_item.sku;
      end if;
      modifier_total := modifier_total + modifier_option.price_delta;
      modifiers := modifiers || jsonb_build_array(jsonb_build_object(
        'optionId', modifier_option.id,
        'name', modifier_option.name_en,
        'price', modifier_option.price_delta
      ));
    end loop;

    unit_value := menu_item.price + modifier_total;
    note_value := case when menu_item.allow_item_notes
      then left(coalesce(requested->>'note', ''), 500) else '' end;
    subtotal_value := subtotal_value + quantity_value * unit_value;
    lines := lines || jsonb_build_array(jsonb_build_object(
      'sku', menu_item.sku,
      'qty', quantity_value,
      'name', menu_item.name_en,
      'category', coalesce(menu_item.category_name, ''),
      'basePrice', menu_item.price,
      'modifiers', modifiers,
      'unitPrice', unit_value,
      'note', note_value,
      'channelItemId', menu_item.id
    ));
  end loop;

  return jsonb_build_object('items', lines, 'subtotal', subtotal_value);
end
$$;

create or replace function public.cc_quote_customer_channel_order_secure(
  p_channel_code text,
  p_customer_id uuid,
  p_address_id uuid,
  p_items jsonb,
  p_delivery_when text default 'now',
  p_scheduled_at timestamptz default null,
  p_now timestamptz default now()
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private, pg_catalog
as $$
declare
  customer_row record;
  address_row record;
  route jsonb;
  item_quote jsonb;
  subtotal_value numeric;
  minimum_value numeric;
begin
  select * into customer_row from public.cc_customers_core where id = p_customer_id;
  if customer_row is null then raise exception 'customer not found'; end if;
  if customer_row.blacklist then raise exception 'customer account is blocked'; end if;
  select * into address_row
  from public.cc_customer_addresses_core
  where id = p_address_id and customer_id = p_customer_id and is_active;
  if address_row is null then raise exception 'address not found'; end if;

  route := public.cc_route_customer_channel_order_secure(
    p_channel_code, address_row.area, p_delivery_when, p_scheduled_at, p_now
  );
  if not coalesce((route->>'ok')::boolean, false) then
    raise exception '%', coalesce(route->>'reason', 'No customer-web branch available');
  end if;
  item_quote := private.cc_quote_customer_channel_items(
    p_channel_code, (route->>'branchId')::uuid, p_items
  );
  subtotal_value := (item_quote->>'subtotal')::numeric;
  minimum_value := coalesce((route->>'minimumOrder')::numeric, 0);
  if subtotal_value < minimum_value then
    raise exception 'minimum order is % IQD', minimum_value;
  end if;

  return jsonb_build_object(
    'channel', p_channel_code,
    'customerId', customer_row.id,
    'addressId', address_row.id,
    'address', jsonb_build_object(
      'id', coalesce(address_row.legacy_address_id, address_row.id::text),
      'label', address_row.label,
      'city', address_row.city,
      'area', address_row.area,
      'street', address_row.street,
      'details', address_row.details,
      'latitude', address_row.latitude,
      'longitude', address_row.longitude
    ),
    'items', item_quote->'items',
    'route', route,
    'subtotal', subtotal_value,
    'deliveryFee', (route->>'deliveryFee')::numeric,
    'discount', 0,
    'rawTotal', subtotal_value + (route->>'deliveryFee')::numeric,
    'finalTotal', round((subtotal_value + (route->>'deliveryFee')::numeric) / 250) * 250
  );
end
$$;

create or replace function public.cc_quote_customer_channel_pickup_order_secure(
  p_channel_code text,
  p_customer_id uuid,
  p_branch_id uuid,
  p_items jsonb,
  p_now timestamptz default now()
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private, pg_catalog
as $$
declare
  customer_row record;
  channel_row record;
  branch_row record;
  channel_branch record;
  branch_state jsonb;
  item_quote jsonb;
  subtotal_value numeric;
  delay_value integer;
  eta_value integer;
begin
  select * into customer_row from public.cc_customers_core where id = p_customer_id;
  if customer_row is null then raise exception 'customer not found'; end if;
  if customer_row.blacklist then raise exception 'customer account is blocked'; end if;
  select * into channel_row
  from public.cc_sales_channels
  where code = p_channel_code and active and 'pickup' = any(services);
  if channel_row is null then raise exception 'pickup channel is disabled'; end if;
  select * into branch_row from public.cc_branches_core where id = p_branch_id;
  select * into channel_branch
  from public.cc_channel_branches
  where channel_code = p_channel_code and branch_id = p_branch_id;
  if branch_row is null or channel_branch is null then raise exception 'branch not found'; end if;

  branch_state := private.cc_customer_channel_branch_state(
    p_channel_code, p_branch_id, 'pickup', p_now, true, p_now
  );
  if not coalesce((branch_state->>'ok')::boolean, false) then
    raise exception '%', coalesce(branch_state->>'reason', 'branch is unavailable');
  end if;
  item_quote := private.cc_quote_customer_channel_items(p_channel_code, p_branch_id, p_items);
  subtotal_value := (item_quote->>'subtotal')::numeric;
  if subtotal_value < channel_row.default_min_order then
    raise exception 'minimum order is % IQD', channel_row.default_min_order;
  end if;
  delay_value := greatest(0, coalesce((branch_state->>'delayMinutes')::integer, 0));
  eta_value := channel_branch.pickup_eta_minutes + delay_value;

  return jsonb_build_object(
    'channel', p_channel_code,
    'customerId', customer_row.id,
    'branchId', branch_row.id,
    'branch', branch_row.legacy_name,
    'items', item_quote->'items',
    'subtotal', subtotal_value,
    'deliveryFee', 0,
    'discount', 0,
    'rawTotal', subtotal_value,
    'finalTotal', round(subtotal_value / 250) * 250,
    'etaBase', channel_branch.pickup_eta_minutes,
    'delayMinutes', delay_value,
    'eta', eta_value,
    'quotedAt', p_now
  );
end
$$;

create or replace function public.cc_customer_public_bootstrap_v2(
  p_channel_code text default 'customer_web'
)
returns jsonb
language sql
stable
security definer
set search_path = public, private, pg_catalog
set statement_timeout = '5s'
as $$
  select jsonb_build_object(
    'settings', coalesce((
      select to_jsonb(channel_row)
      from (
        select code, name_en, name_ar, active, currency, services, payment_methods,
               default_min_order, allow_scheduled_orders
        from public.cc_sales_channels
        where code = p_channel_code and active
      ) channel_row
    ), '{}'::jsonb),
    'categories', coalesce((
      select jsonb_agg(to_jsonb(category_row) order by category_row.sort_order)
      from (
        select id, legacy_name, code, name_en, name_ar, description_en,
               description_ar, image_url, sort_order
        from public.cc_channel_menu_categories
        where channel_code = p_channel_code and is_active
      ) category_row
    ), '[]'::jsonb),
    'items', coalesce((
      select jsonb_agg(to_jsonb(item_row) order by item_row.sort_order)
      from (
        select id, sku, category_id, name_en, name_ar, description_en,
               description_ar, price, image_url, allow_item_notes, sort_order
        from public.cc_channel_menu_items
        where channel_code = p_channel_code and is_active
      ) item_row
    ), '[]'::jsonb),
    'modifierGroups', coalesce((
      select jsonb_agg(to_jsonb(group_row) order by group_row.sort_order)
      from (
        select id, item_id, sort_order, name_en, name_ar, selection_type,
               required, min_select, max_select
        from public.cc_channel_modifier_groups
        where channel_code = p_channel_code and is_active
      ) group_row
    ), '[]'::jsonb),
    'modifierOptions', coalesce((
      select jsonb_agg(to_jsonb(option_row) order by option_row.sort_order)
      from (
        select id, group_id, sort_order, name_en, name_ar, price_delta
        from public.cc_channel_modifier_options
        where channel_code = p_channel_code and is_active
      ) option_row
    ), '[]'::jsonb),
    'providers', coalesce((
      select jsonb_agg(to_jsonb(provider_row) order by provider_row.name_en)
      from (
        select id, code, name_en, name_ar, provider_type, eta_buffer_minutes,
               contact_label
        from public.cc_channel_delivery_providers
        where channel_code = p_channel_code and active
      ) provider_row
    ), '[]'::jsonb),
    'branches', coalesce((
      select jsonb_agg(to_jsonb(branch_row) order by branch_row.sort_order, branch_row.name_en)
      from (
        select branch.id, branch.legacy_name, branch.code, branch.name_en,
               branch.name_ar,
               channel_branch.active,
               channel_branch.delivery_enabled,
               channel_branch.pickup_enabled,
               (channel_branch.accepting_orders and branch.accepting_orders
                 and coalesce(operating.accepting_orders, true)) as accepting_orders,
               coalesce(operating.manual_busy, false) as busy,
               coalesce(operating.auto_busy, false) as auto_busy_enabled,
               coalesce(operating.delay_minutes, 0) + channel_branch.extra_delay_minutes as delay_minutes,
               channel_branch.pickup_eta_minutes,
               channel_branch.provider_id,
               channel_branch.sort_order
        from public.cc_channel_branches channel_branch
        join public.cc_branches_core branch on branch.id = channel_branch.branch_id
        left join public.cc_branch_operating_state operating on operating.branch_id = branch.id
        where channel_branch.channel_code = p_channel_code
          and channel_branch.active and branch.active
      ) branch_row
    ), '[]'::jsonb),
    'branchHours', coalesce((
      select jsonb_agg(to_jsonb(hours_row) order by hours_row.branch_id, hours_row.day_of_week)
      from (
        select branch_id, day_of_week, enabled, open_time, close_time
        from public.cc_channel_branch_hours
        where channel_code = p_channel_code
      ) hours_row
    ), '[]'::jsonb),
    'areas', coalesce((
      select jsonb_agg(to_jsonb(area_row) order by area_row.area)
      from (
        select area.id, area.city, area.area, area.primary_branch_id,
               area.delivery_fee, area.base_eta_minutes, area.minimum_order,
               area.active, area.provider_id, provider.code as provider_code,
               provider.name_en as provider_name_en, provider.name_ar as provider_name_ar
        from public.cc_channel_delivery_areas area
        left join public.cc_channel_delivery_providers provider
          on provider.channel_code = area.channel_code and provider.id = area.provider_id
        where area.channel_code = p_channel_code and area.active
      ) area_row
    ), '[]'::jsonb),
    'unavailable', coalesce((
      select jsonb_agg(to_jsonb(unavailable_row) order by unavailable_row.branch_id, unavailable_row.item_id)
      from (
        select distinct unavailable_set.branch_id, unavailable_set.item_id, false as available
        from (
          select availability.branch_id, availability.item_id
          from public.cc_channel_item_availability availability
          where availability.channel_code = p_channel_code and not availability.available
          union all
          select physical.branch_id, item.id
          from public.cc_sales_channels channel_row
          join public.cc_channel_menu_items item on item.channel_code = channel_row.code
          join public.cc_branch_item_availability_core physical
            on physical.item_id = item.source_item_id and not physical.available
          join public.cc_channel_branches channel_branch
            on channel_branch.channel_code = channel_row.code
           and channel_branch.branch_id = physical.branch_id
          where channel_row.code = p_channel_code
            and channel_row.inherit_physical_item_availability
        ) unavailable_set
      ) unavailable_row
    ), '[]'::jsonb),
    'promotions', coalesce((
      select jsonb_agg(to_jsonb(promotion_row) order by promotion_row.sort_order)
      from (
        select id, code, title_en, title_ar, description_en, description_ar,
               terms_en, terms_ar, discount_type, discount_value, max_discount,
               min_order, first_order_only, service_type, starts_at, ends_at,
               sort_order, image_url, banner_style
        from public.cc_customer_promotions
        where active
          and (starts_at is null or starts_at <= statement_timestamp())
          and (ends_at is null or ends_at >= statement_timestamp())
      ) promotion_row
    ), '[]'::jsonb)
  );
$$;

revoke all on function public.cc_route_customer_channel_order_secure(text,text,text,timestamptz,timestamptz) from public, anon, authenticated;
revoke all on function public.cc_quote_customer_channel_order_secure(text,uuid,uuid,jsonb,text,timestamptz,timestamptz) from public, anon, authenticated;
revoke all on function public.cc_quote_customer_channel_pickup_order_secure(text,uuid,uuid,jsonb,timestamptz) from public, anon, authenticated;
revoke all on function public.cc_customer_public_bootstrap_v2(text) from public, anon, authenticated;
grant execute on function public.cc_route_customer_channel_order_secure(text,text,text,timestamptz,timestamptz) to service_role;
grant execute on function public.cc_quote_customer_channel_order_secure(text,uuid,uuid,jsonb,text,timestamptz,timestamptz) to service_role;
grant execute on function public.cc_quote_customer_channel_pickup_order_secure(text,uuid,uuid,jsonb,timestamptz) to service_role;
grant execute on function public.cc_customer_public_bootstrap_v2(text) to service_role;

commit;
