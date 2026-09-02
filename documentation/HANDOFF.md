# City Center v10.73 / v5.62 corrected source handoff

## Purpose

This is the corrected local-source handoff of the City Center Call Center web application, Supabase backend source, and Android branch application, split into a sanitized Live reference baseline and a fresh Staging source set. It is intended for code review, rebuilding, and controlled future deployment planning.

This packaging task was strictly local. Nothing was deployed. Staging was not modified. Live was never accessed, queried, or modified.

## Verification labels

- **Verified successfully:** checked directly against the packaged or original local files during this task.
- **Verified from a captured local record:** supported by a local record that was already present, without contacting a service.
- **Not independently verified:** supplied as environment metadata or expected identity, but no sufficient local receipt exists.
- **Missing or blocked:** the required artifact was not present locally or the check could not be completed safely.

## Package structure

```text
City-Center-v10.73-v5.62-Complete-Source-Handoff-CORRECTED/
├── live-baseline-v10.73/
│   ├── DO-NOT-DEPLOY.md
│   ├── web/source/
│   ├── android/source/
│   └── backend-supabase/
├── staging-v10.73-v5.62/
│   ├── web/editable-source/
│   ├── web/compiled-deploy-output/
│   ├── android/source/
│   ├── android/apk/
│   └── backend-supabase/
├── documentation/
├── MANIFEST.sha256
└── README.md
```

The detailed machine-readable inventory is in `documentation/INVENTORY.json`.

## Local source locations used

- Live web source: `work/desktop-v10.63-live-sync-fixes` (the directory name is historical; its page identity is `LIVE v10.73.0`).
- Staging web source: `work/desktop-v10.73-staging-repeatable-modifiers`.
- Live Android source: `work/android-v5.54-live-sync-fixes` (the directory name is historical; its Gradle version is the v5.62 repeatable-modifier build).
- Staging Android source: `work/android-v5.62-staging-live-clone`.
- Backend baseline: `.live-clone-source-20260902/City-Center-Order-System/backend-supabase`.
- Latest local backend overlays: `work/supabase-v10.63-order-sync/functions` and `work/supabase-v10.63-order-sync/migrations`.
- Correction source: the unmodified local `City-Center-v10.73-v5.62-Complete-Source-Handoff.zip` archive.
- Corrected Staging convenience APK: rebuilt locally from the sanitized packaged Staging source.

See `SOURCE-PROVENANCE.md` for the full provenance and composition limits.

## Web application

The web application is editable plain HTML, CSS, and JavaScript. It does not use a package manager, bundler, `package.json`, or lockfile.

- Entry point: `index.html`
- Installation command: none
- Local build command: none; source files are deploy-ready static assets
- Local preview example: `python -m http.server 8080`
- Current Staging test command: `node VERIFY_STAGING_LOCAL.js`
- Script classification: `staging-v10.73-v5.62/web/editable-source/VERIFY_CLASSIFICATION.md`
- Netlify build command: empty / none
- Netlify publish directory: `.`
- Separately packaged deploy-ready Staging output: `staging-v10.73-v5.62/web/compiled-deploy-output`

The source links to SheetJS 0.18.5 from a CDN at browser runtime. That dependency is not vendored locally.

Local evidence confirms web identity `STAGING v10.73.0` and the Staging site ID `0cb73b3b-6426-4223-a8ec-66f6f6dd92b8`. The requested deploy ID `6a980629b14c467c5168203f` was not found in any local deployment receipt and is therefore not independently verified. The local Staging source contains a later `10.73.0-staging-2` cache token and no-cache header correction, so an exact match to that initial deploy ID must not be claimed.

## Android application

- Editable project: `staging-v10.73-v5.62/android/source`
- Java: 17
- Android Gradle Plugin: 8.7.3
- Gradle wrapper: 8.9
- Compile SDK: 35
- Target SDK: 35
- Minimum SDK: 23
- Sunmi printer dependency: `com.sunmi:printerlibrary:1.0.24`
- Android Studio: use a release compatible with Android Gradle Plugin 8.7.3 and JDK 17; the exact IDE version was not captured locally
- Staging application ID: `com.citycentercallcenter.staging`
- Version code: 97
- Full version name: `5.62-repeatable-modifiers-staging`

Build from the Android source directory:

```powershell
.\gradlew.bat --offline --no-daemon clean assembleDebug
```

Run Gradle tests:

```powershell
.\gradlew.bat --offline --no-daemon testDebugUnitTest
```

The complete verification command used in this task was:

