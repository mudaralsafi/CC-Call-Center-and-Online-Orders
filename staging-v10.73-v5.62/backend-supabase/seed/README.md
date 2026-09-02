# Bootstrap administrator

The recorded migration history originally contained one bootstrap administrator with a password-derived salt and hash. Those credential values are intentionally sanitized in this handoff.

After all migrations are applied, generate a replacement administrator SQL statement locally:

```powershell
$env:ADMIN_USERNAME = "YOUR_ADMIN_USERNAME"
$env:ADMIN_FULL_NAME = "YOUR_ADMIN_FULL_NAME"
$env:ADMIN_BRANCH = "YOUR_ADMIN_BRANCH"
$env:ADMIN_PASSWORD = "YOUR_STRONG_PASSWORD"
node .\seed\generate_admin_credentials.mjs > bootstrap-admin.local.sql
```

Review `bootstrap-admin.local.sql`, execute it once against the target database, then securely delete the generated file. Do not commit the generated SQL or password.

The generator uses the same PBKDF2-SHA256 parameters as the deployed authentication code: 210,000 iterations, a random 16-byte salt, and a 256-bit derived hash.
