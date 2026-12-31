create table if not exists public.academy_password_reset_requests (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 email text not null,
 full_name text,
 username text,
 status text not null default 'pending' check (status in ('pending','completed')),
 created_at timestamptz not null default now(),
 resolved_at timestamptz
);
create index if not exists academy_password_reset_requests_pending_idx
 on public.academy_password_reset_requests(status, created_at);
alter table public.academy_password_reset_requests enable row level security;
-- Accès exclusivement via les routes serveur utilisant la clé service_role.
