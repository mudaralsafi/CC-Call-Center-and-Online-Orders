# Excluded and sanitized material

## Excluded file types and directories

- Git history and metadata
- `node_modules`
- Gradle caches and generated Android build directories
- Android/IDE local state and analytics state
- Netlify CLI link/authentication state and CLI caches
- Supabase CLI authentication state
- `local.properties`
- real `.env` files
- private keystores and private-key formats
- signing-password or secret property files
- compiled APKs found inside source trees
- APK installation signature sidecars
- temporary files and preview headers
- operational database exports, sessions, device heartbeat data, rate-limit records, and password archives

Only one compiled Android artifact is retained: the Staging convenience APK rebuilt locally from the sanitized corrected source. Generated Gradle output was removed after that APK was copied into the handoff.

## Sanitized values

The following value categories were replaced only in the packaged copies:

- Live Supabase project reference → `YOUR_LIVE_SUPABASE_PROJECT_REF`
- Live Netlify site URL/ID → explicit `YOUR_LIVE_NETLIFY_*` placeholders
- customer-shaped demonstration phone numbers → `00000000000`
- customer and employee names in static UI previews → generic demonstration labels
- customer-shaped demonstration addresses in seed literals → generic sample values
- example receipt phone literal → `00000000000`

No original source file was modified.

## Scan result

No Supabase JWT/service-role value, Supabase secret-key value, Netlify personal access token, private-key block, GitHub token, AWS access key, plaintext keystore password, private signing file, real `.env`, or local authentication-state directory was included. The final folder and extracted ZIP were rescanned before delivery; detailed pass/fail checks are in `INTEGRITY-SUMMARY.md`.
