-- Exported from the LIVE Supabase migration history.
-- Version: 20260825101600
-- Name: customer_public_bootstrap_v1

begin;

-- Build the complete public customer menu in one database operation. The Edge Function uses
-- the service role, so this function remains unavailable to browser, anonymous, and signed-in
-- client roles even though PostgREST exposes functions from the public schema.
create or replace function public.cc_customer_public_bootstrap_v1()
returns jsonb
language sql
stable
security invoker
set search_path = public, pg_catalog
set statement_timeout = '5s'
as $function$
  select jsonb_build_object(
    'categories', coalesce((
      select jsonb_agg(to_jsonb(category_row) order by category_row.sort_order)
      from (
        select id, legacy_name, code, name_en, name_ar, description_en, description_ar,
               image_url, sort_order
        from public.cc_menu_categories_core
        where is_active = true and legacy_present = true
      ) category_row
    ), '[]'::jsonb),
    'items', coalesce((
      select jsonb_agg(to_jsonb(item_row) order by item_row.sort_order)
      from (
        select id, sku, category_id, name_en, name_ar, description_en, description_ar,
               price, image_url, allow_item_notes, sort_order
        from public.cc_menu_items_core
        where is_active = true and legacy_present = true
      ) item_row
    ), '[]'::jsonb),
    'modifierGroups', coalesce((
      select jsonb_agg(to_jsonb(group_row) order by group_row.sort_order)
      from (
        select id, item_id, sort_order, name_en, name_ar, selection_type, required,
               min_select, max_select
        from public.cc_menu_modifier_groups_core
        where is_active = true
      ) group_row
    ), '[]'::jsonb),
    'modifierOptions', coalesce((
      select jsonb_agg(to_jsonb(option_row) order by option_row.sort_order)
      from (
        select id, group_id, sort_order, name_en, name_ar, price_delta
        from public.cc_menu_modifier_options_core
        where is_active = true
      ) option_row
    ), '[]'::jsonb),
    'branches', coalesce((
      select jsonb_agg(to_jsonb(branch_row) order by branch_row.name_en)
      from (
        select b.id,
               b.legacy_name,
               b.code,
               b.name_en,
               b.name_ar,
               b.active,
               (b.accepting_orders and coalesce(s.accepting_orders, true)) as accepting_orders,
               coalesce(s.manual_busy, false) as busy,
               coalesce(s.auto_busy, false) as auto_busy_enabled,
               coalesce(s.delay_minutes, 0) as delay_minutes
        from public.cc_branches_core b
        left join public.cc_branch_operating_state s on s.branch_id = b.id
        where b.active = true
      ) branch_row
    ), '[]'::jsonb),
    'branchHours', coalesce((
      select jsonb_agg(to_jsonb(hours_row) order by hours_row.branch_id, hours_row.day_of_week)
      from (
        select branch_id, day_of_week, enabled, open_time, close_time
        from public.cc_branch_hours
      ) hours_row
    ), '[]'::jsonb),
    'areas', coalesce((
      select jsonb_agg(to_jsonb(area_row) order by area_row.area)
      from (
        select id, city, area, primary_branch_id, delivery_fee, base_eta_minutes, active
        from public.cc_area_routes_core
        where active = true
      ) area_row
    ), '[]'::jsonb),
    'unavailable', coalesce((
      select jsonb_agg(to_jsonb(availability_row) order by availability_row.branch_id, availability_row.item_id)
      from (
        select branch_id, item_id, available
        from public.cc_branch_item_availability_core
        where available = false
      ) availability_row
    ), '[]'::jsonb),
    'promotions', coalesce((
      select jsonb_agg(to_jsonb(promotion_row) order by promotion_row.sort_order)
      from (
        select id, code, title_en, title_ar, description_en, description_ar, terms_en,
               terms_ar, discount_type, discount_value, max_discount, min_order,
               first_order_only, service_type, starts_at, ends_at, sort_order, image_url,
               banner_style
        from public.cc_customer_promotions
        where active = true
          and (starts_at is null or starts_at <= statement_timestamp())
          and (ends_at is null or ends_at >= statement_timestamp())
      ) promotion_row
    ), '[]'::jsonb)
  );
$function$;

revoke all on function public.cc_customer_public_bootstrap_v1() from public, anon, authenticated;
grant execute on function public.cc_customer_public_bootstrap_v1() to service_role;

comment on function public.cc_customer_public_bootstrap_v1() is
  'Returns the customer public bootstrap payload in one service-role-only database call.';

commit;



