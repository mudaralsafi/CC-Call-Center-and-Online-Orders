-- Exported from the LIVE Supabase migration history.
-- Version: 20260815023544
-- Name: city_center_private_helper_search_path_hardening

create or replace function private.cc_phone_norm(p text) returns text language sql immutable set search_path=pg_catalog as $$ select pg_catalog.regexp_replace(coalesce(p,''),'[^0-9+]','','g') $$; create or replace function private.cc_area_norm(p text) returns text language sql immutable set search_path=pg_catalog as $$ select lower(pg_catalog.regexp_replace(trim(coalesce(p,'')),'\s+',' ','g')) $$; create or replace function private.cc_safe_timestamptz(p text) returns timestamptz language plpgsql immutable set search_path=pg_catalog as $$ begin if p is null or trim(p)='' then return null; end if; return p::timestamptz; exception when others then return null; end $$; revoke all on function private.cc_phone_norm(text),private.cc_area_norm(text),private.cc_safe_timestamptz(text) from public,anon,authenticated;

