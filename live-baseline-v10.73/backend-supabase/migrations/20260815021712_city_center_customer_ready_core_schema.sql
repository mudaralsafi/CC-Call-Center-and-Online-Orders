-- Exported from the LIVE Supabase migration history.
-- Version: 20260815021712
-- Name: city_center_customer_ready_core_schema

-- City Center customer-app-ready core schema (additive/backward-compatible)
create schema if not exists private;

alter table public.cc_live_state
  add column if not exists updated_by_user_id uuid null references public.cc_users(id) on delete set null,
  add column if not exists updated_by_label text null,
  add column if not exists updated_by_role text null;

create table if not exists public.cc_order_channels (
  code text primary key,
  display_name text not null,
  is_customer_channel boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
insert into public.cc_order_channels(code,display_name,is_customer_channel) values
 ('call_center','Call Center',false),
 ('customer_android','Customer Android',true),
 ('customer_ios','Customer iOS',true),
 ('customer_web','Customer Web',true),
 ('admin','Admin',false)
on conflict (code) do update set display_name=excluded.display_name,is_customer_channel=excluded.is_customer_channel,active=true;

create table if not exists public.cc_branches_core (
  id uuid primary key default gen_random_uuid(),
  legacy_name text not null unique,
  code text unique,
  name_en text not null,
  name_ar text,
  active boolean not null default true,
  accepting_orders boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  legacy_payload jsonb not null default '{}'::jsonb
);
create table if not exists public.cc_branch_aliases (
  alias text primary key,
  branch_id uuid not null references public.cc_branches_core(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.cc_branch_operating_state (
  branch_id uuid primary key references public.cc_branches_core(id) on delete cascade,
  manual_busy boolean not null default false,
  auto_busy boolean not null default true,
  max_active integer not null default 8 check (max_active between 1 and 99),
  delay_minutes integer not null default 0 check (delay_minutes between 0 and 180),
  accepting_orders boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by_user_id uuid null references public.cc_users(id) on delete set null,
  updated_by_label text
);

create table if not exists public.cc_branch_hours (
  branch_id uuid not null references public.cc_branches_core(id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  enabled boolean not null default true,
  open_time time not null default '00:00',
  close_time time not null default '23:59',
  updated_at timestamptz not null default now(),
  primary key(branch_id,day_of_week)
);

create table if not exists public.cc_customers_core (
  id uuid primary key default gen_random_uuid(),
  normalized_phone text not null unique,
  phone text not null,
  first_name text not null default '',
  last_name text not null default '',
  notes text not null default '',
  vip boolean not null default false,
  blacklist boolean not null default false,
  blacklist_reason_type text not null default '',
  blacklist_reason text not null default '',
  allergy boolean not null default false,
  allergy_type text not null default '',
  allergy_details text not null default '',
  allergy_notes text not null default '',
  auth_user_id uuid null unique references auth.users(id) on delete set null,
  legacy_present boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  legacy_payload jsonb not null default '{}'::jsonb
);
create index if not exists cc_customers_core_auth_user_idx on public.cc_customers_core(auth_user_id) where auth_user_id is not null;

create table if not exists public.cc_customer_addresses_core (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.cc_customers_core(id) on delete cascade,
  legacy_address_id text,
  label text not null default '',
  city text not null default 'Baghdad',
  area text not null,
  street text not null default '',
  details text not null default '',
  latitude double precision,
  longitude double precision,
  map_place_id text,
  location_source text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  legacy_payload jsonb not null default '{}'::jsonb,
  unique(customer_id,legacy_address_id)
);
create index if not exists cc_customer_addresses_customer_idx on public.cc_customer_addresses_core(customer_id,is_active);
create index if not exists cc_customer_addresses_area_idx on public.cc_customer_addresses_core(area);

create table if not exists public.cc_menu_categories_core (
  id uuid primary key default gen_random_uuid(),
  legacy_name text not null unique,
  code text unique,
  name_en text not null,
  name_ar text,
  description_en text,
  description_ar text,
  image_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  legacy_present boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cc_menu_items_core (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  category_id uuid references public.cc_menu_categories_core(id) on delete set null,
  name_en text not null,
  name_ar text,
  description_en text,
  description_ar text,
  price numeric(12,0) not null default 0 check (price >= 0),
  image_url text,
  allow_item_notes boolean not null default true,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  legacy_present boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  legacy_payload jsonb not null default '{}'::jsonb
);
create index if not exists cc_menu_items_category_idx on public.cc_menu_items_core(category_id,is_active,sort_order);

create table if not exists public.cc_menu_modifier_groups_core (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.cc_menu_items_core(id) on delete cascade,
  sort_order integer not null default 0,
  name_en text not null,
  name_ar text,
  selection_type text not null default 'multi' check(selection_type in ('single','multi')),
  required boolean not null default false,
  min_select integer not null default 0 check(min_select >= 0),
  max_select integer not null default 99 check(max_select >= 1),
  is_active boolean not null default true,
  updated_at timestamptz not null default now(),
  legacy_payload jsonb not null default '{}'::jsonb,
  unique(item_id,sort_order)
);
create table if not exists public.cc_menu_modifier_options_core (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.cc_menu_modifier_groups_core(id) on delete cascade,
  sort_order integer not null default 0,
  name_en text not null,
  name_ar text,
  price_delta numeric(12,0) not null default 0,
  is_active boolean not null default true,
  updated_at timestamptz not null default now(),
  legacy_payload jsonb not null default '{}'::jsonb,
  unique(group_id,sort_order)
);

create table if not exists public.cc_branch_item_availability_core (
  branch_id uuid not null references public.cc_branches_core(id) on delete cascade,
  item_id uuid not null references public.cc_menu_items_core(id) on delete cascade,
  available boolean not null default true,
  changed_at timestamptz not null default now(),
  changed_by_user_id uuid null references public.cc_users(id) on delete set null,
  changed_by_label text,
  primary key(branch_id,item_id)
);
create index if not exists cc_branch_item_availability_item_idx on public.cc_branch_item_availability_core(item_id,available);

create table if not exists public.cc_area_routes_core (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  city text not null default 'Baghdad',
  area text not null,
  normalized_area text not null unique,
  primary_branch_id uuid not null references public.cc_branches_core(id),
  delivery_fee numeric(12,0) not null default 0 check(delivery_fee >= 0),
  base_eta_minutes integer not null default 45 check(base_eta_minutes between 1 and 360),
  backup_mode text not null default 'auto' check(backup_mode in ('auto','manual')),
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  legacy_payload jsonb not null default '{}'::jsonb
);
create table if not exists public.cc_area_route_backups_core (
  route_id uuid not null references public.cc_area_routes_core(id) on delete cascade,
  branch_id uuid not null references public.cc_branches_core(id),
  rank integer not null default 1 check(rank >= 1),
  active boolean not null default true,
  primary key(route_id,branch_id)
);
create index if not exists cc_area_route_backups_rank_idx on public.cc_area_route_backups_core(route_id,rank);

create table if not exists public.cc_orders_core (
  id bigint primary key,
  order_no bigint not null unique,
  client_request_id text unique,
  source_code text not null default 'call_center' references public.cc_order_channels(code),
  customer_id uuid null references public.cc_customers_core(id) on delete set null,
  phone_snapshot text not null default '',
  first_name_snapshot text not null default '',
  last_name_snapshot text not null default '',
  address_id uuid null references public.cc_customer_addresses_core(id) on delete set null,
  address_snapshot jsonb not null default '{}'::jsonb,
  primary_branch_id uuid null references public.cc_branches_core(id) on delete set null,
  auto_branch_id uuid null references public.cc_branches_core(id) on delete set null,
  branch_id uuid null references public.cc_branches_core(id) on delete set null,
  area_route_id uuid null references public.cc_area_routes_core(id) on delete set null,
  status text not null default 'waiting' check(status in ('waiting','accepted','dispatched','delivered','cancelled')),
  delivery_when text not null default 'now' check(delivery_when in ('now','later')),
  scheduled_at timestamptz,
  created_at timestamptz not null default now(),
  branch_received_at timestamptz,
  accepted_at timestamptz,
  dispatched_at timestamptz,
  delivered_at timestamptz,
  cancelled_at timestamptz,
  subtotal numeric(12,0) not null default 0,
  delivery_fee numeric(12,0) not null default 0,
  discount numeric(12,0) not null default 0,
  final_total numeric(12,0) not null default 0,
  discount_type text,
  manual_discount_pct numeric(6,2) not null default 0,
  payment text,
  cash_change text,
  eta_base_minutes integer,
  branch_delay_minutes integer not null default 0,
  eta_minutes integer,
  customer_notes text not null default '',
  general_notes text not null default '',
  customer_flags_snapshot jsonb not null default '{}'::jsonb,
  reroute_reason text not null default '',
  reroute_history jsonb not null default '[]'::jsonb,
  override_reason text not null default '',
  cancel_reason text not null default '',
  cancel_details text not null default '',
  revision jsonb,
  updated_at timestamptz not null default now(),
  legacy_payload jsonb not null default '{}'::jsonb
);
create index if not exists cc_orders_core_customer_idx on public.cc_orders_core(customer_id,created_at desc);
create index if not exists cc_orders_core_branch_status_idx on public.cc_orders_core(branch_id,status,created_at desc);
create index if not exists cc_orders_core_source_idx on public.cc_orders_core(source_code,created_at desc);

create table if not exists public.cc_order_items_core (
  id uuid primary key default gen_random_uuid(),
  order_id bigint not null references public.cc_orders_core(id) on delete cascade,
  line_no integer not null,
  menu_item_id uuid null references public.cc_menu_items_core(id) on delete set null,
  sku text not null default '',
  name_snapshot text not null default '',
  category_snapshot text not null default '',
  quantity integer not null default 1 check(quantity > 0),
  base_price numeric(12,0) not null default 0,
  unit_price numeric(12,0) not null default 0,
  line_total numeric(12,0) not null default 0,
  item_note text not null default '',
  modifiers_snapshot jsonb not null default '[]'::jsonb,
  legacy_payload jsonb not null default '{}'::jsonb,
  unique(order_id,line_no)
);
create index if not exists cc_order_items_order_idx on public.cc_order_items_core(order_id,line_no);

create table if not exists public.cc_order_status_events_core (
  id bigserial primary key,
  order_id bigint not null references public.cc_orders_core(id) on delete cascade,
  event_no integer not null,
  status_text text not null,
  occurred_at timestamptz,
  actor_label text,
  legacy_payload jsonb not null default '{}'::jsonb,
  unique(order_id,event_no)
);

create table if not exists public.cc_architecture_snapshots (
  id bigserial primary key,
  snapshot_label text not null,
  captured_at timestamptz not null default now(),
  state jsonb not null
);
insert into public.cc_architecture_snapshots(snapshot_label,state)
select 'pre_customer_ready_core_' || to_char(now(),'YYYYMMDD_HH24MISS'),
       coalesce(jsonb_object_agg(key,value),'{}'::jsonb)
from public.cc_live_state
where key in ('cc6_branches','cc6_customers','cc74_menu','cc76_categories','cc74_item_mods','cc6_avail','cc6_area_routes','cc6_branch_load','cc6_hours','cc6_orders');

do $$
declare t text;
begin
  foreach t in array array[
    'cc_order_channels','cc_branches_core','cc_branch_aliases','cc_branch_operating_state','cc_branch_hours',
    'cc_customers_core','cc_customer_addresses_core','cc_menu_categories_core','cc_menu_items_core',
    'cc_menu_modifier_groups_core','cc_menu_modifier_options_core','cc_branch_item_availability_core',
    'cc_area_routes_core','cc_area_route_backups_core','cc_orders_core','cc_order_items_core','cc_order_status_events_core','cc_architecture_snapshots'
  ] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on table public.%I from anon, authenticated',t);
    execute format('grant all on table public.%I to service_role',t);
  end loop;
end $$;

revoke all on sequence public.cc_architecture_snapshots_id_seq from anon, authenticated;
grant all on sequence public.cc_architecture_snapshots_id_seq to service_role;
revoke all on sequence public.cc_order_status_events_core_id_seq from anon, authenticated;
grant all on sequence public.cc_order_status_events_core_id_seq to service_role;

create or replace function private.cc_customer_id_for_auth(p_auth_user_id uuid)
returns uuid language sql stable security definer set search_path=public,pg_catalog as $$
  select id from public.cc_customers_core where auth_user_id=p_auth_user_id limit 1
$$;
revoke all on function private.cc_customer_id_for_auth(uuid) from public,anon,authenticated;
grant execute on function private.cc_customer_id_for_auth(uuid) to service_role;

