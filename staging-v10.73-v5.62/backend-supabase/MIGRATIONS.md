# Supabase migration order

Local migration count: **94** — the verified 87-file v10.73 baseline plus 7 additive Customer Web migrations.

Earliest migration identifier: `20260814081622_city_center_live_test_backend`.

Latest migration identifier: `20260905120000_customer_home_asset_portability`.

Apply these files in exact lexical filename order to a new empty database. Customer Web migrations must be promoted through Staging before Live.

## Filename and SQL integrity

The first 87 files use the migration filenames supplied by the independent audit as the actual deployed sequence. Their names and count were also verified read-only against Supabase Staging on 2026-09-02. The final 15 baseline files were renamed from their local development names without changing any SQL bytes; pre-rename and post-rename SHA-256 hashes matched. Files 88–94 are additive Customer Web work. The final portability migration removes environment-specific Netlify image URLs and adds the covering promo-redemption order index.

## Ordered files

1. `20260814081622_city_center_live_test_backend.sql`
2. `20260814084710_city_center_hosted_web_assets.sql`
3. `20260814102742_city_center_user_accounts_roles.sql`
4. `20260814104215_index_cc_users_created_by.sql`
5. `20260814125330_city_center_dynamic_branches.sql`
6. `20260814153430_city_center_call_companion.sql`
7. `20260814153443_city_center_call_companion_cleanup_index.sql`
8. `20260814161400_atomic_order_create_and_status.sql`
9. `20260814163204_guard_order_status_monotonic.sql`
10. `20260814164657_atomic_branch_operations.sql`
11. `20260815021712_city_center_customer_ready_core_schema.sql`
12. `20260815022038_city_center_legacy_sync_foundation.sql`
13. `20260815022057_city_center_legacy_sync_menu_routes.sql`
14. `20260815022149_fix_customer_ready_menu_sync.sql`
15. `20260815022211_city_center_order_core_sync_function.sql`
16. `20260815022222_city_center_install_core_sync_and_backfill.sql`
17. `20260815022437_city_center_secure_routing_quote_foundation.sql`
18. `20260815022545_city_center_secure_customer_order_creation.sql`
19. `20260815022634_city_center_branch_identity_and_actor_tracking.sql`
20. `20260815022721_city_center_atomic_order_v2.sql`
21. `20260815022821_city_center_legacy_actor_and_rename_bridge.sql`
22. `20260815022912_city_center_materialize_master_menu_modifiers_v2.sql`
23. `20260815023439_city_center_customer_phone_e164_foundation.sql`
24. `20260815023544_city_center_private_helper_search_path_hardening.sql`
25. `20260815023603_city_center_core_fk_indexes.sql`
26. `20260815082258_app_data_security_snapshot_and_audit.sql`
27. `20260815082539_legacy_app_secure_auth_compatibility.sql`
28. `20260815082553_legacy_app_service_rpc_wrappers.sql`
29. `20260815094513_disable_legacy_app_data_open_policy.sql`
30. `20260815095113_remove_legacy_app_data_anon_table_privileges.sql`
31. `20260815104152_rc_temp_enable_pg_net.sql`
32. `20260815104458_harden_internal_order_server_pricing.sql`
33. `20260815104722_harden_internal_order_branch_and_item_identity.sql`
34. `20260815104900_prevent_orders_from_creating_branches.sql`
35. `20260815104920_validate_order_branches_against_configured_list.sql`
36. `20260815105126_lock_private_branch_validation_helper.sql`
37. `20260815110341_guard_legacy_direct_order_state_writes.sql`
38. `20260815110438_explicit_atomic_order_guard_markers.sql`
39. `20260815110620_allow_secure_order_write_bypass_in_monotonic_guard.sql`
40. `20260815110639_remove_temporary_rc_pg_net.sql`
41. `20260815110737_remove_disabled_legacy_app_data_policy.sql`
42. `20260815111111_rc_step2_temp_enable_pg_net.sql`
43. `20260815111844_secure_login_rate_limit_foundation.sql`
44. `20260815112648_rc_step2_remove_pg_net.sql`
45. `20260815113105_step2_temp_enable_pg_net.sql`
46. `20260815113319_cleanup_expired_internal_sessions_step2.sql`
47. `20260815113429_step2_security_test_harness.sql`
48. `20260815113513_rebuild_step2_security_test_harness.sql`
49. `20260815113916_step2_role_permission_probes.sql`
50. `20260815114012_step2_bruteforce_probe.sql`
51. `20260815114048_step2_session_revocation_probe.sql`
52. `20260815114306_step2_cleanup_security_test_harness.sql`
53. `20260815114442_step3_temp_enable_pg_net.sql`
54. `20260815115121_remove_temporary_prelive_http_test_extension.sql`
55. `20260815120100_disable_all_order_discounts.sql`
56. `20260815173708_add_android_cloud_ui_config.sql`
57. `20260815173727_add_android_cloud_ui_config_rpc.sql`
58. `20260816233056_branch_android_device_heartbeat.sql`
59. `20260818105924_shared_modifier_catalog_normalization.sql`
60. `20260818144306_shared_modifier_catalog_security_hardening.sql`
61. `20260818144316_shared_modifier_catalog_rpc_hardening.sql`
62. `20260819093916_modifier_catalog_safe_assignment_refresh.sql`
63. `20260825100632_order_terminal_reliability.sql`
64. `20260825100713_order_event_ack_user_index.sql`
65. `20260825101552_customer_promotions_schema.sql`
66. `20260825101600_customer_public_bootstrap_v1.sql`
67. `20260825113544_agent_order_area_delivery_fee.sql`
68. `20260825144320_reliable_order_operations_v3.sql`
69. `20260825144338_reliable_order_operations_v3_hardening.sql`
70. `20260827112614_atomic_order_edits_v10_62.sql`
71. `20260828194036_order_sync_and_dispatch_v10_63.sql`
72. `20260828230850_order_sync_convergence_v10_64.sql`
73. `20260830135044_pending_order_event_lock.sql`
74. `20260830135308_outcome_reason_history.sql`
75. `20260831094828_normalized_order_pipeline.sql`
76. `20260831095820_normalized_order_pipeline_fk_index.sql`
77. `20260831172945_normalized_order_pipeline_create_fix.sql`
78. `20260831191312_durable_order_actions_v10_67.sql`
79. `20260901074523_authoritative_order_state_machine.sql`
80. `20260901074533_harden_order_change_idempotency.sql`
81. `20260901074545_harden_order_creation_idempotency.sql`
82. `20260901074557_fix_outcome_reason_json_path.sql`
83. `20260901074606_harden_order_guard_privileges.sql`
84. `20260901083619_align_terminal_order_cancellation_rules.sql`
85. `20260901101533_align_shared_modifier_identity.sql`
86. `20260901125252_repeatable_modifier_quantities.sql`
87. `20260901152622_fix_1_order_sync_performance.sql`
88. `20260902145910_customer_web_channel_config.sql`
89. `20260902145923_customer_web_channel_fk_indexes.sql`
90. `20260902145936_customer_channel_normalized_order_create.sql`
91. `20260904100903_customer_home_cards.sql`
92. `20260904104524_customer_arabic_localization.sql`
93. `20260904143324_customer_web_theme_settings.sql`
94. `20260905120000_customer_home_asset_portability.sql`
