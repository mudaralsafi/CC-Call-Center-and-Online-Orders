import { pbkdf2Sync, randomBytes } from "node:crypto";

const required = ["ADMIN_USERNAME", "ADMIN_FULL_NAME", "ADMIN_BRANCH", "ADMIN_PASSWORD"];
for (const name of required) {
  if (!process.env[name]) {
    console.error(`Missing required environment variable: ${name}`);
    process.exit(1);
  }
}

const escapeSql = (value) => String(value).replaceAll("'", "''");
const iterations = Number(process.env.ADMIN_PBKDF2_ITERATIONS || 210000);
const salt = randomBytes(16);
const hash = pbkdf2Sync(process.env.ADMIN_PASSWORD, salt, iterations, 32, "sha256");

const username = escapeSql(process.env.ADMIN_USERNAME.toLowerCase().trim());
const fullName = escapeSql(process.env.ADMIN_FULL_NAME.trim());
const branch = escapeSql(process.env.ADMIN_BRANCH.trim());

console.log(`-- Generated bootstrap administrator. Review before executing.\n
insert into public.cc_users
  (username, full_name, role, branch, salt_b64, hash_b64, iterations, active)
values
  ('${username}', '${fullName}', 'Admin', '${branch}', '${salt.toString("base64")}', '${hash.toString("base64")}', ${iterations}, true)
on conflict (username) do update set
  full_name = excluded.full_name,
  role = excluded.role,
  branch = excluded.branch,
  salt_b64 = excluded.salt_b64,
  hash_b64 = excluded.hash_b64,
  iterations = excluded.iterations,
  active = true,
  updated_at = now();`);