```powershell
.\gradlew.bat --offline --no-daemon clean testDebugUnitTest assembleDebug
```

Packaged APK: `staging-v10.73-v5.62/android/apk/City-Center-Branch-STAGING-v5.62.apk`.

The project is a complete editable Gradle project, not an APK-only handoff. The namespace remains `com.citycentercallcenter` so the Java package directories do not need to diverge; the installable Staging application ID is correctly different.

## Supabase migrations

Each backend folder contains 87 SQL files under `migrations/`. Apply them in the exact lexical order listed in `staging-v10.73-v5.62/backend-supabase/MIGRATIONS.md`.

No migration was run or applied during packaging.

All 87 files now use the migration filenames supplied by the independent audit as the deployed sequence. The final 15 files were renamed in both trees without changing their SQL contents. Pre-rename and post-rename SHA-256 hashes matched, and alphabetical sorting exactly matches the supplied 87-file dependency order. Remote migration history was not queried, so the filename assertion is based on that audit rather than an independent remote comparison.

## Supabase Edge Functions

Each backend folder contains exactly 15 function directories. Every directory contains its editable `index.ts` entry point. No relative imports or shared local modules are referenced, and no `deno.json`, `deno.jsonc`, or import map was present locally. Each function declares the Supabase Edge Runtime type through `jsr:@supabase/functions-js/edge-runtime.d.ts`; that remote type dependency is not pinned or vendored, so a completely network-free Deno type check is not available from this package alone.

Staging function details and hashes are in `staging-v10.73-v5.62/backend-supabase/EDGE-FUNCTIONS-MANIFEST.json`.

The sanitized `.env.example` covers every locally referenced variable:

- `SUPABASE_URL`
- `SUPABASE_SECRET_KEYS`
- `SUPABASE_SERVICE_ROLE_KEY`
- deployment metadata placeholders
- local administrator-generator variables

No function was deployed or invoked.

## Safe future deployment order

This is documentation only; it was not executed.

1. Review every item in `INTEGRITY-SUMMARY.md`, especially the Netlify and Edge Function remote-parity limitations.
2. Create a new isolated target and configure its secrets outside source control.
3. Apply migrations in the listed order to an empty test database.
4. Validate schema, RLS policies, functions, triggers, and application smoke tests.
5. Deploy the 15 Edge Functions with the JWT settings in the Edge Function manifest.
6. Deploy the static web output using an empty build command and publish directory `.`.
7. Build a properly signed Android release from the Staging project; do not reuse a private key from this handoff because none is included.
8. Complete isolated end-to-end testing before any production cutover.

## Tests and results

See `TEST-RESULTS.md`. In summary:

- All nine current safe Staging-local verification scripts passed individually through `VERIFY_STAGING_LOCAL.js`.
- Seven historical safe local scripts were also executed individually; they failed their intentionally preserved superseded v10.58–v10.63 release or behaviour assertions and are not current release gates.
- Three historical Live-only scripts were clearly labelled and excluded from the Staging command.
- `VERIFY_LIVE_DEPLOY.js` was clearly labelled as a Live-only network verifier and was not run.
- The clean offline Staging Android Gradle build, Gradle unit-test task, and APK assembly passed.
- `VERIFY_V5_62_REPEATABLE_MODIFIERS.js` passed.
- The corrected packaged APK was rebuilt from the sanitized source and its package, version, label, hash, and runtime-literal scan were verified locally.

## Known limitations and missing items

- The requested Staging Netlify deploy ID is not independently verifiable from local files.
- Staging function deployment versions and deployed bundle hashes were not captured. A sanitized pre-existing Live reference record is retained separately and labelled as such.
- The Android full version name is `5.62-repeatable-modifiers-staging`, not the literal string `5.62`; the base release is v5.62.
- No exact Android Studio IDE version was captured.
- Seven retained historical local web scripts assert superseded intermediate releases or behaviour and are not current v10.73 release gates; their individual failures are documented.
- The static web app has no package manifest, lockfile, or build script because it does not use a package manager or bundler.
- Exact Netlify deploy parity and exact deployed Staging Edge Function versions/bundle hashes cannot be established from local evidence.
- The Supabase Edge Runtime `jsr:` type import is external and unpinned.
- No private signing material is included, so a production-signed Android artifact cannot be recreated without separately supplied authorized signing credentials.

No editable source requested by the handoff is missing: editable web, backend, and Android source are all present. The remaining limitations concern remote deployment receipts/hashes, historical test snapshots, an external unpinned type import, and private deployment/signing material that was intentionally excluded.
