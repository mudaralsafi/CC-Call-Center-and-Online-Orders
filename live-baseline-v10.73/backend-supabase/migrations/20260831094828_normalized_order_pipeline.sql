-- City Center normalized order pipeline.
--
-- Goals:
--   * one database row per order (no cross-order write lock)
--   * one durable record per modification with idempotency
--   * optimistic content-version checks without blind retries
--   * exact approved receipt snapshots in a durable print queue
--   * append-only operational events
--   * a compatibility projection matching the existing cc6_orders JSON shape

begin;

create table if not exists public.cc_orders (
  order_id text primary key,
  create_idempotency_key text unique,
  order_no text,
  branch text not null,
  status text not null,
  content_version integer not null default 1,
  snapshot jsonb not null,
  created_at timestamptz not null default pg_catalog.clock_timestamp(),
  updated_at timestamptz not null default pg_catalog.clock_timestamp(),
  updated_by_user_id uuid,
  updated_by_label text,
  updated_by_role text,
  constraint cc_orders_status_check
    check (status in ('waiting','accepted','dispatched','delivered','failed','cancelled')),
  constraint cc_orders_content_version_check check (content_version >= 1),
  constraint cc_orders_snapshot_object_check check (pg_catalog.jsonb_typeof(snapshot) = 'object')
);

create table if not exists public.cc_order_changes (
  change_id text primary key,
  idempotency_key text not null unique,
  order_id text not null references public.cc_orders(order_id) on delete restrict,
  branch text not null,
  base_version integer not null,
  mode text not null,
  required_action text not null,
  status text not null,
  before_snapshot jsonb not null,
  after_snapshot jsonb not null,
  revision jsonb not null default '{}'::jsonb,
  submitted_by_user_id uuid,
  submitted_by_label text,
  submitted_by_role text,
  created_at timestamptz not null default pg_catalog.clock_timestamp(),
  updated_at timestamptz not null default pg_catalog.clock_timestamp(),
  branch_action text,
  branch_action_at timestamptz,
  branch_actor_user_id uuid,
  branch_actor_label text,
  branch_actor_role text,
  applied_at timestamptz,
  rejected_reason text,
  constraint cc_order_changes_base_version_check check (base_version >= 1),
  constraint cc_order_changes_mode_check check (mode in ('waiting','revision','note')),
  constraint cc_order_changes_required_action_check
    check (required_action in ('none','approval','acknowledgement')),
  constraint cc_order_changes_status_check
    check (status in ('pending','applied','rejected','superseded')),
  constraint cc_order_changes_before_object_check
    check (pg_catalog.jsonb_typeof(before_snapshot) = 'object'),
  constraint cc_order_changes_after_object_check
    check (pg_catalog.jsonb_typeof(after_snapshot) = 'object'),
  constraint cc_order_changes_revision_object_check
    check (pg_catalog.jsonb_typeof(revision) = 'object')
);

create table if not exists public.cc_order_events (
  event_id bigint generated always as identity primary key,
  event_key text not null unique,
  order_id text not null references public.cc_orders(order_id) on delete restrict,
  change_id text references public.cc_order_changes(change_id) on delete restrict,
  event_type text not null,
  actor_user_id uuid,
  actor_label text,
  actor_role text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default pg_catalog.clock_timestamp(),
  constraint cc_order_events_payload_object_check check (pg_catalog.jsonb_typeof(payload) = 'object')
);

create table if not exists public.cc_print_jobs (
  job_id text primary key,
  dedupe_key text not null unique,
  order_id text not null references public.cc_orders(order_id) on delete restrict,
  change_id text references public.cc_order_changes(change_id) on delete restrict,
  branch text not null,
  kind text not null,
  order_version integer not null,
  receipt_snapshot jsonb not null,
  status text not null default 'pending',
  attempts integer not null default 0,
  available_at timestamptz not null default pg_catalog.clock_timestamp(),
  claimed_at timestamptz,
  claim_expires_at timestamptz,
  claimed_by_device text,
  printed_at timestamptz,
  last_error text,
  created_at timestamptz not null default pg_catalog.clock_timestamp(),
  updated_at timestamptz not null default pg_catalog.clock_timestamp(),
  constraint cc_print_jobs_kind_check check (kind in ('initial','revision','note','manual')),
  constraint cc_print_jobs_status_check check (status in ('pending','printing','printed')),
  constraint cc_print_jobs_version_check check (order_version >= 1),
  constraint cc_print_jobs_attempts_check check (attempts >= 0),
  constraint cc_print_jobs_snapshot_object_check
    check (pg_catalog.jsonb_typeof(receipt_snapshot) = 'object')
);

create index if not exists cc_orders_branch_status_updated_idx
  on public.cc_orders(branch, status, updated_at desc);
create index if not exists cc_orders_updated_idx
  on public.cc_orders(updated_at);
create index if not exists cc_order_changes_order_created_idx
  on public.cc_order_changes(order_id, created_at desc);
create unique index if not exists cc_order_changes_one_pending_per_order_idx
  on public.cc_order_changes(order_id)
  where status = 'pending';
create index if not exists cc_order_events_order_created_idx
  on public.cc_order_events(order_id, created_at desc);
create index if not exists cc_order_events_change_idx
  on public.cc_order_events(change_id)
  where change_id is not null;
create index if not exists cc_print_jobs_claim_idx
  on public.cc_print_jobs(branch, available_at, created_at)
  where status = 'pending';
create index if not exists cc_print_jobs_order_created_idx
  on public.cc_print_jobs(order_id, created_at desc);
create index if not exists cc_print_jobs_change_idx
  on public.cc_print_jobs(change_id)
  where change_id is not null;

alter table public.cc_orders enable row level security;
alter table public.cc_order_changes enable row level security;
alter table public.cc_order_events enable row level security;
alter table public.cc_print_jobs enable row level security;

revoke all on table public.cc_orders from public, anon, authenticated;
revoke all on table public.cc_order_changes from public, anon, authenticated;
revoke all on table public.cc_order_events from public, anon, authenticated;
revoke all on table public.cc_print_jobs from public, anon, authenticated;
revoke all on sequence public.cc_order_events_event_id_seq from public, anon, authenticated;

create or replace function public.cc_normalize_order_snapshot_v1(
  p_snapshot jsonb,
  p_status text,
  p_version integer
) returns jsonb
language plpgsql
immutable
set search_path = ''
as $function$
declare
  v_snapshot jsonb;
  v_status text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_status, '')));
  v_version integer := greatest(1, coalesce(p_version, 1));
begin
  if pg_catalog.jsonb_typeof(p_snapshot) <> 'object' then
    raise exception 'invalid order snapshot';
  end if;
  if v_status not in ('waiting','accepted','dispatched','delivered','failed','cancelled') then
    raise exception 'invalid order status';
  end if;
  v_snapshot := p_snapshot
    - 'revision'
    - 'revisionAck'
    - 'revisionAckAt'
    - 'noteNotice';
  v_snapshot := pg_catalog.jsonb_set(v_snapshot, '{status}', pg_catalog.to_jsonb(v_status), true);
  v_snapshot := pg_catalog.jsonb_set(v_snapshot, '{contentVersion}', pg_catalog.to_jsonb(v_version), true);
  return v_snapshot;
end
$function$;

