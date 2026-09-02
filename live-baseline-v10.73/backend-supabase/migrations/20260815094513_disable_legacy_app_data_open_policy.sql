-- Exported from the LIVE Supabase migration history.
-- Version: 20260815094513
-- Name: disable_legacy_app_data_open_policy

alter policy "allow anon read/write" on public.app_data using (false) with check (false);

