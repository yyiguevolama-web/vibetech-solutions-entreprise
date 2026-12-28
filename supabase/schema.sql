-- VibeTech Solutions Enterprise — schéma Supabase initial
-- À exécuter dans Supabase > SQL Editor. Ce script est idempotent.
-- Il ne supprime PAS les comptes Auth existants.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'member'
    check (role in ('admin', 'member')),
  invited boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Crée aussi les profils des comptes Auth déjà existants.
insert into public.profiles (id, email, full_name)
select
  u.id,
  u.email,
  coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name')
from auth.users u
on conflict (id) do update
  set email = excluded.email;

alter table public.profiles add column if not exists invited boolean not null default false;
alter table public.profiles add column if not exists job_title text not null default 'Collaborateur';

create index if not exists profiles_role_idx on public.profiles(role);
create index if not exists profiles_email_idx on public.profiles(lower(email));

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_team_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'admin'
  );
$$;

alter table public.profiles enable row level security;

drop policy if exists "Members can read own profile" on public.profiles;
create policy "Members can read own profile"
on public.profiles for select
to authenticated
using (id = (select auth.uid()));

drop policy if exists "Admins can read all profiles" on public.profiles;
create policy "Admins can read all profiles"
on public.profiles for select
to authenticated
using (public.is_team_admin());

drop policy if exists "Members can update own basic profile" on public.profiles;
create policy "Members can update own basic profile"
on public.profiles for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()) and role = 'member');

drop policy if exists "Admins can update profiles" on public.profiles;
create policy "Admins can update profiles"
on public.profiles for update
to authenticated
using (public.is_team_admin())
with check (public.is_team_admin());

grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;

-- Après avoir créé/connecté le compte administrateur, promouvoir son profil :
-- update public.profiles set role = 'admin'
-- where lower(email) = lower('VOTRE_EMAIL_ADMIN');


-- Gestion collaborative des projets VibeTech
create or replace function public.is_team_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and (p.role = 'admin' or (p.role = 'member' and p.invited = true))
  );
$$;

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 120),
  description text not null default '',
  status text not null default 'planning' check (status in ('planning','in_progress','on_hold','completed')),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  due_date date,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 2 and 160),
  description text not null default '',
  status text not null default 'todo' check (status in ('todo','in_progress','done')),
  assigned_to uuid references public.profiles(id) on delete set null,
  due_date date,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_status_idx on public.projects(status);
create index if not exists projects_due_date_idx on public.projects(due_date);
create index if not exists project_tasks_project_id_idx on public.project_tasks(project_id);
create index if not exists project_tasks_assigned_to_idx on public.project_tasks(assigned_to);

alter table public.projects enable row level security;
alter table public.project_tasks enable row level security;

drop policy if exists "Team members can view projects" on public.projects;
create policy "Team members can view projects" on public.projects for select to authenticated using (public.is_team_member());
drop policy if exists "Team members can create projects" on public.projects;
create policy "Team members can create projects" on public.projects for insert to authenticated with check (public.is_team_member() and created_by = (select auth.uid()));
drop policy if exists "Team members can update projects" on public.projects;
create policy "Team members can update projects" on public.projects for update to authenticated using (public.is_team_member()) with check (public.is_team_member());
drop policy if exists "Team members can delete projects" on public.projects;
create policy "Team members can delete projects" on public.projects for delete to authenticated using (public.is_team_member());

drop policy if exists "Team members can view tasks" on public.project_tasks;
create policy "Team members can view tasks" on public.project_tasks for select to authenticated using (public.is_team_member());
drop policy if exists "Team members can create tasks" on public.project_tasks;
create policy "Team members can create tasks" on public.project_tasks for insert to authenticated with check (public.is_team_member() and created_by = (select auth.uid()));
drop policy if exists "Team members can update tasks" on public.project_tasks;
create policy "Team members can update tasks" on public.project_tasks for update to authenticated using (public.is_team_member()) with check (public.is_team_member());
drop policy if exists "Team members can delete tasks" on public.project_tasks;
create policy "Team members can delete tasks" on public.project_tasks for delete to authenticated using (public.is_team_member());

grant execute on function public.is_team_member() to authenticated;
grant select, insert, update, delete on public.projects, public.project_tasks to authenticated;


-- Accès contrôlé à l'annuaire interne pour l'assignation des tâches.
-- Seuls les collaborateurs autorisés peuvent consulter les profils des membres invités.
drop policy if exists "Team members can view invited collaborator profiles" on public.profiles;
create policy "Team members can view invited collaborator profiles"
on public.profiles for select
to authenticated
using (
  public.is_team_member()
  and (invited = true or role = 'admin')
);

-- Mise à jour automatique des dates de modification.
drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

drop trigger if exists project_tasks_set_updated_at on public.project_tasks;
create trigger project_tasks_set_updated_at
before update on public.project_tasks
for each row execute function public.set_updated_at();



-- SECURITY HARDENING: prevent users from granting themselves team access
-- Les collaborateurs ne doivent jamais pouvoir modifier invited ou role eux-mêmes.
drop policy if exists "Members can update own basic profile" on public.profiles;
revoke update on table public.profiles from anon, authenticated;
grant update (job_title) on table public.profiles to authenticated;
