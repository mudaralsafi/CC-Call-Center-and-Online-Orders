-- Exported from the LIVE Supabase migration history.
-- Version: 20260814102742
-- Name: city_center_user_accounts_roles

create table if not exists public.cc_users (
  id uuid primary key default gen_random_uuid(),
  username text not null,
  full_name text not null default '',
  role text not null check (role in ('Admin','Supervisor','Branch Manager','Call Center Agent')),
  branch text null check (branch is null or branch in ('Harithiya','Saydia','Naseem','Baghdad Mall','Babylon Mall','Jadriya Mall')),
  salt_b64 text not null,
  hash_b64 text not null,
  iterations integer not null default 210000 check (iterations >= 100000),
  active boolean not null default true,
  created_by uuid null references public.cc_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_login_at timestamptz null,
  constraint cc_users_branch_role_check check ((role = 'Branch Manager' and branch is not null) or role <> 'Branch Manager')
);
create unique index if not exists cc_users_username_lower_uidx on public.cc_users (lower(username));
create index if not exists cc_users_role_idx on public.cc_users(role);
create index if not exists cc_users_branch_idx on public.cc_users(branch) where branch is not null;
alter table public.cc_users enable row level security;
revoke all on public.cc_users from public, anon, authenticated;
grant select, insert, update, delete on public.cc_users to service_role;

alter table public.cc_sessions add column if not exists user_id uuid null references public.cc_users(id) on delete cascade;
alter table public.cc_sessions add column if not exists username text null;
alter table public.cc_sessions add column if not exists display_name text null;
create index if not exists cc_sessions_user_id_idx on public.cc_sessions(user_id);

delete from public.cc_sessions;

insert into public.cc_users (username, full_name, role, branch, salt_b64, hash_b64, iterations, active)
select 'YOUR_INITIAL_ADMIN_USERNAME', 'YOUR_INITIAL_ADMIN_FULL_NAME', 'Admin', 'YOUR_INITIAL_ADMIN_BRANCH', 'YOUR_INITIAL_ADMIN_SALT_B64', 'YOUR_INITIAL_ADMIN_HASH_B64', 210000, true
where not exists (select 1 from public.cc_users);


