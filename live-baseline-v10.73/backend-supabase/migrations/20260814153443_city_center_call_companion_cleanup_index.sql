-- Exported from the LIVE Supabase migration history.
-- Version: 20260814153443
-- Name: city_center_call_companion_cleanup_index

create index if not exists cc_call_devices_token_idx on public.cc_call_devices(device_token_hash) where active = true;
create index if not exists cc_call_pair_codes_lookup_idx on public.cc_call_pair_codes(code_hash, expires_at) where consumed_at is null;

