# Corrected offline test results

All tests were run locally on 2026-09-02. No cloud endpoint or device was contacted. `VERIFY_LIVE_DEPLOY.js` was never executed.

## Every Staging web verification script

Runtime: Node.js v24.19.0.

### Current Staging v10.73 release gates

| Script | Result |
|---|---|
| `VERIFY_20260830_RELIABILITY.js` | **PASS** |
| `VERIFY_V10_66.js` | **PASS** — all 14 named checks passed |
| `VERIFY_V10_67.js` | **PASS** |
| `VERIFY_V10_68_I18N.js` | **PASS** |
| `VERIFY_V10_69_ORDER_STATE_MACHINE.js` | **PASS** |
| `VERIFY_V10_70_TERMINAL_RULES.js` | **PASS** |
| `VERIFY_V10_71_ORDER_ACTION_IDS.js` | **PASS** |
| `VERIFY_V10_72_MODIFIER_USABILITY.js` | **PASS** |
| `VERIFY_V10_73_REPEATABLE_MODIFIERS.js` | **PASS** |
| `VERIFY_STAGING_LOCAL.js` | **PASS** — ran all nine current scripts individually |

The three corrected cross-project path verifiers—`VERIFY_20260830_RELIABILITY.js`, `VERIFY_V10_66.js`, and `VERIFY_V10_69_ORDER_STATE_MACHINE.js`—all passed from the final package directory structure.

### Historical safe local scripts

These scripts were executed individually. They make no network requests, but they are retained snapshots of superseded intermediate releases and are not v10.73 release gates.

| Script | Result |
|---|---|
| `VERIFY_V10_58.js` | **HISTORICAL FAIL** — expects `data-admin-ui-version="10.58"` |
| `VERIFY_V10_59.js` | **HISTORICAL FAIL** — expects `data-admin-ui-version="10.59"` |
| `VERIFY_V10_60.js` | **HISTORICAL FAIL** — expects `data-admin-ui-version="10.60.1"` |
| `VERIFY_V10_60_2.js` | **HISTORICAL FAIL** — expects `data-admin-ui-version="10.60.2"` |
| `VERIFY_V10_61.js` | **HISTORICAL FAIL** — expects `data-admin-ui-version="10.61.0"` |
| `VERIFY_V10_62.js` | **HISTORICAL FAIL** — superseded note-acknowledgement reprint assertion |
| `VERIFY_V10_63.js` | **HISTORICAL FAIL** — superseded acknowledgement-race retry assertion |

These results are preserved rather than weakening or deleting historical assertions.

### Live-only or network scripts

| Script | Result |
|---|---|
| `VERIFY_V10_48.js` | **SKIPPED** — clearly labelled historical Live-only verifier |
| `VERIFY_V10_56.js` | **SKIPPED** — clearly labelled historical Live-only verifier; delegates to v10.48 |
| `VERIFY_V10_57.js` | **SKIPPED** — clearly labelled historical Live-only verifier; delegates to v10.48 |
| `VERIFY_LIVE_DEPLOY.js` | **NOT RUN** — Live-only network verifier |

The authoritative classification and current command are in `staging-v10.73-v5.62/web/editable-source/VERIFY_CLASSIFICATION.md`.

## Supplementary Live-baseline local checks

No Live service was accessed. The following scripts were run only against the packaged local Live reference files:

| Script | Result |
|---|---|
| `VERIFY_20260830_RELIABILITY.js` | **PASS** |
| `VERIFY_V10_62.js` | **HISTORICAL FAIL** — superseded note-acknowledgement assertion |
| `VERIFY_V10_63.js` | **HISTORICAL FAIL** — superseded acknowledgement-race assertion |
| `VERIFY_V10_66.js` | **PASS** — all 14 named checks passed |
| `VERIFY_V10_67.js` | **PASS** |
| `VERIFY_V10_69_ORDER_STATE_MACHINE.js` | **PASS** |
| `VERIFY_V10_70_TERMINAL_RULES.js` | **PASS** |

## Staging web identity and output

- `STAGING v10.73.0`: **PASS**
- Supabase project `crtaidddnnybksaupidx`: **PASS**
- Every file in `compiled-deploy-output` matches the corresponding editable runtime file byte-for-byte: **PASS (16 files)**
- Live Supabase reference in Staging runtime files: **PASS — 0 matches**

There is no web build command: the project is deploy-ready static source.

## Android

Environment:

- Temurin JDK 17.0.20.1
- Gradle 8.9
- Android Gradle Plugin 8.7.3
- Android SDK build tools 36.0.0
- Compile/target SDK 35

Results:

| Check | Result |
|---|---|
| `testDebugUnitTest` | **PASS** |
| `assembleDebug` | **PASS** |
| `VERIFY_V5_62_REPEATABLE_MODIFIERS.js` | **PASS** |
| Package `com.citycentercallcenter.staging` | **PASS** |
| Version code `97` | **PASS** |
| Version name `5.62-repeatable-modifiers-staging` | **PASS** |
| App label `City Center Branch STAGING` | **PASS** |
| Live Supabase reference in Staging runtime source | **PASS — 0 matches** |

Gradle completed 39 actionable tasks: 38 executed and 1 up-to-date. It reported Gradle 9 deprecation warnings and could not write optional analytics settings in the default user profile; neither affected the successful build.

## Corrected packaged APK

The convenience APK was rebuilt from the sanitized corrected Staging source, verified, and copied into the handoff. Generated build/cache directories were then removed.

- File: `City-Center-Branch-STAGING-v5.62.apk`
- Size: 404,284 bytes
- SHA-256: `F6488510B9957691BA48139B30F258565531FBC17DC8AD3DF5AFF333FB2FAC24`
- Package: `com.citycentercallcenter.staging`
- Version code: 97
- Version name: `5.62-repeatable-modifiers-staging`
- Application label: `City Center Branch STAGING`
- Minimum SDK: 23
- Target SDK: 35
- Forbidden Live/customer-shaped literal scan of extracted APK contents: **PASS — 0 matches**

## Not performed

- No Netlify, Supabase, database, Realtime, authentication, device, printer, or production end-to-end request.
- No migration was applied.
- No Edge Function was deployed or invoked.
- No Android device or Sunmi printer was accessed.
