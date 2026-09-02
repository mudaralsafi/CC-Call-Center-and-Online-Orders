-- Exported from the LIVE Supabase migration history.
-- Version: 20260815114306
-- Name: step2_cleanup_security_test_harness

delete from public.cc_sessions s using private.cc_step2_http_test_secrets t where s.token_hash=encode(extensions.digest(t.token,'sha256'),'hex');
delete from public.cc_login_rate_limits where scope_key in (
 'pair:a2c731cd411f554cc8857bbf7eeba51e4b95500233ab3fd4c134e57c2080c492',
 'user:7ad358ed35dfca28ac64b19de6dd307f11ea135ecc692a6636df96aa99740a1d',
 'ip:e7e1b0e876f353ab2f949b7f27909ac102e8c95ea1673b9ec13e91a8c31afaf2'
);
drop function if exists private.cc_step2_queue_session_probe(text);
drop function if exists private.cc_step2_queue_bruteforce_probe();
drop function if exists private.cc_step2_queue_role_probes();
drop function if exists private.cc_step2_queue_http_tests();
drop table if exists private.cc_step2_rate_limit_baseline;
drop table if exists private.cc_step2_http_results;
drop table if exists private.cc_step2_http_test_secrets;
drop extension if exists pg_net;

