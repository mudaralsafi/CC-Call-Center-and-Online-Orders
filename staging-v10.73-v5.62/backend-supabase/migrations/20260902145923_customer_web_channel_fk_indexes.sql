-- STAGING ONLY: covering indexes for the independent Customer Web channel.
-- These indexes support FK checks and do not alter the call-center schema or data.

begin;

create index if not exists cc_channel_admin_audit_actor_idx
  on public.cc_channel_admin_audit (actor_user_id);

create index if not exists cc_channel_branches_source_branch_idx
  on public.cc_channel_branches (branch_id);

create index if not exists cc_channel_delivery_areas_source_route_idx
  on public.cc_channel_delivery_areas (source_route_id);

create index if not exists cc_channel_item_availability_changed_by_idx
  on public.cc_channel_item_availability (changed_by_user_id);

create index if not exists cc_channel_menu_categories_source_idx
  on public.cc_channel_menu_categories (source_category_id);

create index if not exists cc_channel_menu_items_source_idx
  on public.cc_channel_menu_items (source_item_id);

create index if not exists cc_channel_modifier_groups_source_idx
  on public.cc_channel_modifier_groups (source_group_id);

create index if not exists cc_channel_modifier_options_source_idx
  on public.cc_channel_modifier_options (source_option_id);

commit;
