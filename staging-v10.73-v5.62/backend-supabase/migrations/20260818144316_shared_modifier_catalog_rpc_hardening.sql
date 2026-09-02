-- Exported from the LIVE Supabase migration history.
-- Version: 20260818144316
-- Name: shared_modifier_catalog_rpc_hardening

revoke execute on function public.cc_replace_shared_modifier_catalog(jsonb,jsonb,uuid,text,text) from public, anon, authenticated;
revoke execute on function public.cc_shared_modifier_catalog_snapshot() from public, anon, authenticated;

grant execute on function public.cc_replace_shared_modifier_catalog(jsonb,jsonb,uuid,text,text) to service_role;
grant execute on function public.cc_shared_modifier_catalog_snapshot() to service_role;

