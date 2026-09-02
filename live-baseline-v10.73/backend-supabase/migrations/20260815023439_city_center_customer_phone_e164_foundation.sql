-- Exported from the LIVE Supabase migration history.
-- Version: 20260815023439
-- Name: city_center_customer_phone_e164_foundation

alter table public.cc_customers_core add column if not exists phone_e164 text null; create unique index if not exists cc_customers_core_phone_e164_uidx on public.cc_customers_core(phone_e164) where phone_e164 is not null; comment on column public.cc_customers_core.phone_e164 is 'Future canonical E.164 phone for OTP/auth. Legacy/local phone remains unchanged for backward compatibility.';

