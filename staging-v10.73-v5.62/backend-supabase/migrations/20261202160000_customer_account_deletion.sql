begin;

-- The restaurant's customer identity, order snapshots and promotion history remain intact.
-- A later registration with the same verified number starts a new website history.
alter table public.cc_customers_core add column website_history_after timestamptz;

create function private.cc_start_returning_website_history()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.website_history_after := clock_timestamp();
  return new;
end;
$$;
revoke all on function private.cc_start_returning_website_history() from public, anon, authenticated;
create trigger cc_start_returning_website_history before update of auth_user_id on public.cc_customers_core
for each row when (old.website_history_after is not null and old.auth_user_id is null and new.auth_user_id is not null)
execute function private.cc_start_returning_website_history();

create function public.cc_delete_my_website_account_v1()
returns boolean language plpgsql security definer set search_path = ''
as $$
declare
  p_user_id uuid := auth.uid();
  p_session_id uuid := (auth.jwt()->>'session_id')::uuid;
  customer_key uuid;
begin
  if p_user_id is null or p_session_id is null then
    raise exception 'A current customer session is required' using errcode = '42501';
  end if;
  perform 1 from auth.users where id = p_user_id for update;
  if not found then return true; end if;
  if not exists (select 1 from auth.sessions where id = p_session_id and user_id = p_user_id) then
    raise exception 'A current customer session is required' using errcode = '42501';
  end if;
  select id into strict customer_key from public.cc_customers_core where auth_user_id = p_user_id for update;
  delete from public.cc_customer_push_devices where customer_id = customer_key;
  delete from public.cc_customer_addresses_core where customer_id = customer_key;
  update public.cc_customers_core
    set auth_user_id = null, website_history_after = clock_timestamp(),
        website_birth_date = null, website_gender = null, updated_at = clock_timestamp()
    where id = customer_key;
  delete from auth.users where id = p_user_id;
  return true;
end;
$$;
revoke all on function public.cc_delete_my_website_account_v1() from public, anon;
grant execute on function public.cc_delete_my_website_account_v1() to authenticated;

create or replace function public.cc_customer_order_history_page_v1(
  p_customer_id uuid, p_before_at timestamptz default null, p_before_source integer default null,
  p_before_id text default null, p_order_nos text[] default null
)
returns table (page_at timestamptz, page_source integer, page_id text, data jsonb)
language sql stable security invoker set search_path = ''
as $$
  select h.* from private.cc_read_customer_order_history_page(
    p_customer_id, p_before_at, p_before_source, p_before_id, p_order_nos
  ) h
  join public.cc_customers_core c on c.id = p_customer_id
  where c.website_history_after is null or h.page_at > c.website_history_after
  order by h.page_at desc, h.page_source desc, h.page_id collate "C" desc;
$$;

create or replace function private.cc_queue_customer_push()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.source_code = 'customer_web' and new.customer_id is not null and new.status is distinct from old.status then
    insert into private.cc_customer_push_queue(device_id, order_id, order_status)
    select d.id, coalesce(nullif(new.order_no, ''), new.order_id), new.status
    from public.cc_customer_push_devices d join public.cc_customers_core c on c.id = d.customer_id
    where c.id = new.customer_id and (c.website_history_after is null or new.created_at > c.website_history_after)
    on conflict (device_id, order_id) do update set
      id = excluded.id, order_status = excluded.order_status, queued_at = excluded.queued_at,
      next_attempt_at = excluded.next_attempt_at, attempts = 0;
  end if;
  return new;
end;
$$;
commit;
