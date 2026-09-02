-- Exported from the LIVE Supabase migration history.
-- Version: 20260814081622
-- Name: city_center_live_test_backend

create table if not exists public.cc_live_state (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.cc_credentials (
  role text not null,
  branch text not null default '',
  salt_b64 text not null,
  hash_b64 text not null,
  iterations integer not null default 210000,
  created_at timestamptz not null default now(),
  primary key (role, branch)
);

create table if not exists public.cc_sessions (
  token_hash text primary key,
  role text not null,
  branch text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table if not exists public.cc_counters (
  name text primary key,
  value bigint not null
);

alter table public.cc_live_state enable row level security;
alter table public.cc_credentials enable row level security;
alter table public.cc_sessions enable row level security;
alter table public.cc_counters enable row level security;

revoke all on public.cc_live_state from public, anon, authenticated;
revoke all on public.cc_credentials from public, anon, authenticated;
revoke all on public.cc_sessions from public, anon, authenticated;
revoke all on public.cc_counters from public, anon, authenticated;

grant select, insert, update, delete on public.cc_live_state to service_role;
grant select, insert, update, delete on public.cc_credentials to service_role;
grant select, insert, update, delete on public.cc_sessions to service_role;
grant select, insert, update on public.cc_counters to service_role;

create or replace function public.cc_next_counter(counter_name text)
returns bigint
language sql
security invoker
set search_path = public
as $$
  update public.cc_counters
     set value = value + 1
   where name = counter_name
  returning value;
$$;

revoke all on function public.cc_next_counter(text) from public, anon, authenticated;
grant execute on function public.cc_next_counter(text) to service_role;

create index if not exists cc_live_state_updated_at_idx
  on public.cc_live_state(updated_at);

create index if not exists cc_sessions_expires_at_idx
  on public.cc_sessions(expires_at);

insert into public.cc_credentials(role, branch, salt_b64, hash_b64, iterations)
values
('Call Center', '', 'YOUR_PASSWORD_SALT_B64_HERE', 'YOUR_PASSWORD_HASH_B64_HERE', 210000),
('Branch', '*', 'YOUR_PASSWORD_SALT_B64_HERE', 'YOUR_PASSWORD_HASH_B64_HERE', 210000),
('Admin', '', 'YOUR_PASSWORD_SALT_B64_HERE', 'YOUR_PASSWORD_HASH_B64_HERE', 210000)
on conflict (role, branch) do update set
  salt_b64 = excluded.salt_b64,
  hash_b64 = excluded.hash_b64,
  iterations = excluded.iterations;

insert into public.cc_counters(name, value)
values ('order_no', 12000), ('complaint_no', 1000)
on conflict (name) do nothing;

insert into public.cc_live_state(key, value)
values
('cc_live_schema_version', '1'::jsonb),
('cc74_menu', '[{"sku":"CC-1001","name":"Chicken Shawarma","category":"Shawarma","price":6000,"defaultColor":"#111827"},{"sku":"CC-1002","name":"Beef Shawarma","category":"Shawarma","price":6500,"defaultColor":"#111827"},{"sku":"CC-1003","name":"Arabic Shawarma","category":"Shawarma","price":7000,"defaultColor":"#111827"},{"sku":"CC-1004","name":"Shawarma Saj","category":"Shawarma","price":7500,"defaultColor":"#111827"},{"sku":"CC-1005","name":"Double Shawarma","category":"Shawarma","price":8000,"defaultColor":"#111827"},{"sku":"CC-1006","name":"Shawarma Meal","category":"Shawarma","price":8500,"defaultColor":"#111827"},{"sku":"CC-1007","name":"Shawarma Box","category":"Shawarma","price":9000,"defaultColor":"#111827"},{"sku":"CC-1008","name":"Chicken Burger","category":"Burgers","price":6500,"defaultColor":"#7f1d1d"},{"sku":"CC-1009","name":"Beef Burger","category":"Burgers","price":7000,"defaultColor":"#7f1d1d"},{"sku":"CC-1010","name":"Cheese Burger","category":"Burgers","price":7500,"defaultColor":"#7f1d1d"},{"sku":"CC-1011","name":"Double Beef Burger","category":"Burgers","price":8000,"defaultColor":"#7f1d1d"},{"sku":"CC-1012","name":"Double Chicken Burger","category":"Burgers","price":8500,"defaultColor":"#7f1d1d"},{"sku":"CC-1013","name":"Spicy Chicken Burger","category":"Burgers","price":9000,"defaultColor":"#7f1d1d"},{"sku":"CC-1014","name":"Mushroom Burger","category":"Burgers","price":9500,"defaultColor":"#7f1d1d"},{"sku":"CC-1015","name":"2 Pc Chicken Meal","category":"Fried Chicken","price":9000,"defaultColor":"#1f2937"},{"sku":"CC-1016","name":"3 Pc Chicken Meal","category":"Fried Chicken","price":9500,"defaultColor":"#1f2937"},{"sku":"CC-1017","name":"4 Pc Chicken Meal","category":"Fried Chicken","price":10000,"defaultColor":"#1f2937"},{"sku":"CC-1018","name":"6 Pc Chicken Bucket","category":"Fried Chicken","price":10500,"defaultColor":"#1f2937"},{"sku":"CC-1019","name":"9 Pc Chicken Bucket","category":"Fried Chicken","price":11000,"defaultColor":"#1f2937"},{"sku":"CC-1020","name":"12 Pc Chicken Bucket","category":"Fried Chicken","price":11500,"defaultColor":"#1f2937"},{"sku":"CC-1021","name":"Spicy Chicken Meal","category":"Fried Chicken","price":12000,"defaultColor":"#1f2937"},{"sku":"CC-1022","name":"Margherita Pizza","category":"Pizza","price":10000,"defaultColor":"#78350f"},{"sku":"CC-1023","name":"Pepperoni Pizza","category":"Pizza","price":10500,"defaultColor":"#78350f"},{"sku":"CC-1024","name":"Chicken Pizza","category":"Pizza","price":11000,"defaultColor":"#78350f"},{"sku":"CC-1025","name":"BBQ Chicken Pizza","category":"Pizza","price":11500,"defaultColor":"#78350f"},{"sku":"CC-1026","name":"Vegetable Pizza","category":"Pizza","price":12000,"defaultColor":"#78350f"},{"sku":"CC-1027","name":"Four Cheese Pizza","category":"Pizza","price":12500,"defaultColor":"#78350f"},{"sku":"CC-1028","name":"Supreme Pizza","category":"Pizza","price":13000,"defaultColor":"#78350f"},{"sku":"CC-1029","name":"Zinger","category":"Sandwiches","price":6500,"defaultColor":"#374151"},{"sku":"CC-1030","name":"Escalope","category":"Sandwiches","price":7000,"defaultColor":"#374151"},{"sku":"CC-1031","name":"Chicken Fillet","category":"Sandwiches","price":7500,"defaultColor":"#374151"},{"sku":"CC-1032","name":"Steak Sandwich","category":"Sandwiches","price":8000,"defaultColor":"#374151"},{"sku":"CC-1033","name":"Club Sandwich","category":"Sandwiches","price":8500,"defaultColor":"#374151"},{"sku":"CC-1034","name":"Crispy Chicken","category":"Sandwiches","price":9000,"defaultColor":"#374151"},{"sku":"CC-1035","name":"Italian Saj","category":"Sandwiches","price":9500,"defaultColor":"#374151"},{"sku":"CC-1036","name":"Zinger Meal","category":"Meals","price":9000,"defaultColor":"#3f3f46"},{"sku":"CC-1037","name":"Burger Meal","category":"Meals","price":9500,"defaultColor":"#3f3f46"},{"sku":"CC-1038","name":"Shawarma Meal Plus","category":"Meals","price":10000,"defaultColor":"#3f3f46"},{"sku":"CC-1039","name":"Family Meal 1","category":"Meals","price":10500,"defaultColor":"#3f3f46"},{"sku":"CC-1040","name":"Family Meal 2","category":"Meals","price":11000,"defaultColor":"#3f3f46"},{"sku":"CC-1041","name":"Combo Meal","category":"Meals","price":11500,"defaultColor":"#3f3f46"},{"sku":"CC-1042","name":"City Center Meal","category":"Meals","price":12000,"defaultColor":"#3f3f46"},{"sku":"CC-1043","name":"Small Fries","category":"Fries & Sides","price":3000,"defaultColor":"#292524"},{"sku":"CC-1044","name":"Medium Fries","category":"Fries & Sides","price":3500,"defaultColor":"#292524"},{"sku":"CC-1045","name":"Large Fries","category":"Fries & Sides","price":4000,"defaultColor":"#292524"},{"sku":"CC-1046","name":"Curly Fries","category":"Fries & Sides","price":4500,"defaultColor":"#292524"},{"sku":"CC-1047","name":"Cheese Fries","category":"Fries & Sides","price":5000,"defaultColor":"#292524"},{"sku":"CC-1048","name":"Loaded Fries","category":"Fries & Sides","price":5500,"defaultColor":"#292524"},{"sku":"CC-1049","name":"Potato Wedges","category":"Fries & Sides","price":6000,"defaultColor":"#292524"},{"sku":"CC-1050","name":"Mozzarella Sticks","category":"Appetizers","price":4500,"defaultColor":"#111827"},{"sku":"CC-1051","name":"Chicken Strips","category":"Appetizers","price":5000,"defaultColor":"#111827"},{"sku":"CC-1052","name":"Onion Rings","category":"Appetizers","price":5500,"defaultColor":"#111827"},{"sku":"CC-1053","name":"Jalapeno Bites","category":"Appetizers","price":6000,"defaultColor":"#111827"},{"sku":"CC-1054","name":"Chicken Wings","category":"Appetizers","price":6500,"defaultColor":"#111827"},{"sku":"CC-1055","name":"Garlic Bread","category":"Appetizers","price":7000,"defaultColor":"#111827"},{"sku":"CC-1056","name":"Cheese Balls","category":"Appetizers","price":7500,"defaultColor":"#111827"},{"sku":"CC-1057","name":"Coleslaw","category":"Salads","price":3500,"defaultColor":"#7f1d1d"},{"sku":"CC-1058","name":"Caesar Salad","category":"Salads","price":4000,"defaultColor":"#7f1d1d"},{"sku":"CC-1059","name":"Chicken Caesar","category":"Salads","price":4500,"defaultColor":"#7f1d1d"},{"sku":"CC-1060","name":"Garden Salad","category":"Salads","price":5000,"defaultColor":"#7f1d1d"},{"sku":"CC-1061","name":"Greek Salad","category":"Salads","price":5500,"defaultColor":"#7f1d1d"},{"sku":"CC-1062","name":"Corn Salad","category":"Salads","price":6000,"defaultColor":"#7f1d1d"},{"sku":"CC-1063","name":"Small Side Salad","category":"Salads","price":6500,"defaultColor":"#7f1d1d"},{"sku":"CC-1064","name":"Garlic Sauce","category":"Sauces","price":750,"defaultColor":"#1f2937"},{"sku":"CC-1065","name":"Ranch","category":"Sauces","price":1000,"defaultColor":"#1f2937"},{"sku":"CC-1066","name":"Honey Mustard","category":"Sauces","price":1250,"defaultColor":"#1f2937"},{"sku":"CC-1067","name":"Signature Sauce","category":"Sauces","price":1500,"defaultColor":"#1f2937"},{"sku":"CC-1068","name":"BBQ Sauce","category":"Sauces","price":1750,"defaultColor":"#1f2937"},{"sku":"CC-1069","name":"Spicy Sauce","category":"Sauces","price":2000,"defaultColor":"#1f2937"},{"sku":"CC-1070","name":"Cheese Sauce","category":"Sauces","price":2250,"defaultColor":"#1f2937"},{"sku":"CC-1071","name":"Pepsi","category":"Drinks","price":1500,"defaultColor":"#78350f"},{"sku":"CC-1072","name":"Diet Pepsi","category":"Drinks","price":1750,"defaultColor":"#78350f"},{"sku":"CC-1073","name":"7UP","category":"Drinks","price":2000,"defaultColor":"#78350f"},{"sku":"CC-1074","name":"Mirinda","category":"Drinks","price":2250,"defaultColor":"#78350f"},{"sku":"CC-1075","name":"Water","category":"Drinks","price":2500,"defaultColor":"#78350f"},{"sku":"CC-1076","name":"Orange Juice","category":"Drinks","price":2750,"defaultColor":"#78350f"},{"sku":"CC-1077","name":"Ayran","category":"Drinks","price":3000,"defaultColor":"#78350f"},{"sku":"CC-1078","name":"Kids Burger Meal","category":"Kids","price":6500,"defaultColor":"#374151"},{"sku":"CC-1079","name":"Kids Chicken Meal","category":"Kids","price":7000,"defaultColor":"#374151"},{"sku":"CC-1080","name":"Kids Nuggets Meal","category":"Kids","price":7500,"defaultColor":"#374151"},{"sku":"CC-1081","name":"Kids Shawarma Meal","category":"Kids","price":8000,"defaultColor":"#374151"},{"sku":"CC-1082","name":"Kids Pizza Meal","category":"Kids","price":8500,"defaultColor":"#374151"},{"sku":"CC-1083","name":"Kids Strips Meal","category":"Kids","price":9000,"defaultColor":"#374151"},{"sku":"CC-1084","name":"Kids Mini Meal","category":"Kids","price":9500,"defaultColor":"#374151"},{"sku":"CC-1085","name":"Chocolate Cake","category":"Desserts","price":3500,"defaultColor":"#3f3f46"},{"sku":"CC-1086","name":"Cheesecake","category":"Desserts","price":4000,"defaultColor":"#3f3f46"},{"sku":"CC-1087","name":"Brownie","category":"Desserts","price":4500,"defaultColor":"#3f3f46"},{"sku":"CC-1088","name":"Donut","category":"Desserts","price":5000,"defaultColor":"#3f3f46"},{"sku":"CC-1089","name":"Ice Cream","category":"Desserts","price":5500,"defaultColor":"#3f3f46"},{"sku":"CC-1090","name":"Cookie","category":"Desserts","price":6000,"defaultColor":"#3f3f46"},{"sku":"CC-1091","name":"Dessert Box","category":"Desserts","price":6500,"defaultColor":"#3f3f46"},{"sku":"CC-1092","name":"Chicken Rice","category":"Rice","price":7000,"defaultColor":"#292524"},{"sku":"CC-1093","name":"Spicy Rice","category":"Rice","price":7500,"defaultColor":"#292524"},{"sku":"CC-1094","name":"Rizo Rice","category":"Rice","price":8000,"defaultColor":"#292524"},{"sku":"CC-1095","name":"Rice Bowl","category":"Rice","price":8500,"defaultColor":"#292524"},{"sku":"CC-1096","name":"Chicken Rizo","category":"Rice","price":9000,"defaultColor":"#292524"},{"sku":"CC-1097","name":"Rice Family Box","category":"Rice","price":9500,"defaultColor":"#292524"},{"sku":"CC-1098","name":"Extra Rice","category":"Rice","price":10000,"defaultColor":"#292524"},{"sku":"CC-1099","name":"Chicken Lasagna","category":"Pasta","price":8000,"defaultColor":"#111827"},{"sku":"CC-1100","name":"Beef Lasagna","category":"Pasta","price":8500,"defaultColor":"#111827"},{"sku":"CC-1101","name":"Penne Alfredo","category":"Pasta","price":9000,"defaultColor":"#111827"},{"sku":"CC-1102","name":"Penne Arrabbiata","category":"Pasta","price":9500,"defaultColor":"#111827"},{"sku":"CC-1103","name":"Spaghetti Bolognese","category":"Pasta","price":10000,"defaultColor":"#111827"},{"sku":"CC-1104","name":"Chicken Pasta","category":"Pasta","price":10500,"defaultColor":"#111827"},{"sku":"CC-1105","name":"Pasta Family Tray","category":"Pasta","price":11000,"defaultColor":"#111827"}]'::jsonb),
('cc76_categories', '["Shawarma","Burgers","Fried Chicken","Pizza","Sandwiches","Meals","Fries & Sides","Appetizers","Salads","Sauces","Drinks","Kids","Desserts","Rice","Pasta"]'::jsonb),
('cc74_item_mods', '{}'::jsonb),
('cc6_customers', '{"00000000000":{"phone":"00000000000","firstName":"Sample","lastName":"Customer","vip":true,"blacklist":false,"blacklistReasonType":"","blacklistReason":"","allergy":true,"allergyType":"Peanuts","allergyDetails":"","notes":"Call before arrival.","addresses":[{"id":"demo1","label":"Home","city":"Sample City","area":"Sample Area","street":"Sample Street","details":"Sample address"},{"id":"demo2","label":"Office","city":"Sample City","area":"Sample Area 2","street":"Sample Street 2","details":"Sample address"}],"flagAudit":[]}}'::jsonb),
('cc6_area_routes', '[{"id":"ar_demo_mansour","area":"Mansour","name":"Mansour","branch":"Harithiya","fee":2000,"eta":45,"backupMode":"auto","backups":[{"branch":"Baghdad Mall","rank":1},{"branch":"Saydia","rank":2}]},{"id":"ar_demo_karrada","area":"Karrada","name":"Karrada","branch":"Jadriya Mall","fee":2000,"eta":45,"backupMode":"auto","backups":[{"branch":"Baghdad Mall","rank":1},{"branch":"Naseem","rank":2}]}]'::jsonb),
('cc6_orders', '[]'::jsonb),
('cc6_complaints', '[]'::jsonb),
('cc6_audit', '[]'::jsonb),
('cc6_avail', '{}'::jsonb),
('cc6_branch_load', '{}'::jsonb),
('cc6_hours', '{}'::jsonb),
('cc6_layout', '{}'::jsonb)
on conflict (key) do nothing;

