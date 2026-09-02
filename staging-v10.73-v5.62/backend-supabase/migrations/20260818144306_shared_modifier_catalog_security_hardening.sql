-- Exported from the LIVE Supabase migration history.
-- Version: 20260818144306
-- Name: shared_modifier_catalog_security_hardening

alter table public.cc_modifier_groups_shared enable row level security;
alter table public.cc_modifier_options_shared enable row level security;
alter table public.cc_menu_item_modifier_groups_shared enable row level security;

revoke all on table public.cc_modifier_groups_shared from anon, authenticated;
revoke all on table public.cc_modifier_options_shared from anon, authenticated;
revoke all on table public.cc_menu_item_modifier_groups_shared from anon, authenticated;

grant select, insert, update, delete on table public.cc_modifier_groups_shared to service_role;
grant select, insert, update, delete on table public.cc_modifier_options_shared to service_role;
grant select, insert, update, delete on table public.cc_menu_item_modifier_groups_shared to service_role;

