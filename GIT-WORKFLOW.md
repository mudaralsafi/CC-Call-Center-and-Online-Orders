# City Center Git workflow

This repository is local-only until a remote is explicitly approved and created.

## Protected baseline

- `main` contains the exact corrected handoff imported on 2026-09-02.
- Baseline commit: `93d6168016494e39e6c63f9001d8995760d0398c`.
- Immutable tag: `source-handoff-v10.73-v5.62-corrected`.
- Do not make normal development commits on `main`.
- `live-baseline-v10.73/` is a read-only historical reference. Never deploy it, edit it, or use it as a cloud working directory.

## Active development branch

- All new work is performed on `staging`.
- No Live branch, Live remote, Live Netlify link, or Live Supabase link should be created.
- Before each commit, run `powershell -ExecutionPolicy Bypass -File .\VERIFY_STAGING_SAFETY.ps1` from the repository root.

## Staging source locations

- Web source: `staging-v10.73-v5.62/web/editable-source/`
- Web deployment snapshot: `staging-v10.73-v5.62/web/compiled-deploy-output/`
- Supabase source: `staging-v10.73-v5.62/backend-supabase/`
- Android source: `staging-v10.73-v5.62/android/source/`
- Staging APK artifact: `staging-v10.73-v5.62/android/apk/`

The web source is static. Its `netlify.toml` publishes the editable-source directory and `.netlifyignore` excludes documentation and verification files. Keep the compiled deployment snapshot synchronized with its corresponding runtime files.

## Database and backend rules

- Staging Supabase project reference: `crtaidddnnybksaupidx`.
- Never place service-role keys, personal access tokens, passwords, generated administrator SQL, or signing keys in Git.
- Never edit an already-recorded migration. Create a new migration through the current Supabase CLI workflow when a schema change is ready.
- Test schema changes against Staging only, review RLS and grants, and run database advisors before deployment.
- Do not deploy migrations or Edge Functions until the user explicitly approves that Staging deployment.

## Deployment rule

Git commits do not deploy anything by themselves. Future Netlify and Supabase connections must point only to the verified Staging site/project. Before any Staging deployment:

1. Confirm the current branch is `staging`.
2. Review the complete difference from the immutable baseline tag.
3. Run `VERIFY_STAGING_SAFETY.ps1` and all component tests.
4. Confirm the configured Netlify site and Supabase project are the Staging identifiers.
5. Obtain explicit user approval for the deployment.

Live remains read-only and outside this workflow.
