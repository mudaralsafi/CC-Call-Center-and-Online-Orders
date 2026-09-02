-- Exported from the LIVE Supabase migration history.
-- Version: 20260815095113
-- Name: remove_legacy_app_data_anon_table_privileges

revoke select, insert, update, delete, truncate, references, trigger on table public.app_data from anon; revoke select, insert, update, delete, truncate, references, trigger on table public.app_data from authenticated;

