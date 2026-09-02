# Source provenance

## Local-only rule

Every artifact in this handoff came from a source or build artifact already stored under the task workspace. No service, database, network API, Live environment, Staging environment, or device was accessed while preparing it.

This corrected package was produced from the unmodified local archive:

`C:/Users/mudar/Documents/Codex/2026-08-24/referenced-chatgpt-conversation-this-is-an/outputs/City-Center-v10.73-v5.62-Complete-Source-Handoff.zip`

The original archive SHA-256 was `F13B2618E5579AEA91911EF14B2E01E13052165D3B8C4319A2E40B88407B0AB2` before and after the correction work. The source paths below document how that original archive had been assembled; they were not recopied into the corrected package.

## Web

- Live reference: `C:/Users/mudar/Documents/Codex/2026-08-24/referenced-chatgpt-conversation-this-is-an/work/desktop-v10.63-live-sync-fixes`
- Staging: `C:/Users/mudar/Documents/Codex/2026-08-24/referenced-chatgpt-conversation-this-is-an/work/desktop-v10.73-staging-repeatable-modifiers`

The historical Live directory name does not describe its final contents; its `index.html` identifies `LIVE v10.73.0`. Staging identifies `STAGING v10.73.0` and uses cache token `10.73.0-staging-2`.

The Staging site ID was verified from the already captured local `.netlify/state.json`. That local state directory was excluded from the package. No local file contained either the requested deploy ID `6a980629b14c467c5168203f` or another deploy receipt, so exact deploy matching is not claimed.

## Android

- Live reference: `C:/Users/mudar/Documents/Codex/2026-08-24/referenced-chatgpt-conversation-this-is-an/work/android-v5.54-live-sync-fixes`
- Staging: `C:/Users/mudar/Documents/Codex/2026-08-24/referenced-chatgpt-conversation-this-is-an/work/android-v5.62-staging-live-clone`
- Corrected convenience APK: rebuilt locally from the sanitized packaged Staging source during this correction.

The historical Live directory name does not describe its final Gradle version; the copied source declares the v5.62 repeatable-modifier build. The Staging source declares application ID `com.citycentercallcenter.staging` and full version name `5.62-repeatable-modifiers-staging`.

## Supabase backend

Baseline source:

`C:/Users/mudar/Documents/Codex/2026-08-24/referenced-chatgpt-conversation-this-is-an/.live-clone-source-20260902/City-Center-Order-System/backend-supabase`

Latest local overlays:

`C:/Users/mudar/Documents/Codex/2026-08-24/referenced-chatgpt-conversation-this-is-an/work/supabase-v10.63-order-sync`

Composition:

- All 15 function directories originated from the baseline.
- `city-center-live-api`, `city-center-live-api-v3`, and `city-center-order-api` were overlaid with the latest locally captured `index.ts` files.
- The migration set contains the 72 exact timestamped migrations from the captured baseline plus the 15 later locally available migration files.
- In the corrected package, those final 15 files use the exact timestamped filenames supplied by the independent audit. Their SQL bytes were not changed; every pre-rename and post-rename SHA-256 matched.
- Three duplicate development copies of migrations already present under exact timestamped filenames were not added a second time.
- The auxiliary reconstructed pre-migration baseline file was retained only in the original capture, not treated as an executable migration and not packaged in `migrations/`.

The pre-existing `RECORDED_FUNCTIONS_DEPLOYMENT.json` is a sanitized Live reference record captured before this task. Its bundle versions/hashes are not evidence of Staging deployment identity. The Staging Edge Function manifest therefore leaves Staging deployed version/hash fields null and labels the old Live values separately.

Remote migration history, current Netlify deployment contents, and deployed Edge Function bundles were not queried during correction. Therefore the corrected migration names are traceable to the supplied independent audit, while exact remote parity remains unclaimed.

## Redaction provenance

All correction work was confined to a fresh extraction of the original handoff ZIP. The original ZIP and original local source trees were left unchanged. See `EXCLUDED-SENSITIVE-FILES.md`.
