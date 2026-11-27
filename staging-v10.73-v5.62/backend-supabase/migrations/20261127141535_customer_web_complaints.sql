create table public.cc_customer_complaints (
  id uuid primary key default gen_random_uuid(),
  reference_no bigint generated always as identity unique,
  customer_id uuid not null references public.cc_customers_core(id) on delete cascade,
  request_id uuid not null,
  category text not null check (category in (
    'delivery-delay', 'missing-or-wrong', 'food-quality', 'driver-behavior', 'app-issue', 'other'
  )),
  details text not null check (char_length(details) between 10 and 500),
  order_no text,
  branch text,
  customer_name text not null,
  contact_phone text not null,
  photo_type text,
  photo_base64 text,
  status text not null default 'new',
  claimed_by uuid,
  claimed_label text,
  claimed_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (customer_id, request_id),
  check (
    (photo_type is null and photo_base64 is null)
    or (photo_type is not null and photo_type in ('image/jpeg', 'image/png', 'image/webp')
      and photo_base64 is not null and char_length(photo_base64) between 4 and 2796204)
  ),
  check (
    (status = 'new' and claimed_by is null and claimed_at is null and resolved_at is null)
    or (status = 'in_progress' and claimed_by is not null and claimed_at is not null and resolved_at is null)
    or (status = 'resolved' and claimed_by is not null and claimed_at is not null and resolved_at is not null)
  )
);

create index cc_customer_complaints_active_idx
  on public.cc_customer_complaints (created_at desc, id desc)
  where status in ('new', 'in_progress');
create index cc_customer_complaints_status_idx
  on public.cc_customer_complaints (status, created_at desc, id desc);

-- Contact details and photos are available only through the customer and staff functions.
alter table public.cc_customer_complaints enable row level security;
revoke all on table public.cc_customer_complaints from public, anon, authenticated;
revoke all on sequence public.cc_customer_complaints_reference_no_seq from public, anon, authenticated;
grant select, insert, update on table public.cc_customer_complaints to service_role;
grant usage on sequence public.cc_customer_complaints_reference_no_seq to service_role;
