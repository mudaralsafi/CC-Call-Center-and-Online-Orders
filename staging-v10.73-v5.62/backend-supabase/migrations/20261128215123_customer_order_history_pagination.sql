begin;

create index cc_online_order_history_page_idx
  on public.cc_orders (customer_id, created_at desc, order_id collate "C" desc)
  where source_code = 'customer_web';

create index cc_online_order_history_number_idx
  on public.cc_orders (customer_id, (coalesce(nullif(order_no, ''), order_id)))
  where source_code = 'customer_web';

create index cc_imported_order_history_page_idx
  on public.cc_orders_core (customer_id, created_at desc, ((id::text) collate "C") desc);

create function private.cc_read_customer_order_history_page(
  p_customer_id uuid,
  p_before_at timestamptz,
  p_before_source integer,
  p_before_id text,
  p_order_nos text[]
)
returns table (page_at timestamptz, page_source integer, page_id text, data jsonb)
language sql stable security definer set search_path = ''
as $function$
  with normalized as (
    select o.order_id, o.order_no, o.status, o.snapshot, o.created_at, o.updated_at
    from public.cc_orders o
    where o.customer_id = p_customer_id and o.source_code = 'customer_web'
      and o.created_at <= coalesce(p_before_at, 'infinity'::timestamptz)
      and (p_before_at is null or
        (o.created_at, 1, o.order_id collate "C") < (p_before_at, p_before_source, p_before_id collate "C"))
      and (p_order_nos is null or coalesce(nullif(o.order_no, ''), o.order_id) = any (p_order_nos))
    order by o.created_at desc, o.order_id collate "C" desc
    limit 51
  ), imported as (
    select o.id::text as id, o.order_no::text as order_no, o.status,
      o.created_at, o.updated_at, o.delivery_when, o.scheduled_at, o.branch_received_at,
      o.accepted_at, o.dispatched_at, o.delivered_at, o.cancelled_at,
      o.final_total, o.delivery_fee, o.discount, o.eta_minutes, o.legacy_payload
    from public.cc_orders_core o
    where o.customer_id = p_customer_id
      and o.created_at <= coalesce(p_before_at, 'infinity'::timestamptz)
      and (p_before_at is null or
        (o.created_at, 0, o.id::text collate "C") < (p_before_at, p_before_source, p_before_id collate "C"))
      and (p_order_nos is null or o.order_no::text = any (p_order_nos))
      and not exists (
        select 1 from public.cc_orders current_order
        where current_order.customer_id = o.customer_id and current_order.source_code = 'customer_web'
          and coalesce(nullif(current_order.order_no, ''), current_order.order_id) = o.order_no::text
      )
    order by o.created_at desc, o.id::text collate "C" desc
    limit 51
  )
  select combined.page_at, combined.page_source, combined.page_id, combined.data
  from (
    select n.created_at as page_at, 1 as page_source, n.order_id as page_id, pg_catalog.to_jsonb(n) as data
    from normalized n
    union all
    select i.created_at, 0, i.id, pg_catalog.to_jsonb(i)
    from imported i
  ) combined
  order by combined.page_at desc, combined.page_source desc, combined.page_id collate "C" desc
  limit 51;
$function$;

revoke all on function private.cc_read_customer_order_history_page(uuid, timestamptz, integer, text, text[])
  from public, anon, authenticated;
grant usage on schema private to service_role;
grant execute on function private.cc_read_customer_order_history_page(uuid, timestamptz, integer, text, text[])
  to service_role;

create function public.cc_customer_order_history_page_v1(
  p_customer_id uuid,
  p_before_at timestamptz default null,
  p_before_source integer default null,
  p_before_id text default null,
  p_order_nos text[] default null
)
returns table (page_at timestamptz, page_source integer, page_id text, data jsonb)
language sql stable security invoker set search_path = ''
as $function$
  select * from private.cc_read_customer_order_history_page(
    p_customer_id, p_before_at, p_before_source, p_before_id, p_order_nos
  );
$function$;

revoke all on function public.cc_customer_order_history_page_v1(uuid, timestamptz, integer, text, text[])
  from public, anon, authenticated;
grant execute on function public.cc_customer_order_history_page_v1(uuid, timestamptz, integer, text, text[])
  to service_role;

commit;