create or replace function public.cc_order_projection_one_v1(p_order_id text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $function$
  select case
    when c.change_id is null then o.snapshot
    when c.mode = 'note' then
      o.snapshot || pg_catalog.jsonb_build_object(
        'noteNotice',
        pg_catalog.jsonb_build_object(
          'id', c.change_id,
          'eventId', c.change_id,
          'at', c.created_at,
          'text', coalesce(nullif(c.revision ->> 'note', ''), 'Order notes updated'),
          'by', coalesce(c.submitted_by_label, ''),
          'byRole', coalesce(c.submitted_by_role, '')
        )
      )
    else
      o.snapshot || pg_catalog.jsonb_build_object(
        'revision',
        c.revision || pg_catalog.jsonb_build_object(
          'eventId', c.change_id,
          'id', c.change_id,
          'at', c.created_at,
          'snapshot', c.after_snapshot
        ),
        'revisionAck', false
      )
    end
  from public.cc_orders o
  left join public.cc_order_changes c
    on c.order_id = o.order_id
   and c.status = 'pending'
  where o.order_id = p_order_id
  limit 1
$function$;

create or replace function public.cc_order_projection_state_v1()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $function$
  with projected as (
    select
      o.order_id,
      o.updated_at as order_updated_at,
      c.updated_at as change_updated_at,
      case
        when c.change_id is null then o.snapshot
        when c.mode = 'note' then
          o.snapshot || pg_catalog.jsonb_build_object(
            'noteNotice',
            pg_catalog.jsonb_build_object(
              'id', c.change_id,
              'eventId', c.change_id,
              'at', c.created_at,
              'text', coalesce(nullif(c.revision ->> 'note', ''), 'Order notes updated'),
              'by', coalesce(c.submitted_by_label, ''),
              'byRole', coalesce(c.submitted_by_role, '')
            )
          )
        else
          o.snapshot || pg_catalog.jsonb_build_object(
            'revision',
            c.revision || pg_catalog.jsonb_build_object(
              'eventId', c.change_id,
              'id', c.change_id,
              'at', c.created_at,
              'snapshot', c.after_snapshot
            ),
            'revisionAck', false
          )
      end as snapshot
    from public.cc_orders o
    left join public.cc_order_changes c
      on c.order_id = o.order_id
     and c.status = 'pending'
  )
  select pg_catalog.jsonb_build_object(
    'key', 'cc6_orders',
    'value', coalesce(
      pg_catalog.jsonb_agg(snapshot order by coalesce(snapshot ->> 'createdAt', ''), order_id),
      '[]'::jsonb
    ),
    'updated_at', coalesce(
      greatest(pg_catalog.max(order_updated_at), pg_catalog.max(change_updated_at)),
      '1970-01-01T00:00:00Z'::timestamptz
    )
  )
  from projected
$function$;

-- Initial backfill from the complete legacy array. Pending transport fields are
-- represented separately below and are not kept inside the canonical snapshot.
insert into public.cc_orders(
  order_id,
  order_no,
  branch,
  status,
  content_version,
  snapshot,
  created_at,
  updated_at,
  updated_by_label,
  updated_by_role
)
select
  elem ->> 'id',
  nullif(elem ->> 'orderNo', ''),
  coalesce(elem ->> 'branch', ''),
  case
    when pg_catalog.lower(coalesce(elem ->> 'status', 'waiting'))
      in ('waiting','accepted','dispatched','delivered','failed','cancelled')
    then pg_catalog.lower(coalesce(elem ->> 'status', 'waiting'))
    else 'cancelled'
  end,
  greatest(1, coalesce(nullif(elem ->> 'contentVersion', '')::integer, 1)),
  public.cc_normalize_order_snapshot_v1(
    elem,
    case
      when pg_catalog.lower(coalesce(elem ->> 'status', 'waiting'))
        in ('waiting','accepted','dispatched','delivered','failed','cancelled')
      then pg_catalog.lower(coalesce(elem ->> 'status', 'waiting'))
      else 'cancelled'
    end,
    greatest(1, coalesce(nullif(elem ->> 'contentVersion', '')::integer, 1))
  ),
  coalesce(s.updated_at, pg_catalog.clock_timestamp()),
  coalesce(s.updated_at, pg_catalog.clock_timestamp()),
  'Normalized order backfill',
  'System'
from public.cc_live_state s
cross join lateral pg_catalog.jsonb_array_elements(coalesce(s.value, '[]'::jsonb)) elem
where s.key = 'cc6_orders'
  and coalesce(elem ->> 'id', '') <> ''
on conflict (order_id) do nothing;

-- Preserve genuine active legacy branch actions during the staged cutover.
insert into public.cc_order_changes(
  change_id,
  idempotency_key,
  order_id,
  branch,
  base_version,
  mode,
  required_action,
  status,
  before_snapshot,
  after_snapshot,
  revision,
  submitted_by_label,
  submitted_by_role,
  created_at,
  updated_at
)
select
  coalesce(elem #>> '{revision,eventId}', elem #>> '{revision,id}', elem #>> '{revision,at}', 'legacy-revision:' || (elem ->> 'id')),
  coalesce(elem #>> '{revision,eventId}', elem #>> '{revision,id}', elem #>> '{revision,at}', 'legacy-revision:' || (elem ->> 'id')),
  elem ->> 'id',
  coalesce(elem ->> 'branch', ''),
  greatest(1, coalesce(nullif(elem ->> 'contentVersion', '')::integer, 1)),
  'revision',
  'approval',
  'pending',
  o.snapshot,
  public.cc_normalize_order_snapshot_v1(
    elem #> '{revision,snapshot}',
    o.status,
    greatest(1, coalesce(nullif(elem #>> '{revision,snapshot,contentVersion}', '')::integer, o.content_version))
  ),
  elem -> 'revision',
  coalesce(elem #>> '{revision,by}', 'Legacy agent'),
  coalesce(elem #>> '{revision,byRole}', 'Call Center Agent'),
  coalesce(nullif(elem #>> '{revision,at}', '')::timestamptz, s.updated_at, pg_catalog.clock_timestamp()),
  coalesce(s.updated_at, pg_catalog.clock_timestamp())
from public.cc_live_state s
cross join lateral pg_catalog.jsonb_array_elements(coalesce(s.value, '[]'::jsonb)) elem
join public.cc_orders o on o.order_id = elem ->> 'id'
where s.key = 'cc6_orders'
  and o.status in ('waiting','accepted')
  and pg_catalog.jsonb_typeof(elem -> 'revision') = 'object'
  and pg_catalog.lower(coalesce(elem ->> 'revisionAck', 'false')) <> 'true'
  and pg_catalog.jsonb_typeof(elem #> '{revision,snapshot}') = 'object'
on conflict do nothing;

insert into public.cc_order_changes(
  change_id,
  idempotency_key,
  order_id,
  branch,
  base_version,
  mode,
  required_action,
  status,
  before_snapshot,
  after_snapshot,
  revision,
  submitted_by_label,
  submitted_by_role,
  created_at,
  updated_at
)
select
  coalesce(elem #>> '{noteNotice,eventId}', elem #>> '{noteNotice,id}', elem #>> '{noteNotice,at}', 'legacy-note:' || (elem ->> 'id')),
  coalesce(elem #>> '{noteNotice,eventId}', elem #>> '{noteNotice,id}', elem #>> '{noteNotice,at}', 'legacy-note:' || (elem ->> 'id')),
  elem ->> 'id',
  coalesce(elem ->> 'branch', ''),
  greatest(1, coalesce(nullif(elem ->> 'contentVersion', '')::integer, 1)),
  'note',
  'acknowledgement',
  'pending',
  o.snapshot,
  o.snapshot,
  pg_catalog.jsonb_build_object(
    'eventId', coalesce(elem #>> '{noteNotice,eventId}', elem #>> '{noteNotice,id}', elem #>> '{noteNotice,at}', 'legacy-note:' || (elem ->> 'id')),
    'note', coalesce(elem #>> '{noteNotice,text}', 'Order notes updated'),
    'at', coalesce(elem #>> '{noteNotice,at}', s.updated_at::text),
    'by', coalesce(elem #>> '{noteNotice,by}', 'Legacy agent')
  ),
  coalesce(elem #>> '{noteNotice,by}', 'Legacy agent'),
  coalesce(elem #>> '{noteNotice,byRole}', 'Call Center Agent'),
  coalesce(nullif(elem #>> '{noteNotice,at}', '')::timestamptz, s.updated_at, pg_catalog.clock_timestamp()),
  coalesce(s.updated_at, pg_catalog.clock_timestamp())
from public.cc_live_state s
cross join lateral pg_catalog.jsonb_array_elements(coalesce(s.value, '[]'::jsonb)) elem
join public.cc_orders o on o.order_id = elem ->> 'id'
where s.key = 'cc6_orders'
  and o.status in ('waiting','accepted')
  and pg_catalog.jsonb_typeof(elem -> 'noteNotice') = 'object'
  and not exists (
    select 1 from public.cc_order_changes c
    where c.order_id = o.order_id and c.status = 'pending'
  )
on conflict do nothing;

insert into public.cc_order_events(
  event_key,
  order_id,
  event_type,
  actor_label,
  actor_role,
  payload,
  created_at
)
select
  'import:' || o.order_id,
  o.order_id,
  'order_imported',
  'Normalized order backfill',
  'System',
  pg_catalog.jsonb_build_object('contentVersion', o.content_version, 'status', o.status),
  o.updated_at
from public.cc_orders o
on conflict (event_key) do nothing;

create or replace function public.cc_create_order_v1(
  p_client_request_id text,
  p_order jsonb,
  p_actor text,
  p_actor_user_id uuid default null,
  p_actor_role text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_existing public.cc_orders%rowtype;
  v_order_id text;
  v_order_no text;
  v_status text;
  v_version integer;
  v_snapshot jsonb;
  v_now timestamptz := pg_catalog.clock_timestamp();
begin
  perform pg_catalog.set_config('statement_timeout', '8s', true);
  if coalesce(p_actor_role, '') not in ('Call Center Agent','Admin') then
    raise exception 'Call Center permission required';
  end if;
  if coalesce(pg_catalog.btrim(p_client_request_id), '') = '' then
    raise exception 'client request id is required';
  end if;
  if pg_catalog.jsonb_typeof(p_order) <> 'object' then
    raise exception 'invalid order';
  end if;

  select * into v_existing
  from public.cc_orders
  where create_idempotency_key = p_client_request_id;
  if found then
    return pg_catalog.jsonb_build_object(
      'changed', false,
      'order', public.cc_order_projection_one_v1(v_existing.order_id),
      'updatedAt', v_existing.updated_at
    );
  end if;

  v_order_id := nullif(pg_catalog.btrim(coalesce(p_order ->> 'id', '')), '');
  if v_order_id is null then
    v_order_id := public.cc_next_counter('order_no')::text;
  end if;
  v_order_no := coalesce(
    nullif(pg_catalog.btrim(coalesce(p_order ->> 'orderNo', '')), ''),
    v_order_id
  );
  v_status := pg_catalog.lower(coalesce(p_order ->> 'status', 'waiting'));
  if v_status <> 'waiting' then raise exception 'new order must be waiting'; end if;
  v_version := greatest(1, coalesce(nullif(p_order ->> 'contentVersion', '')::integer, 1));
  v_snapshot := public.cc_normalize_order_snapshot_v1(
    p_order || pg_catalog.jsonb_build_object('id', v_order_id, 'orderNo', v_order_no),
    v_status,
    v_version
  );

  insert into public.cc_orders(
    order_id, create_idempotency_key, order_no, branch, status,
    content_version, snapshot, created_at, updated_at,
    updated_by_user_id, updated_by_label, updated_by_role
  ) values (
    v_order_id, p_client_request_id, v_order_no,
    coalesce(p_order ->> 'branch', ''), v_status,
    v_version, v_snapshot, v_now, v_now,
    p_actor_user_id, p_actor, p_actor_role
  );

  insert into public.cc_order_events(
    event_key, order_id, event_type, actor_user_id, actor_label, actor_role, payload, created_at
  ) values (
    'create:' || p_client_request_id, v_order_id, 'order_created',
    p_actor_user_id, p_actor, p_actor_role,
    pg_catalog.jsonb_build_object('contentVersion', v_version, 'status', v_status),
    v_now
  );

  return pg_catalog.jsonb_build_object(
    'changed', true,
    'order', public.cc_order_projection_one_v1(v_order_id),
    'updatedAt', v_now
  );
exception
  when unique_violation then
    select * into v_existing
    from public.cc_orders
    where create_idempotency_key = p_client_request_id;
    if found then
      return pg_catalog.jsonb_build_object(
        'changed', false,
        'order', public.cc_order_projection_one_v1(v_existing.order_id),
        'updatedAt', v_existing.updated_at
      );
    end if;
    raise;
end
$function$;

create or replace function public.cc_submit_order_change_v1(
  p_order_id text,
  p_expected_status text,
  p_expected_content_version integer,
  p_change_mode text,
  p_snapshot jsonb,
  p_revision jsonb,
  p_idempotency_key text,
  p_actor text,
  p_actor_user_id uuid default null,
  p_actor_role text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_order public.cc_orders%rowtype;
  v_existing public.cc_order_changes%rowtype;
  v_change_id text;
  v_mode text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_change_mode, '')));
  v_expected_status text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_expected_status, '')));
  v_new_version integer;
  v_before jsonb;
  v_after jsonb;
  v_history jsonb;
  v_old_items_without_notes jsonb;
  v_new_items_without_notes jsonb;
  v_key text;
  v_required_action text;
  v_now timestamptz := pg_catalog.clock_timestamp();
begin
  perform pg_catalog.set_config('statement_timeout', '8s', true);
  if coalesce(p_actor_role, '') not in ('Call Center Agent','Admin') then
    raise exception 'Call Center permission required';
  end if;
  if v_mode not in ('waiting','revision','note') then
    raise exception 'invalid edit mode';
  end if;
  if pg_catalog.jsonb_typeof(p_snapshot) <> 'object'
     or pg_catalog.jsonb_typeof(p_revision) <> 'object' then
    raise exception 'invalid order edit';
  end if;
  if coalesce(pg_catalog.btrim(p_idempotency_key), '') = '' then
    raise exception 'idempotency key is required';
  end if;

  select * into v_existing
  from public.cc_order_changes
  where idempotency_key = p_idempotency_key;
  if found then
    if v_existing.order_id <> p_order_id then
      raise exception 'idempotency key belongs to another order';
    end if;
    return pg_catalog.jsonb_build_object(
      'changed', false,
      'changeId', v_existing.change_id,
      'changeStatus', v_existing.status,
      'order', public.cc_order_projection_one_v1(p_order_id),
      'updatedAt', v_existing.updated_at
    );
  end if;

  select * into v_order
  from public.cc_orders
  where order_id = p_order_id
  for update;
  if not found then raise exception 'order not found'; end if;

  if v_order.status <> v_expected_status then
    raise exception 'status conflict: expected %, current %', v_expected_status, v_order.status;
  end if;
  if v_order.content_version <> greatest(1, coalesce(p_expected_content_version, 1)) then
    raise exception 'content conflict: expected version %, current version %',
      p_expected_content_version, v_order.content_version;
  end if;
  if v_order.status not in ('waiting','accepted') then
    raise exception 'order is no longer editable';
  end if;
  if exists (
    select 1 from public.cc_order_changes
    where order_id = p_order_id and status = 'pending'
  ) then
    raise exception 'a previous modification is waiting for branch action';
  end if;

  v_change_id := coalesce(
    nullif(p_revision ->> 'eventId', ''),
    nullif(p_revision ->> 'id', ''),
    p_idempotency_key
  );
  v_before := public.cc_normalize_order_snapshot_v1(
    v_order.snapshot, v_order.status, v_order.content_version
  );

  if v_mode = 'waiting' then
    if v_order.status <> 'waiting' then
      raise exception 'waiting edit lost the acceptance race';
    end if;
    v_new_version := v_order.content_version + 1;
    v_after := public.cc_normalize_order_snapshot_v1(p_snapshot, v_order.status, v_new_version);
    v_history := case
      when pg_catalog.jsonb_typeof(v_after -> 'statusHistory') = 'array'
        then v_after -> 'statusHistory'
      else '[]'::jsonb
    end;
    v_history := v_history || pg_catalog.jsonb_build_array(
      pg_catalog.jsonb_build_object(
        'status', 'waiting order updated before acceptance',
        'at', v_now,
        'by', p_actor,
        'eventId', v_change_id,
        'contentVersion', v_new_version
      )
    );
    v_after := pg_catalog.jsonb_set(v_after, '{statusHistory}', v_history, true);

    insert into public.cc_order_changes(
      change_id, idempotency_key, order_id, branch, base_version,
      mode, required_action, status, before_snapshot, after_snapshot, revision,
      submitted_by_user_id, submitted_by_label, submitted_by_role,
      created_at, updated_at, applied_at
    ) values (
      v_change_id, p_idempotency_key, p_order_id, v_order.branch, v_order.content_version,
      v_mode, 'none', 'applied', v_before, v_after, p_revision,
      p_actor_user_id, p_actor, p_actor_role,
      v_now, v_now, v_now
    );

    update public.cc_orders
       set snapshot = v_after,
           content_version = v_new_version,
           status = v_order.status,
           branch = coalesce(v_after ->> 'branch', v_order.branch),
           order_no = coalesce(nullif(v_after ->> 'orderNo', ''), order_no),
           updated_at = v_now,
           updated_by_user_id = p_actor_user_id,
           updated_by_label = p_actor,
           updated_by_role = p_actor_role
     where order_id = p_order_id;
  else
    if v_order.status <> 'accepted' then
      raise exception 'accepted-order modification requires an accepted order';
    end if;
    v_after := public.cc_normalize_order_snapshot_v1(
      p_snapshot, v_order.status, v_order.content_version
    );

    if v_mode = 'note' then
      select coalesce(pg_catalog.jsonb_agg(value - 'note' order by ord), '[]'::jsonb)
        into v_old_items_without_notes
        from pg_catalog.jsonb_array_elements(coalesce(v_before -> 'items', '[]'::jsonb))
          with ordinality t(value, ord);
      select coalesce(pg_catalog.jsonb_agg(value - 'note' order by ord), '[]'::jsonb)
        into v_new_items_without_notes
        from pg_catalog.jsonb_array_elements(coalesce(v_after -> 'items', '[]'::jsonb))
          with ordinality t(value, ord);
      if v_old_items_without_notes is distinct from v_new_items_without_notes then
        raise exception 'notes-only edit changed item contents';
      end if;
      foreach v_key in array array[
        'address','zoneId','primaryBranch','autoBranch','branch','deviceHealthAware',
        'rerouteReason','overrideReason','branchOverride','deliveryFee','subtotal','discount',
        'discountType','manualDiscountPct','finalTotal','payment','cashChange','deliveryWhen',
        'scheduledAt','etaBase','branchDelayMinutes','eta'
      ] loop
        if (v_before -> v_key) is distinct from (v_after -> v_key) then
          raise exception 'notes-only edit changed %', v_key;
        end if;
      end loop;
      v_required_action := 'acknowledgement';
    else
      v_required_action := 'approval';
    end if;

    insert into public.cc_order_changes(
      change_id, idempotency_key, order_id, branch, base_version,
      mode, required_action, status, before_snapshot, after_snapshot, revision,
      submitted_by_user_id, submitted_by_label, submitted_by_role,
      created_at, updated_at
    ) values (
      v_change_id, p_idempotency_key, p_order_id, v_order.branch, v_order.content_version,
      v_mode, v_required_action, 'pending', v_before, v_after, p_revision,
      p_actor_user_id, p_actor, p_actor_role,
      v_now, v_now
    );
  end if;

  insert into public.cc_order_events(
    event_key, order_id, change_id, event_type,
    actor_user_id, actor_label, actor_role, payload, created_at
  ) values (
    'change-submitted:' || v_change_id,
    p_order_id,
    v_change_id,
    case when v_mode = 'waiting' then 'waiting_order_updated' else 'order_change_submitted' end,
    p_actor_user_id,
    p_actor,
    p_actor_role,
    pg_catalog.jsonb_build_object(
      'mode', v_mode,
      'baseVersion', v_order.content_version,
      'requiredAction', coalesce(v_required_action, 'none')
    ),
    v_now
  ) on conflict (event_key) do nothing;

  return pg_catalog.jsonb_build_object(
    'changed', true,
    'changeId', v_change_id,
    'changeStatus', case when v_mode = 'waiting' then 'applied' else 'pending' end,
    'order', public.cc_order_projection_one_v1(p_order_id),
    'updatedAt', v_now
  );
exception
  when unique_violation then
    select * into v_existing
    from public.cc_order_changes
    where idempotency_key = p_idempotency_key;
    if found and v_existing.order_id = p_order_id then
      return pg_catalog.jsonb_build_object(
        'changed', false,
        'changeId', v_existing.change_id,
        'changeStatus', v_existing.status,
        'order', public.cc_order_projection_one_v1(p_order_id),
        'updatedAt', v_existing.updated_at
      );
    end if;
    raise;
end
$function$;

create or replace function public.cc_ack_order_change_v1(
  p_order_id text,
  p_event_kind text,
  p_change_id text,
  p_actor text,
  p_actor_user_id uuid default null,
  p_actor_role text default null,
  p_actor_branch text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_order public.cc_orders%rowtype;
  v_change public.cc_order_changes%rowtype;
  v_new_version integer;
  v_snapshot jsonb;
  v_history jsonb;
  v_action text;
  v_kind text;
  v_job_id text;
  v_now timestamptz := pg_catalog.clock_timestamp();
begin
  perform pg_catalog.set_config('statement_timeout', '8s', true);
  if coalesce(p_actor_role, '') not in ('Branch Manager','Admin') then
    raise exception 'Branch permission required';
  end if;
  if p_event_kind not in ('revision','note') then
    raise exception 'invalid change acknowledgement kind';
  end if;

  select * into v_order
  from public.cc_orders
  where order_id = p_order_id
  for update;
  if not found then raise exception 'order not found'; end if;
  if p_actor_branch is not null and v_order.branch <> p_actor_branch then
    raise exception 'order belongs to another branch';
  end if;

  select * into v_change
  from public.cc_order_changes
  where change_id = p_change_id
    and order_id = p_order_id
  for update;
  if not found then raise exception 'order change not found'; end if;

  if v_change.status = 'applied' then
    select job_id into v_job_id
    from public.cc_print_jobs
    where change_id = v_change.change_id
    order by created_at desc
    limit 1;
    return pg_catalog.jsonb_build_object(
      'changed', false,
      'order', public.cc_order_projection_one_v1(p_order_id),
      'updatedAt', greatest(v_order.updated_at, v_change.updated_at),
      'printJobId', v_job_id
    );
  end if;
  if v_change.status <> 'pending' then
    raise exception 'order change is no longer pending';
  end if;
  if v_order.status <> 'accepted' then
    raise exception 'order status changed before branch action';
  end if;
  if v_order.content_version <> v_change.base_version then
    raise exception 'order contents changed before branch action';
  end if;
  if (p_event_kind = 'revision' and v_change.required_action <> 'approval')
     or (p_event_kind = 'note' and v_change.required_action <> 'acknowledgement') then
    raise exception 'branch action does not match the pending change';
  end if;

  v_action := case when p_event_kind = 'revision' then 'approved' else 'acknowledged' end;
  v_kind := case when p_event_kind = 'revision' then 'revision' else 'note' end;
  v_new_version := v_order.content_version + 1;
  v_snapshot := public.cc_normalize_order_snapshot_v1(
    v_change.after_snapshot, v_order.status, v_new_version
  );
  v_history := case
    when pg_catalog.jsonb_typeof(v_snapshot -> 'statusHistory') = 'array'
      then v_snapshot -> 'statusHistory'
    else '[]'::jsonb
  end;
  v_history := v_history || pg_catalog.jsonb_build_array(
    pg_catalog.jsonb_build_object(
      'status', case
        when p_event_kind = 'revision' then 'order modification pending branch approval'
        else 'order note pending branch acknowledgement'
      end,
      'at', v_change.created_at,
      'by', coalesce(v_change.submitted_by_label, ''),
      'eventId', v_change.change_id,
      'contentVersion', v_change.base_version
    ),
    pg_catalog.jsonb_build_object(
      'status', case
        when p_event_kind = 'revision' then 'revision approved'
        else 'note acknowledged:' || v_change.change_id
      end,
      'at', v_now,
      'by', p_actor,
      'eventId', v_change.change_id,
      'contentVersion', v_new_version
    )
  );
  v_snapshot := pg_catalog.jsonb_set(v_snapshot, '{statusHistory}', v_history, true);

  update public.cc_orders
     set snapshot = v_snapshot,
         content_version = v_new_version,
         branch = coalesce(v_snapshot ->> 'branch', branch),
         updated_at = v_now,
         updated_by_user_id = p_actor_user_id,
         updated_by_label = p_actor,
         updated_by_role = p_actor_role
   where order_id = p_order_id;

  update public.cc_order_changes
     set status = 'applied',
         branch_action = v_action,
         branch_action_at = v_now,
         branch_actor_user_id = p_actor_user_id,
         branch_actor_label = p_actor,
         branch_actor_role = p_actor_role,
         applied_at = v_now,
         updated_at = v_now
   where change_id = v_change.change_id;

  v_job_id := 'change:' || v_change.change_id;
  insert into public.cc_print_jobs(
    job_id, dedupe_key, order_id, change_id, branch, kind,
    order_version, receipt_snapshot, status, available_at, created_at, updated_at
  ) values (
    v_job_id, v_job_id, p_order_id, v_change.change_id, v_order.branch, v_kind,
    v_new_version, v_snapshot, 'pending', v_now, v_now, v_now
  ) on conflict (dedupe_key) do nothing;

  insert into public.cc_order_events(
    event_key, order_id, change_id, event_type,
    actor_user_id, actor_label, actor_role, payload, created_at
  ) values (
    'change-applied:' || v_change.change_id,
    p_order_id,
    v_change.change_id,
    'order_change_applied',
    p_actor_user_id,
    p_actor,
    p_actor_role,
    pg_catalog.jsonb_build_object(
      'branchAction', v_action,
      'contentVersion', v_new_version,
      'printJobId', v_job_id
    ),
    v_now
  ) on conflict (event_key) do nothing;

  insert into public.cc_order_event_acks(
    event_id, order_id, branch, event_kind,
    acknowledged_at, acknowledged_by_user_id, acknowledged_by_label
  ) values (
    v_change.change_id, p_order_id, v_order.branch, p_event_kind,
    v_now, p_actor_user_id, p_actor
  ) on conflict do nothing;

  return pg_catalog.jsonb_build_object(
    'changed', true,
    'order', public.cc_order_projection_one_v1(p_order_id),
    'updatedAt', v_now,
    'printJobId', v_job_id
  );
end
$function$;

create or replace function public.cc_ack_order_notice_v1(
  p_order_id text,
  p_event_kind text,
  p_event_id text,
  p_actor text,
  p_actor_user_id uuid default null,
  p_actor_role text default null,
  p_actor_branch text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_order public.cc_orders%rowtype;
  v_snapshot jsonb;
  v_history jsonb;
  v_marker text;
  v_now timestamptz := pg_catalog.clock_timestamp();
begin
  perform pg_catalog.set_config('statement_timeout', '8s', true);
  if coalesce(p_actor_role, '') not in ('Branch Manager','Admin') then
    raise exception 'Branch permission required';
  end if;
  if p_event_kind <> 'cancel' then raise exception 'invalid order notice kind'; end if;

  select * into v_order
  from public.cc_orders
  where order_id = p_order_id
  for update;
  if not found then raise exception 'order not found'; end if;
  if p_actor_branch is not null and v_order.branch <> p_actor_branch then
    raise exception 'order belongs to another branch';
  end if;
  if coalesce(v_order.snapshot ->> 'cancelNoticeAt', '') <> p_event_id then
    raise exception 'order cancellation notice changed';
  end if;

  v_snapshot := v_order.snapshot;
  v_history := case
    when pg_catalog.jsonb_typeof(v_snapshot -> 'statusHistory') = 'array'
      then v_snapshot -> 'statusHistory'
    else '[]'::jsonb
  end;
  v_marker := 'cancellation notification acknowledged';
  if exists (
    select 1
    from pg_catalog.jsonb_array_elements(v_history) h
    where h ->> 'status' = v_marker
  ) then
    return pg_catalog.jsonb_build_object(
      'changed', false,
      'order', public.cc_order_projection_one_v1(p_order_id),
      'updatedAt', v_order.updated_at
    );
  end if;

  v_history := v_history || pg_catalog.jsonb_build_array(
    pg_catalog.jsonb_build_object(
      'status', v_marker,
      'at', v_now,
      'by', p_actor,
      'eventId', p_event_id,
      'contentVersion', v_order.content_version
    )
  );
  v_snapshot := pg_catalog.jsonb_set(v_snapshot, '{statusHistory}', v_history, true);

  update public.cc_orders
     set snapshot = v_snapshot,
         updated_at = v_now,
         updated_by_user_id = p_actor_user_id,
         updated_by_label = p_actor,
         updated_by_role = p_actor_role
   where order_id = p_order_id;

  insert into public.cc_order_events(
    event_key, order_id, event_type,
    actor_user_id, actor_label, actor_role, payload, created_at
  ) values (
    'notice-ack:cancel:' || p_order_id || ':' || p_event_id,
    p_order_id,
    'cancellation_acknowledged',
    p_actor_user_id,
    p_actor,
    p_actor_role,
    pg_catalog.jsonb_build_object('eventId', p_event_id),
    v_now
  ) on conflict (event_key) do nothing;

  insert into public.cc_order_event_acks(
    event_id, order_id, branch, event_kind,
    acknowledged_at, acknowledged_by_user_id, acknowledged_by_label
  ) values (
    p_event_id, p_order_id, v_order.branch, 'cancel',
    v_now, p_actor_user_id, p_actor
  ) on conflict do nothing;

  return pg_catalog.jsonb_build_object(
    'changed', true,
    'order', public.cc_order_projection_one_v1(p_order_id),
    'updatedAt', v_now
  );
end
$function$;

create or replace function public.cc_transition_order_v1(
  p_order_id text,
  p_expected_status text,
  p_expected_content_version integer,
  p_new_status text,
  p_actor text,
  p_actor_branch text default null,
  p_reason text default null,
  p_details text default null,
  p_actor_user_id uuid default null,
  p_actor_role text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_order public.cc_orders%rowtype;
  v_snapshot jsonb;
  v_history jsonb;
  v_current text;
  v_new_status text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_new_status, '')));
  v_reason text := pg_catalog.btrim(coalesce(p_reason, ''));
  v_details text := pg_catalog.btrim(coalesce(p_details, ''));
  v_job_id text;
  v_now timestamptz := pg_catalog.clock_timestamp();
begin
  perform pg_catalog.set_config('statement_timeout', '8s', true);
  if v_new_status not in ('accepted','dispatched','delivered','failed','cancelled') then
    raise exception 'invalid target status';
  end if;
  if coalesce(p_actor_role, '') not in ('Branch Manager','Call Center Agent','Admin') then
    raise exception 'role is not allowed to update orders';
  end if;

  select * into v_order
  from public.cc_orders
  where order_id = p_order_id
  for update;
  if not found then raise exception 'order not found'; end if;
  if p_actor_branch is not null and v_order.branch <> p_actor_branch then
    raise exception 'order belongs to another branch';
  end if;
  v_current := v_order.status;

  if v_current = v_new_status then
    if v_new_status = 'accepted' then
      select job_id into v_job_id
      from public.cc_print_jobs
      where dedupe_key = 'initial:' || p_order_id || ':' || v_order.content_version::text;
    end if;
    return pg_catalog.jsonb_build_object(
      'changed', false,
      'order', public.cc_order_projection_one_v1(p_order_id),
      'updatedAt', v_order.updated_at,
      'printJobId', v_job_id
    );
  end if;
  if v_current <> pg_catalog.lower(coalesce(p_expected_status, '')) then
    raise exception 'status conflict: expected %, current %', p_expected_status, v_current;
  end if;
  if v_order.content_version <> greatest(1, coalesce(p_expected_content_version, 1)) then
    raise exception 'order contents changed: refresh and retry the action';
  end if;

  if p_actor_role = 'Branch Manager' then
    if not (
      (v_current = 'waiting' and v_new_status in ('accepted','cancelled')) or
      (v_current = 'accepted' and v_new_status = 'dispatched') or
      (v_current = 'dispatched' and v_new_status in ('delivered','failed'))
    ) then
      raise exception 'branch is not allowed to perform this transition';
    end if;
  elsif p_actor_role = 'Call Center Agent' then
    if v_new_status <> 'cancelled' or v_current not in ('waiting','accepted') then
      raise exception 'call center may only cancel waiting or accepted orders';
    end if;
  else
    if not (
      (v_current = 'waiting' and v_new_status in ('accepted','cancelled')) or
      (v_current = 'accepted' and v_new_status in ('dispatched','cancelled')) or
      (v_current = 'dispatched' and v_new_status in ('delivered','failed','cancelled')) or
      (v_current in ('failed','delivered') and v_new_status = 'cancelled')
    ) then
      raise exception 'invalid admin status transition: % -> %', v_current, v_new_status;
    end if;
  end if;
  if v_new_status in ('cancelled','failed') and v_reason = '' then
    raise exception 'outcome reason is required';
  end if;
  if v_current = 'accepted' and v_new_status = 'dispatched'
     and exists (
       select 1 from public.cc_order_changes
       where order_id = p_order_id and status = 'pending'
     ) then
    raise exception 'acknowledge the pending order change before dispatch';
  end if;

  v_snapshot := public.cc_normalize_order_snapshot_v1(
    v_order.snapshot, v_new_status, v_order.content_version
  );
  v_history := case
    when pg_catalog.jsonb_typeof(v_snapshot -> 'statusHistory') = 'array'
      then v_snapshot -> 'statusHistory'
    else '[]'::jsonb
  end;
  v_history := v_history || pg_catalog.jsonb_build_array(
    pg_catalog.jsonb_build_object(
      'status', case
        when v_new_status = 'cancelled' then 'cancelled: ' || v_reason
        when v_new_status = 'failed' then 'failed delivery: ' || v_reason
        else v_new_status
      end,
      'at', v_now,
      'by', p_actor,
      'contentVersion', v_order.content_version
    )
  );
  v_snapshot := pg_catalog.jsonb_set(v_snapshot, '{statusHistory}', v_history, true);

  if v_new_status = 'accepted' then
    v_snapshot := pg_catalog.jsonb_set(v_snapshot, '{acceptedAt}', pg_catalog.to_jsonb(v_now), true);
  elsif v_new_status = 'dispatched' then
    v_snapshot := pg_catalog.jsonb_set(v_snapshot, '{dispatchedAt}', pg_catalog.to_jsonb(v_now), true);
  elsif v_new_status = 'delivered' then
    v_snapshot := pg_catalog.jsonb_set(v_snapshot, '{deliveredAt}', pg_catalog.to_jsonb(v_now), true);
  elsif v_new_status = 'failed' then
    v_snapshot := pg_catalog.jsonb_set(v_snapshot, '{failedAt}', pg_catalog.to_jsonb(v_now), true);
    v_snapshot := pg_catalog.jsonb_set(v_snapshot, '{failedReason}', pg_catalog.to_jsonb(v_reason), true);
    v_snapshot := pg_catalog.jsonb_set(v_snapshot, '{failedDetails}', pg_catalog.to_jsonb(v_details), true);
    v_snapshot := pg_catalog.jsonb_set(
      v_snapshot, '{deliveryIssue}',
      pg_catalog.to_jsonb(case when v_details = '' then v_reason else v_reason || ': ' || v_details end),
      true
    );
  elsif v_new_status = 'cancelled' then
    v_snapshot := pg_catalog.jsonb_set(v_snapshot, '{cancelledAt}', pg_catalog.to_jsonb(v_now), true);
    v_snapshot := pg_catalog.jsonb_set(v_snapshot, '{cancelNoticeAt}', pg_catalog.to_jsonb(v_now), true);
    v_snapshot := pg_catalog.jsonb_set(v_snapshot, '{cancelReason}', pg_catalog.to_jsonb(v_reason), true);
    v_snapshot := pg_catalog.jsonb_set(v_snapshot, '{cancelDetails}', pg_catalog.to_jsonb(v_details), true);
    update public.cc_order_changes
       set status = 'superseded',
           rejected_reason = 'order cancelled',
           updated_at = v_now
     where order_id = p_order_id
       and status = 'pending';
  end if;

  update public.cc_orders
     set status = v_new_status,
         snapshot = v_snapshot,
         updated_at = v_now,
         updated_by_user_id = p_actor_user_id,
         updated_by_label = p_actor,
         updated_by_role = p_actor_role
   where order_id = p_order_id;

  if v_new_status = 'accepted' then
    v_job_id := 'initial:' || p_order_id || ':' || v_order.content_version::text;
    insert into public.cc_print_jobs(
      job_id, dedupe_key, order_id, branch, kind, order_version,
      receipt_snapshot, status, available_at, created_at, updated_at
    ) values (
      v_job_id, v_job_id, p_order_id, v_order.branch, 'initial', v_order.content_version,
      v_snapshot, 'pending', v_now, v_now, v_now
    ) on conflict (dedupe_key) do nothing;
  end if;

  insert into public.cc_order_events(
    event_key, order_id, event_type,
    actor_user_id, actor_label, actor_role, payload, created_at
  ) values (
    'status:' || p_order_id || ':' || v_current || ':' || v_new_status || ':' || v_order.content_version::text,
    p_order_id,
    'order_status_changed',
    p_actor_user_id,
    p_actor,
    p_actor_role,
    pg_catalog.jsonb_build_object(
      'from', v_current,
      'to', v_new_status,
      'reason', v_reason,
      'details', v_details,
      'contentVersion', v_order.content_version,
      'printJobId', v_job_id
    ),
    v_now
  ) on conflict (event_key) do nothing;

  return pg_catalog.jsonb_build_object(
    'changed', true,
    'order', public.cc_order_projection_one_v1(p_order_id),
    'updatedAt', v_now,
    'printJobId', v_job_id
  );
end
$function$;

create or replace function public.cc_claim_print_jobs_v1(
  p_branch text,
  p_device_id text,
  p_limit integer default 1
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_limit integer := greatest(1, least(coalesce(p_limit, 1), 10));
  v_jobs jsonb;
begin
  perform pg_catalog.set_config('statement_timeout', '8s', true);
  if coalesce(pg_catalog.btrim(p_branch), '') = ''
     or coalesce(pg_catalog.btrim(p_device_id), '') = '' then
    raise exception 'branch and device id are required';
  end if;

  update public.cc_print_jobs
     set status = 'pending',
         claimed_at = null,
         claim_expires_at = null,
         claimed_by_device = null,
         available_at = v_now,
         updated_at = v_now
   where status = 'printing'
     and claim_expires_at < v_now;

  with claimable as (
    select job_id
    from public.cc_print_jobs
    where branch = p_branch
      and status = 'pending'
      and available_at <= v_now
    order by created_at, job_id
    limit v_limit
    for update skip locked
  ),
  claimed as (
    update public.cc_print_jobs j
       set status = 'printing',
           attempts = attempts + 1,
           claimed_at = v_now,
           claim_expires_at = v_now + pg_catalog.make_interval(secs => 90),
           claimed_by_device = p_device_id,
           updated_at = v_now
      from claimable c
     where j.job_id = c.job_id
    returning j.*
  )
  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'jobId', job_id,
        'orderId', order_id,
        'changeId', change_id,
        'branch', branch,
        'kind', kind,
        'orderVersion', order_version,
        'receiptSnapshot', receipt_snapshot,
        'attempts', attempts,
        'claimExpiresAt', claim_expires_at
      )
      order by created_at, job_id
    ),
    '[]'::jsonb
  ) into v_jobs
  from claimed;

  return v_jobs;
end
$function$;

create or replace function public.cc_complete_print_job_v1(
  p_job_id text,
  p_branch text,
  p_device_id text,
  p_success boolean,
  p_error text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_job public.cc_print_jobs%rowtype;
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_retry_seconds integer;
begin
  perform pg_catalog.set_config('statement_timeout', '8s', true);
  select * into v_job
  from public.cc_print_jobs
  where job_id = p_job_id
  for update;
  if not found then raise exception 'print job not found'; end if;
  if v_job.branch <> p_branch then raise exception 'print job belongs to another branch'; end if;
  if v_job.status = 'printed' then
    return pg_catalog.jsonb_build_object(
      'changed', false, 'jobId', v_job.job_id, 'status', v_job.status, 'printedAt', v_job.printed_at
    );
  end if;
  if v_job.status <> 'printing'
     or coalesce(v_job.claimed_by_device, '') <> p_device_id then
    raise exception 'print job is not claimed by this device';
  end if;

  if p_success then
    update public.cc_print_jobs
       set status = 'printed',
           printed_at = v_now,
           claim_expires_at = null,
           last_error = null,
           updated_at = v_now
     where job_id = p_job_id;
    insert into public.cc_order_events(
      event_key, order_id, change_id, event_type, actor_label, actor_role, payload, created_at
    ) values (
      'print-success:' || p_job_id,
      v_job.order_id,
      v_job.change_id,
      'receipt_printed',
      p_device_id,
      'Branch Device',
      pg_catalog.jsonb_build_object(
        'jobId', p_job_id,
        'kind', v_job.kind,
        'attempts', v_job.attempts
      ),
      v_now
    ) on conflict (event_key) do nothing;
  else
    v_retry_seconds := least(
      300,
      (5 * pg_catalog.power(2::numeric, least(v_job.attempts, 6)))::integer
    );
    update public.cc_print_jobs
       set status = 'pending',
           available_at = v_now + pg_catalog.make_interval(secs => v_retry_seconds),
           claimed_at = null,
           claim_expires_at = null,
           claimed_by_device = null,
           last_error = pg_catalog.left(coalesce(p_error, 'Print failed'), 1000),
           updated_at = v_now
     where job_id = p_job_id;
    insert into public.cc_order_events(
      event_key, order_id, change_id, event_type, actor_label, actor_role, payload, created_at
    ) values (
      'print-failure:' || p_job_id || ':' || v_job.attempts::text,
      v_job.order_id,
      v_job.change_id,
      'receipt_print_failed',
      p_device_id,
      'Branch Device',
      pg_catalog.jsonb_build_object(
        'jobId', p_job_id,
        'kind', v_job.kind,
        'attempts', v_job.attempts,
        'retrySeconds', v_retry_seconds,
        'error', pg_catalog.left(coalesce(p_error, 'Print failed'), 1000)
      ),
      v_now
    ) on conflict (event_key) do nothing;
  end if;

  select * into v_job from public.cc_print_jobs where job_id = p_job_id;
  return pg_catalog.jsonb_build_object(
    'changed', true,
    'jobId', v_job.job_id,
    'status', v_job.status,
    'printedAt', v_job.printed_at,
    'availableAt', v_job.available_at
  );
end
$function$;

create or replace function public.cc_rename_order_branch_v1(
  p_old_branch text,
  p_new_branch text,
  p_actor text,
  p_actor_user_id uuid default null,
  p_actor_role text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_count integer;
begin
  if coalesce(p_actor_role, '') <> 'Admin' then
    raise exception 'Admin permission required';
  end if;

  update public.cc_orders
     set branch = p_new_branch,
         snapshot = pg_catalog.jsonb_set(
           pg_catalog.jsonb_set(
             pg_catalog.jsonb_set(snapshot, '{branch}', pg_catalog.to_jsonb(p_new_branch), true),
             '{primaryBranch}',
             case when snapshot ->> 'primaryBranch' = p_old_branch
               then pg_catalog.to_jsonb(p_new_branch)
               else coalesce(snapshot -> 'primaryBranch', 'null'::jsonb)
             end,
             true
           ),
           '{autoBranch}',
           case when snapshot ->> 'autoBranch' = p_old_branch
             then pg_catalog.to_jsonb(p_new_branch)
             else coalesce(snapshot -> 'autoBranch', 'null'::jsonb)
           end,
           true
         ),
         updated_at = v_now,
         updated_by_user_id = p_actor_user_id,
         updated_by_label = p_actor,
         updated_by_role = p_actor_role
   where branch = p_old_branch;
  get diagnostics v_count = row_count;

  update public.cc_orders
     set snapshot = pg_catalog.jsonb_set(snapshot, '{primaryBranch}', pg_catalog.to_jsonb(p_new_branch), true),
         updated_at = v_now,
         updated_by_user_id = p_actor_user_id,
         updated_by_label = p_actor,
         updated_by_role = p_actor_role
   where snapshot ->> 'primaryBranch' = p_old_branch;

  update public.cc_orders
     set snapshot = pg_catalog.jsonb_set(snapshot, '{autoBranch}', pg_catalog.to_jsonb(p_new_branch), true),
         updated_at = v_now,
         updated_by_user_id = p_actor_user_id,
         updated_by_label = p_actor,
         updated_by_role = p_actor_role
   where snapshot ->> 'autoBranch' = p_old_branch;

  update public.cc_orders o
     set snapshot = pg_catalog.jsonb_set(
       o.snapshot,
       '{rerouteHistory}',
       (
         select coalesce(
           pg_catalog.jsonb_agg(
             h.value || pg_catalog.jsonb_build_object(
               'from', case when h.value ->> 'from' = p_old_branch then p_new_branch else h.value ->> 'from' end,
               'to', case when h.value ->> 'to' = p_old_branch then p_new_branch else h.value ->> 'to' end
             ) order by h.ord
           ),
           '[]'::jsonb
         )
         from pg_catalog.jsonb_array_elements(o.snapshot -> 'rerouteHistory') with ordinality h(value, ord)
       ),
       true
     ),
     updated_at = v_now,
     updated_by_user_id = p_actor_user_id,
     updated_by_label = p_actor,
     updated_by_role = p_actor_role
   where pg_catalog.jsonb_typeof(o.snapshot -> 'rerouteHistory') = 'array'
     and exists (
       select 1
       from pg_catalog.jsonb_array_elements(o.snapshot -> 'rerouteHistory') h
       where h ->> 'from' = p_old_branch or h ->> 'to' = p_old_branch
     );

  update public.cc_order_changes
     set branch = p_new_branch, updated_at = v_now
   where branch = p_old_branch;
  update public.cc_print_jobs
     set branch = p_new_branch, updated_at = v_now
   where branch = p_old_branch
     and status <> 'printed';

  return pg_catalog.jsonb_build_object('changed', v_count, 'updatedAt', v_now);
end
$function$;

create or replace function public.cc_order_pipeline_check_v1()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $function$
  with legacy as (
    select elem
    from public.cc_live_state s
    cross join lateral pg_catalog.jsonb_array_elements(coalesce(s.value, '[]'::jsonb)) elem
    where s.key = 'cc6_orders'
  ),
  projected as (
    select public.cc_order_projection_state_v1() -> 'value' as value
  )
  select pg_catalog.jsonb_build_object(
    'legacyCount', (select pg_catalog.count(*) from legacy),
    'normalizedCount', (select pg_catalog.count(*) from public.cc_orders),
    'projectionCount', (select pg_catalog.jsonb_array_length(value) from projected),
    'missingNormalizedIds', (
      select coalesce(pg_catalog.jsonb_agg(l.elem ->> 'id'), '[]'::jsonb)
      from legacy l
      where not exists (
        select 1 from public.cc_orders o where o.order_id = l.elem ->> 'id'
      )
    ),
    'pendingChanges', (
      select pg_catalog.count(*) from public.cc_order_changes where status = 'pending'
    ),
    'duplicatePendingOrders', (
      select pg_catalog.count(*)
      from (
        select order_id
        from public.cc_order_changes
        where status = 'pending'
        group by order_id
        having pg_catalog.count(*) > 1
      ) d
    ),
    'orphanPrintJobs', (
      select pg_catalog.count(*)
      from public.cc_print_jobs j
      where not exists (select 1 from public.cc_orders o where o.order_id = j.order_id)
    )
  )
$function$;

-- During the short staged deployment window, legacy order writes continue to
-- refresh canonical per-order rows. After the Edge Functions are switched,
-- order writes no longer use cc_live_state and this trigger becomes dormant.
create or replace function public.cc_sync_orders_from_legacy_v1()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_elem jsonb;
  v_status text;
  v_version integer;
  v_now timestamptz := coalesce(new.updated_at, pg_catalog.clock_timestamp());
begin
  if new.key <> 'cc6_orders' then return new; end if;
  for v_elem in
    select value
    from pg_catalog.jsonb_array_elements(coalesce(new.value, '[]'::jsonb))
  loop
    if coalesce(v_elem ->> 'id', '') = '' then continue; end if;
    v_status := pg_catalog.lower(coalesce(v_elem ->> 'status', 'waiting'));
    if v_status not in ('waiting','accepted','dispatched','delivered','failed','cancelled') then
      v_status := 'cancelled';
    end if;
    v_version := greatest(1, coalesce(nullif(v_elem ->> 'contentVersion', '')::integer, 1));
    insert into public.cc_orders(
      order_id, order_no, branch, status, content_version, snapshot,
      created_at, updated_at, updated_by_user_id, updated_by_label, updated_by_role
    ) values (
      v_elem ->> 'id',
      nullif(v_elem ->> 'orderNo', ''),
      coalesce(v_elem ->> 'branch', ''),
      v_status,
      v_version,
      public.cc_normalize_order_snapshot_v1(v_elem, v_status, v_version),
      v_now,
      v_now,
      new.updated_by_user_id,
      new.updated_by_label,
      new.updated_by_role
    )
    on conflict (order_id) do update
      set order_no = excluded.order_no,
          branch = excluded.branch,
          status = excluded.status,
          content_version = excluded.content_version,
          snapshot = excluded.snapshot,
          updated_at = excluded.updated_at,
          updated_by_user_id = excluded.updated_by_user_id,
          updated_by_label = excluded.updated_by_label,
          updated_by_role = excluded.updated_by_role;
  end loop;
  return new;
end
$function$;

drop trigger if exists cc_sync_orders_from_legacy_trigger on public.cc_live_state;
create trigger cc_sync_orders_from_legacy_trigger
after insert or update of value on public.cc_live_state
for each row
when (new.key = 'cc6_orders')
execute function public.cc_sync_orders_from_legacy_v1();

revoke all on function public.cc_normalize_order_snapshot_v1(jsonb,text,integer) from public, anon, authenticated;
revoke all on function public.cc_order_projection_one_v1(text) from public, anon, authenticated;
revoke all on function public.cc_order_projection_state_v1() from public, anon, authenticated;
revoke all on function public.cc_create_order_v1(text,jsonb,text,uuid,text) from public, anon, authenticated;
revoke all on function public.cc_submit_order_change_v1(text,text,integer,text,jsonb,jsonb,text,text,uuid,text) from public, anon, authenticated;
revoke all on function public.cc_ack_order_change_v1(text,text,text,text,uuid,text,text) from public, anon, authenticated;
revoke all on function public.cc_ack_order_notice_v1(text,text,text,text,uuid,text,text) from public, anon, authenticated;
revoke all on function public.cc_transition_order_v1(text,text,integer,text,text,text,text,text,uuid,text) from public, anon, authenticated;
revoke all on function public.cc_claim_print_jobs_v1(text,text,integer) from public, anon, authenticated;
revoke all on function public.cc_complete_print_job_v1(text,text,text,boolean,text) from public, anon, authenticated;
revoke all on function public.cc_rename_order_branch_v1(text,text,text,uuid,text) from public, anon, authenticated;
revoke all on function public.cc_order_pipeline_check_v1() from public, anon, authenticated;
revoke all on function public.cc_sync_orders_from_legacy_v1() from public, anon, authenticated;

grant execute on function public.cc_order_projection_one_v1(text) to service_role;
grant execute on function public.cc_order_projection_state_v1() to service_role;
grant execute on function public.cc_create_order_v1(text,jsonb,text,uuid,text) to service_role;
grant execute on function public.cc_submit_order_change_v1(text,text,integer,text,jsonb,jsonb,text,text,uuid,text) to service_role;
grant execute on function public.cc_ack_order_change_v1(text,text,text,text,uuid,text,text) to service_role;
grant execute on function public.cc_ack_order_notice_v1(text,text,text,text,uuid,text,text) to service_role;
grant execute on function public.cc_transition_order_v1(text,text,integer,text,text,text,text,text,uuid,text) to service_role;
grant execute on function public.cc_claim_print_jobs_v1(text,text,integer) to service_role;
grant execute on function public.cc_complete_print_job_v1(text,text,text,boolean,text) to service_role;
grant execute on function public.cc_rename_order_branch_v1(text,text,text,uuid,text) to service_role;
grant execute on function public.cc_order_pipeline_check_v1() to service_role;

commit;
