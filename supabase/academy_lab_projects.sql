-- VibeTech Academy — sauvegarde cloud des projets du laboratoire
-- À exécuter une seule fois dans Supabase > SQL Editor.
create table if not exists public.academy_lab_projects (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  language text not null,
  code text not null default '',
  updated_at timestamptz not null default now()
);
create index if not exists academy_lab_projects_user_updated_idx
  on public.academy_lab_projects(user_id, updated_at desc);
alter table public.academy_lab_projects enable row level security;
drop policy if exists "Students read their lab projects" on public.academy_lab_projects;
create policy "Students read their lab projects"
  on public.academy_lab_projects for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists "Students create their lab projects" on public.academy_lab_projects;
create policy "Students create their lab projects"
  on public.academy_lab_projects for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists "Students update their lab projects" on public.academy_lab_projects;
create policy "Students update their lab projects"
  on public.academy_lab_projects for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
drop policy if exists "Students delete their lab projects" on public.academy_lab_projects;
create policy "Students delete their lab projects"
  on public.academy_lab_projects for delete to authenticated
  using (user_id = (select auth.uid()));
grant select, insert, update, delete on public.academy_lab_projects to authenticated;
