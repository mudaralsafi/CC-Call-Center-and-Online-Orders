-- Fix #1: keep high-frequency order sync cheap while preserving the existing
-- optimistic-concurrency and durable-order state machine.

create index if not exists cc_order_changes_pending_updated_idx
  on public.cc_order_changes(updated_at desc)
  where status = 'pending';

create or replace function public.cc_order_projection_version_v1()
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $function$
  select greatest(
    coalesce(
      (select pg_catalog.max(o.updated_at) from public.cc_orders o),
      '1970-01-01T00:00:00Z'::timestamptz
    ),
    coalesce(
      (
        select pg_catalog.max(c.updated_at)
        from public.cc_order_changes c
        where c.status = 'pending'
      ),
      '1970-01-01T00:00:00Z'::timestamptz
    )
  )
$function$;

comment on function public.cc_order_projection_version_v1() is
  'Returns the current canonical order projection timestamp without constructing the order JSON payload.';

create or replace function public.cc_order_projection_state_for_branch_v1(
  p_branch text
)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $function$
  with projected as (
    select
      o.order_id,
      (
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
        end
      ) || pg_catalog.jsonb_build_object(
        'stateUpdatedAt', greatest(o.updated_at, coalesce(c.updated_at, o.updated_at))
      ) as snapshot
    from public.cc_orders o
    left join public.cc_order_changes c
      on c.order_id = o.order_id
     and c.status = 'pending'
    where o.branch = pg_catalog.btrim(coalesce(p_branch, ''))
  )
  select pg_catalog.jsonb_build_object(
    'key', 'cc6_orders',
    'value', coalesce(
      pg_catalog.jsonb_agg(snapshot order by coalesce(snapshot ->> 'createdAt', ''), order_id),
      '[]'::jsonb
    ),
    -- A global version intentionally invalidates both the old and new branch
    -- when an order is rerouted. Each branch still receives only its own rows.
    'updated_at', public.cc_order_projection_version_v1()
  )
  from projected
$function$;

comment on function public.cc_order_projection_state_for_branch_v1(text) is
  'Returns the canonical order projection filtered to one branch, with a global invalidation timestamp for safe reroutes.';

revoke all on function public.cc_order_projection_version_v1()
  from public, anon, authenticated;
revoke all on function public.cc_order_projection_state_for_branch_v1(text)
  from public, anon, authenticated;

grant execute on function public.cc_order_projection_version_v1()
  to service_role;
grant execute on function public.cc_order_projection_state_for_branch_v1(text)
  to service_role;
