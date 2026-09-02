-- Exported from the LIVE Supabase migration history.
-- Version: 20260815105126
-- Name: lock_private_branch_validation_helper

revoke all on function private.cc_is_configured_branch(text) from public;
revoke all on function private.cc_is_configured_branch(text) from anon;
revoke all on function private.cc_is_configured_branch(text) from authenticated;

