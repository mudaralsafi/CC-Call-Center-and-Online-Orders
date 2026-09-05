-- Staging Customer Web homepage card content management.
-- Homepage artwork is independent from the normalized menu, prices, routing,
-- order creation, and the Call Center configuration.

begin;

create table if not exists public.cc_customer_home_cards (
  channel_code text not null references public.cc_sales_channels(code) on delete cascade,
  id uuid not null default gen_random_uuid(),
  slot_key text not null,
  section_key text not null,
  image_url text not null,
  image_path text,
  alt_text_en text,
  alt_text_ar text,
  target_type text not null default 'none',
  target_value text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (channel_code, id),
  unique (channel_code, slot_key),
  constraint cc_customer_home_cards_slot_format
    check (slot_key ~ '^[a-z][a-z0-9_-]{1,79}$'),
  constraint cc_customer_home_cards_section_check
    check (section_key in ('service','exclusive','category','loyalty','bestseller','deal','banner')),
  constraint cc_customer_home_cards_target_check
    check (target_type in ('none','view','service','category','item','promotion')),
  constraint cc_customer_home_cards_image_nonblank
    check (btrim(image_url) <> ''),
  constraint cc_customer_home_cards_target_value_check
    check (
      (target_type = 'none' and target_value is null)
      or (target_type <> 'none' and nullif(btrim(target_value), '') is not null)
    )
);

create index if not exists cc_customer_home_cards_public_idx
  on public.cc_customer_home_cards(channel_code, section_key, is_active, sort_order);

alter table public.cc_customer_home_cards enable row level security;
revoke all on table public.cc_customer_home_cards from public, anon, authenticated;
grant select, insert, update, delete on table public.cc_customer_home_cards to service_role;

-- The browser can read the finished artwork, but uploads remain behind the
-- existing Admin-only Edge Function and its server-side service credential.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'customer-web-cards',
  'customer-web-cards',
  true,
  8388608,
  array['image/jpeg','image/png','image/webp','image/avif']::text[]
)
on conflict (id) do nothing;

-- Safe starter artwork keeps the Staging homepage usable until the Admin
-- replaces each image with the final artwork containing its own visible text.
insert into public.cc_customer_home_cards (
  channel_code, slot_key, section_key, image_url, alt_text_en, alt_text_ar,
  target_type, target_value, sort_order, is_active
)
values
  ('customer_web','service-delivery','service','https://city-center-customer-web-staging.netlify.app/assets/mockup/service-delivery.png','Delivery','التوصيل','service','delivery',10,true),
  ('customer_web','service-car-delivery','service','https://city-center-customer-web-staging.netlify.app/assets/mockup/service-car-delivery.png','Car delivery','توصيل للسيارة','none',null,20,true),
  ('customer_web','service-pickup','service','https://city-center-customer-web-staging.netlify.app/assets/mockup/service-pickup.png','Pickup','الاستلام','service','pickup',30,true),
  ('customer_web','exclusive-1','exclusive','https://city-center-customer-web-staging.netlify.app/assets/mockup/offer-family.png','Exclusive offer','عرض حصري','view','offers',10,true),
  ('customer_web','exclusive-2','exclusive','https://city-center-customer-web-staging.netlify.app/assets/mockup/offer-gift.png','Exclusive offer','عرض حصري','view','offers',20,true),
  ('customer_web','loyalty-1','loyalty','https://city-center-customer-web-staging.netlify.app/assets/mockup/offer-gift.png','City Center rewards','مكافآت سيتي سنتر','view','offers',10,true),
  ('customer_web','banner-favourites','banner','https://city-center-customer-web-staging.netlify.app/assets/mockup/offer-family-clean.png','Favourites','المفضلات','view','menu',10,true),
  ('customer_web','banner-pickup','banner','https://city-center-customer-web-staging.netlify.app/assets/mockup/offer-family.png','Restaurant pickup','الاستلام من المطعم','service','pickup',20,true)
on conflict (channel_code, slot_key) do nothing;

-- Seed category artwork with the first six active customer categories.
insert into public.cc_customer_home_cards (
  channel_code, slot_key, section_key, image_url, alt_text_en, alt_text_ar,
  target_type, target_value, sort_order, is_active
)
select
  'customer_web',
  'category-' || row_number() over (order by category.sort_order, category.name_en),
  'category',
  case (row_number() over (order by category.sort_order, category.name_en) - 1) % 4
    when 0 then 'https://city-center-customer-web-staging.netlify.app/assets/mockup/product-chicken-burger.png'
    when 1 then 'https://city-center-customer-web-staging.netlify.app/assets/mockup/product-twister.png'
    when 2 then 'https://city-center-customer-web-staging.netlify.app/assets/mockup/product-bucket.png'
    else 'https://city-center-customer-web-staging.netlify.app/assets/mockup/product-beef-burger.png'
  end,
  category.name_en,
  category.name_ar,
  'category',
  category.id::text,
  (row_number() over (order by category.sort_order, category.name_en) * 10)::integer,
  true
from public.cc_channel_menu_categories category
where category.channel_code = 'customer_web' and category.is_active
order by category.sort_order, category.name_en
limit 6
on conflict (channel_code, slot_key) do nothing;

-- Bestseller and deal cards link to real products, while the visual content is
-- entirely contained in the card image. Secure quote/create-order still reads
-- the current database price rather than trusting any price drawn in artwork.
with ranked_items as (
  select item.*,
         row_number() over (order by item.sort_order, item.name_en) as position
  from public.cc_channel_menu_items item
  where item.channel_code = 'customer_web' and item.is_active
)
insert into public.cc_customer_home_cards (
  channel_code, slot_key, section_key, image_url, alt_text_en, alt_text_ar,
  target_type, target_value, sort_order, is_active
)
select
  'customer_web',
  section.section_key || '-' || ranked.position,
  section.section_key,
  case (ranked.position - 1) % 4
    when 0 then 'https://city-center-customer-web-staging.netlify.app/assets/mockup/product-chicken-burger.png'
    when 1 then 'https://city-center-customer-web-staging.netlify.app/assets/mockup/product-twister.png'
    when 2 then 'https://city-center-customer-web-staging.netlify.app/assets/mockup/product-bucket.png'
    else 'https://city-center-customer-web-staging.netlify.app/assets/mockup/product-beef-burger.png'
  end,
  ranked.name_en,
  ranked.name_ar,
  'item',
  ranked.id::text,
  (ranked.position * 10)::integer,
  true
from ranked_items ranked
cross join (values ('bestseller'), ('deal')) as section(section_key)
where ranked.position <= 4
on conflict (channel_code, slot_key) do nothing;

commit;
