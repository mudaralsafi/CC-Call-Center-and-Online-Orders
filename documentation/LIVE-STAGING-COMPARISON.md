# Live and Staging corrected local-source comparison

This comparison used only the corrected packaged local trees. Generated output, caches, authentication state, temporary files, secrets, and the separate compiled web output were excluded.

## Web

- Identical files: 31
- Different files: 21
- Live-only files: 0
- Staging-only files: 2

The application runtime differences remain limited to the expected files:

- `app.js` — Supabase project routing and environment identity.
- `index.html` — Live/Staging title, visible Staging labelling, and Staging cache token.
- `modifier_groups.js` — environment endpoint reference.
- `netlify.toml` — allowed Supabase origin and Staging cache policy.

Seventeen verification files now differ because Staging titles, corrected package-relative paths, current-version assertions, and Live-only/historical labels were intentionally corrected. Staging additionally contains:

- `VERIFY_CLASSIFICATION.md`
- `VERIFY_STAGING_LOCAL.js`

These are test-only differences, not application-runtime changes.

## Android

- Identical files: 51
- Different files: 5
- Live-only files: 0
- Staging-only files: 0

Different files:

- `app/build.gradle.kts` — application ID and Staging version suffix.
- `app/src/main/java/com/citycentercallcenter/ApiClient.java` — Supabase endpoint routing.
- `app/src/main/java/com/citycentercallcenter/MainActivity.java` — visible Staging identity/behaviour guard.
- `app/src/main/res/values/strings.xml` — visible Staging application label.
- `VERIFY_V5_62_REPEATABLE_MODIFIERS.js` — environment-specific expected values.

The Java namespace is intentionally shared. The installable Staging application ID is `com.citycentercallcenter.staging`; the Live application ID appears only in the separate Live reference baseline.

## Supabase backend

- Identical files: 109
- Different files: 2
- Live-only files: 0
- Staging-only files: 0

The differences are:

- `config.toml` — the Live baseline uses `YOUR_SUPABASE_PROJECT_ID`, while Staging uses `crtaidddnnybksaupidx`.
- `EDGE-FUNCTIONS-MANIFEST.json` — the environment-scope metadata differs.

The 87 migration SQL files and 15 Edge Function source files are otherwise byte-identical between the two corrected trees.

## Expected environment differences

- Supabase: Live endpoints are sanitized to `YOUR_LIVE_SUPABASE_PROJECT_REF`; Staging uses `crtaidddnnybksaupidx`.
- Netlify: Live site references are sanitized; the captured local Staging site ID is `0cb73b3b-6426-4223-a8ec-66f6f6dd92b8`.
- Android: distinct installable application IDs and Staging-visible labelling.
- Versioning: web is v10.73 in both trees; Android is the v5.62 repeatable-modifier source with a Staging suffix in the Staging version name.

## Review-required limitations

No unexplained application-runtime difference was found. These items cannot be established from the local handoff alone:

1. Exact parity with Netlify deploy `6a980629b14c467c5168203f`.
2. Exact deployed Staging Edge Function versions or deployed bundle hashes.
3. Independent remote confirmation of the audit-supplied migration filenames.

No remote service was accessed to fill those evidence gaps.
