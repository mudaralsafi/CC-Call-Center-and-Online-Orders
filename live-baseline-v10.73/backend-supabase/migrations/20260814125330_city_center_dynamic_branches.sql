-- Exported from the LIVE Supabase migration history.
-- Version: 20260814125330
-- Name: city_center_dynamic_branches

insert into public.cc_live_state (key, value, updated_at)
values (
  'cc6_branches',
  '["Harithiya","Saydia","Naseem","Baghdad Mall","Babylon Mall","Jadriya Mall"]'::jsonb,
  now()
)
on conflict (key) do nothing;

