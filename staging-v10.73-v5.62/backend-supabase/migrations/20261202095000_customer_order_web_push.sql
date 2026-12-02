begin;

create table public.cc_customer_push_devices (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.cc_customers_core(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth_key text not null,
  updated_at timestamptz not null default now()
);
create index cc_customer_push_devices_customer_idx on public.cc_customer_push_devices(customer_id);

create table private.cc_customer_push_queue (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null references public.cc_customer_push_devices(id) on delete cascade,
  order_id text not null,
  order_status text not null,
  queued_at timestamptz not null default now(),
  next_attempt_at timestamptz not null default now(),
  attempts integer not null default 0,
  unique (device_id, order_id)
);
create index cc_customer_push_queue_due_idx on private.cc_customer_push_queue(next_attempt_at);

alter table public.cc_customer_push_devices enable row level security;
alter table private.cc_customer_push_queue enable row level security;
revoke all on public.cc_customer_push_devices, private.cc_customer_push_queue from public, anon, authenticated;
grant select, insert, update, delete on public.cc_customer_push_devices, private.cc_customer_push_queue to service_role;

create function private.cc_queue_customer_push()
returns trigger language plpgsql security definer set search_path = ''
as $function$
begin
  if new.source_code = 'customer_web' and new.customer_id is not null
     and new.status is distinct from old.status then
    insert into private.cc_customer_push_queue(device_id, order_id, order_status)
    select id, coalesce(nullif(new.order_no, ''), new.order_id), new.status
    from public.cc_customer_push_devices where customer_id = new.customer_id
    on conflict (device_id, order_id) do update set
      id = excluded.id, order_status = excluded.order_status, queued_at = excluded.queued_at,
      next_attempt_at = excluded.next_attempt_at, attempts = 0;
  end if;
  return new;
end;
$function$;
revoke all on function private.cc_queue_customer_push() from public, anon, authenticated;

create trigger cc_queue_customer_push after update of status on public.cc_orders
for each row execute function private.cc_queue_customer_push();

create function public.cc_claim_customer_push_v1()
returns table(id uuid, device_id uuid, endpoint text, p256dh text, auth_key text, order_id text, order_status text, attempts int)
language sql set search_path = ''
as $function$
  with due as (
    select q.id from private.cc_customer_push_queue q
    where q.next_attempt_at <= now() and q.attempts < 5 and q.queued_at > now() - interval '1 hour'
    order by q.queued_at, q.id limit 24 for update skip locked
  ), held as (
    update private.cc_customer_push_queue q
    set attempts = q.attempts + 1, next_attempt_at = now() + interval '90 seconds'
    from due where due.id = q.id returning q.*
  )
  select held.id, held.device_id, d.endpoint, d.p256dh, d.auth_key, held.order_id, held.order_status, held.attempts
  from held join public.cc_customer_push_devices d on d.id = held.device_id;
$function$;

create function public.cc_finish_customer_push_v1(p_id uuid, p_attempt int, p_outcome text)
returns void language plpgsql set search_path = ''
as $function$
begin
  if p_outcome = 'expired-device' then
    delete from public.cc_customer_push_devices d using private.cc_customer_push_queue q
    where q.id = p_id and q.attempts = p_attempt and q.device_id = d.id;
  elsif p_outcome = 'delivered' or p_outcome = 'discarded' or p_attempt >= 5 then
    delete from private.cc_customer_push_queue where id = p_id and attempts = p_attempt;
  else
    update private.cc_customer_push_queue set next_attempt_at = now() + make_interval(secs => 30.0 * p_attempt)
    where id = p_id and attempts = p_attempt;
  end if;
end;
$function$;

revoke all on function public.cc_claim_customer_push_v1(),
  public.cc_finish_customer_push_v1(uuid,int,text) from public, anon, authenticated;
grant execute on function public.cc_claim_customer_push_v1(),
  public.cc_finish_customer_push_v1(uuid,int,text) to service_role;

create extension if not exists pg_net;

create function private.cc_schedule_customer_push()
returns void language plpgsql security definer set search_path = ''
as $function$
declare
  endpoint_url text;
  worker_secret text;
begin
  delete from private.cc_customer_push_queue where queued_at <= now() - interval '1 hour';
  if not exists(select 1 from private.cc_customer_push_queue where next_attempt_at <= now() and attempts < 5) then return; end if;
  select decrypted_secret into endpoint_url from vault.decrypted_secrets where name = 'cc_customer_push_worker_url';
  select decrypted_secret into worker_secret from vault.decrypted_secrets where name = 'cc_customer_push_worker_key';
  if endpoint_url is null or worker_secret is null then return; end if;
  perform net.http_post(url := endpoint_url, body := '{}'::jsonb,
    headers := jsonb_build_object('content-type', 'application/json', 'x-city-center-worker', worker_secret),
    timeout_milliseconds := 30000);
end;
$function$;
revoke all on function private.cc_schedule_customer_push() from public, anon, authenticated;
select cron.schedule('cc-customer-web-push', '20 seconds', 'select private.cc_schedule_customer_push()');

commit;
