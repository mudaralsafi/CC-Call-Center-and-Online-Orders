# Verified localhost application-database rebuild

For empty disposable **local engineering fixtures only**. Not a Supabase deployment tool, backup restore or production installer. It never accepts a remote host/URL, deletes a database, or overwrites an existing target. No accounts are installed by default.

## Run

Requirements: Node 24, dedicated PostgreSQL 17 at **127.0.0.1:55437**, pgcrypto and PostGIS available on that server, and a local postgres user with fixture-creation privileges. Never forward this port to hosted infrastructure. Set CC_TEST_PSQL to a local psql executable and CC_TEST_DB to a NEW city_center_rebuild_<unique> name.

```sh
node tools/database-rebuild/rebuild.cjs --local-platform
node tests/reliability-hardening/seed-rebuild.cjs
node --test --test-isolation=none tests/reliability-hardening/database.test.cjs tests/reliability-hardening/history-database.test.cjs
```

PowerShell variables: `$env:CC_TEST_DB='city_center_rebuild_unique'`; POSIX: `export CC_TEST_DB=city_center_rebuild_unique`. Choose a fresh name for each run; existing databases are preserved.

The first command creates a database from template0, synthetic platform prerequisites, a source-verified legacy foundation, and runs the migrations in filename order using the recipe below. It verifies zero staff/shared credentials/sessions/orders. Per-step hashes, adjustments, durations and results go to ignored outputs/local-rebuild-<database>.json. The second command separately creates two synthetic audit identities, not business accounts.

Only --local-platform execution is enabled. Unverified full Supabase platform execution deliberately fails before creating a database. CI uses PostgreSQL 17 with PostGIS in an image pinned by digest, an ephemeral service, and loopback-only port mapping. Its trust authentication is solely for that isolated CI service.

## Source provenance and explicit adjustments

Historical migration files are **unchanged**. recipe.cjs creates execution copies in memory; changes to the three reviewed migration hashes require review. LF normalization handles Git line endings.

1. Missing app_data prerequisite: exact columns/types/nullability/default/primary key come from the existing captured schema/LIVE_SCHEMA_INVENTORY.json, not a new Live connection. RLS is enabled; only service_role receives table grants. The historically altered/dropped policy starts **DENY ALL**, never open.
2. 20260814081622_city_center_live_test_backend.sql: omit only the sanitized shared-password seed INSERT; preserve schema, catalog and counters.
3. 20260814102742_city_center_user_accounts_roles.sql: omit only the invalid sanitized initial-admin INSERT. No default credential is installed.
4. 20260828230850_order_sync_convergence_v10_64.sql: use coalesce(repaired.value,'[]'::jsonb) for its one-time empty-data repair instead of writing NULL. No function definition changes.
5. Local platform limitation: skip only four historical pg_net extension-installation statements. All other SQL executes. Temporary probe functions are removed by their ordinary cleanup migrations; probes are never invoked. Synthetic auth.users(id) and storage.buckets provide application-SQL prerequisites, **not actual Auth/Storage services**.

This proves repeatable application-schema rebuilding with reviewed adjustments, not raw unchanged migration replay, full Supabase parity, hosted restoration or customer-data reconstruction. Source and execution hashes are reported per step.

## Separate administrator bootstrap

initial-admin.cjs is also localhost-only. It reads one JSON object from stdin: username, fullName, password. Supply real credentials only from a trusted interactive/secret-manager process, never command arguments, Git, shell history or .env. Minimum password length 12; fresh random salt; PBKDF2-SHA256, 210000 iterations, 32 bytes, matching current login. An exclusive table lock prevents concurrent bootstrap; any existing staff account blocks it. Credentials are not logged.

The synthetic test seed uses a random unreported password for one administrator and an unusable test hash for another. It is not restaurant account setup.

## Limitations

- Not a Supabase migration-ledger replacement. Never apply this fresh-install foundation/recipe to an existing Staging or Live database.
- Existing deployments need only reviewed forward migrations through their normal workflow.
- Full Supabase/pg_net validation and a real backup/PITR restore drill remain separate acceptance gates.
