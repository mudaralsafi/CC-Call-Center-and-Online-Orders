-- Exported from the LIVE Supabase migration history.
-- Version: 20260815110737
-- Name: remove_disabled_legacy_app_data_policy

drop policy if exists "allow anon read/write" on public.app_data;

