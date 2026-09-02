# Verification script classification

## Current safe Staging-local scripts

These scripts perform local static or in-memory checks only and make no network requests:

- `VERIFY_20260830_RELIABILITY.js`
- `VERIFY_V10_66.js`
- `VERIFY_V10_67.js`
- `VERIFY_V10_68_I18N.js`
- `VERIFY_V10_69_ORDER_STATE_MACHINE.js`
- `VERIFY_V10_70_TERMINAL_RULES.js`
- `VERIFY_V10_71_ORDER_ACTION_IDS.js`
- `VERIFY_V10_72_MODIFIER_USABILITY.js`
- `VERIFY_V10_73_REPEATABLE_MODIFIERS.js`

Run all of them with:

```powershell
node VERIFY_STAGING_LOCAL.js
```

## Historical safe local scripts

These scripts make no network requests, but they are snapshots of superseded v10.58–v10.63 behaviour and release identities. They are retained and were executed individually during correction, but they are not release gates for Staging v10.73:

- `VERIFY_V10_58.js`
- `VERIFY_V10_59.js`
- `VERIFY_V10_60.js`
- `VERIFY_V10_60_2.js`
- `VERIFY_V10_61.js`
- `VERIFY_V10_62.js`
- `VERIFY_V10_63.js`

## Excluded Live-only historical scripts

- `VERIFY_V10_48.js`
- `VERIFY_V10_56.js`
- `VERIFY_V10_57.js`

These scripts assert historical Live labels and are retained only as source provenance. They are not part of the Staging test command.

## Excluded network script

- `VERIFY_LIVE_DEPLOY.js`

This script performs remote HTTP requests. It must never be run as part of local or Staging package verification.
