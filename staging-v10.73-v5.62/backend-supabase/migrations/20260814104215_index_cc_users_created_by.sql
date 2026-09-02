-- Exported from the LIVE Supabase migration history.
-- Version: 20260814104215
-- Name: index_cc_users_created_by

create index if not exists cc_users_created_by_idx on public.cc_users(created_by) where created_by is not null;

