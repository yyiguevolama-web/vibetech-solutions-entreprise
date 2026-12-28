-- VibeTech Enterprise upgrade 2026-12
-- Migration additive: ne supprime aucun compte, projet ou tâche.
begin;

-- Exiger une session MFA de niveau AAL2 pour les administrateurs,
-- y compris lors d'un accès direct à Supabase (sans passer par l'interface web).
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
      and (select auth.jwt() ->> 'aal') = 'aal2'
  );
$$;
create or replace function public.is_team_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_team_admin() or exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'member'
      and p.invited = true
  );
$$;
-- 1) Réduire les privilèges de modification des profils.
drop policy if exists "Members can update own basic profile" on public.profiles;
revoke update on table public.profiles from anon, authenticated;
grant update (job_title) on public.profiles to authenticated;

-- 2) Permissions de projets et tâches : les membres actifs peuvent lire/créer.
-- Seuls l'administrateur ou le créateur peuvent modifier/supprimer un projet.
drop policy if exists "Team members can update projects" on public.projects;
drop policy if exists "Admins or project creators can update projects" on public.projects;
create policy "Admins or project creators can update projects"
on public.projects for update to authenticated
using (public.is_team_admin() or created_by = (select auth.uid()))
with check (public.is_team_member() and (public.is_team_admin() or created_by = (select auth.uid())));
drop policy if exists "Team members can delete projects" on public.projects;
drop policy if exists "Admins or project creators can delete projects" on public.projects;
create policy "Admins or project creators can delete projects"
on public.projects for delete to authenticated
using (public.is_team_admin() or created_by = (select auth.uid()));

-- Les tâches sont modifiables par l'admin, leur créateur ou la personne assignée.
drop policy if exists "Team members can update tasks" on public.project_tasks;
drop policy if exists "Authorized members can update tasks" on public.project_tasks;
create policy "Authorized members can update tasks"
on public.project_tasks for update to authenticated
using (public.is_team_admin() or created_by = (select auth.uid()) or assigned_to = (select auth.uid()))
with check (
  public.is_team_member()
  and (public.is_team_admin() or created_by = (select auth.uid()) or assigned_to = (select auth.uid()))
  and (assigned_to is null or exists (
    select 1 from public.profiles p
    where p.id = assigned_to and (p.role = 'admin' or (p.role = 'member' and p.invited = true))
  ))
);
drop policy if exists "Team members can delete tasks" on public.project_tasks;
drop policy if exists "Admins or task creators can delete tasks" on public.project_tasks;
create policy "Admins or task creators can delete tasks"
on public.project_tasks for delete to authenticated
using (public.is_team_admin() or created_by = (select auth.uid()));

-- Protéger les champs d'attribution contre l'auto-assignation à un compte non invité.
create or replace function public.validate_project_task_assignment()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and old.created_by is distinct from new.created_by then
    raise exception 'created_by cannot be changed';
  end if;
  if new.assigned_to is not null and not exists (
    select 1 from public.profiles p
    where p.id = new.assigned_to
      and (p.role = 'admin' or (p.role = 'member' and p.invited = true))
  ) then
    raise exception 'assigned_to must be an active team member';
  end if;
  return new;
end;
$$;
drop trigger if exists project_tasks_validate_assignment on public.project_tasks;
create trigger project_tasks_validate_assignment
before insert or update on public.project_tasks
for each row execute function public.validate_project_task_assignment();

-- 3) Journal d'activité (historique des opérations sur projets et tâches).
create table if not exists public.team_activity_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  entity_type text not null check (entity_type in ('project','task')),
  entity_id uuid not null,
  action text not null check (action in ('created','updated','deleted')),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists team_activity_logs_created_at_idx on public.team_activity_logs(created_at desc);
create index if not exists team_activity_logs_actor_idx on public.team_activity_logs(actor_id);
alter table public.team_activity_logs enable row level security;
drop policy if exists "Team can read activity logs" on public.team_activity_logs;
create policy "Team can read activity logs" on public.team_activity_logs
for select to authenticated using (public.is_team_member());
revoke all on public.team_activity_logs from anon, authenticated;
grant select on public.team_activity_logs to authenticated;

create or replace function public.log_team_activity()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  entity_id_value uuid;
  action_value text;
  actor_value uuid;
begin
  actor_value := auth.uid();
  if tg_op = 'DELETE' then
    entity_id_value := old.id;
    action_value := 'deleted';
  elsif tg_op = 'INSERT' then
    entity_id_value := new.id;
    action_value := 'created';
  else
    entity_id_value := new.id;
    action_value := 'updated';
  end if;
  insert into public.team_activity_logs(actor_id,entity_type,entity_id,action,details)
  values (actor_value, tg_argv[0], entity_id_value, action_value,
    case when tg_op = 'DELETE' then jsonb_build_object('name',coalesce(to_jsonb(old)->>'name',to_jsonb(old)->>'title'))
    else jsonb_build_object('name',coalesce(to_jsonb(new)->>'name',to_jsonb(new)->>'title')) end);
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;
drop trigger if exists projects_activity_log on public.projects;
create trigger projects_activity_log after insert or update or delete on public.projects
for each row execute function public.log_team_activity('project');
drop trigger if exists tasks_activity_log on public.project_tasks;
create trigger tasks_activity_log after insert or update or delete on public.project_tasks
for each row execute function public.log_team_activity('task');

-- 4) Messagerie interne et notifications.
create table if not exists public.team_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid references auth.users(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 4000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists team_messages_created_idx on public.team_messages(created_at desc);
create index if not exists team_messages_recipient_idx on public.team_messages(recipient_id,read_at);
alter table public.team_messages enable row level security;
drop policy if exists "Team members can read relevant messages" on public.team_messages;
create policy "Team members can read relevant messages" on public.team_messages
for select to authenticated using (public.is_team_member() and (sender_id=(select auth.uid()) or recipient_id is null or recipient_id=(select auth.uid())));
drop policy if exists "Team members can send messages" on public.team_messages;
create policy "Team members can send messages" on public.team_messages
for insert to authenticated with check (public.is_team_member() and sender_id=(select auth.uid()) and (recipient_id is null or exists(select 1 from public.profiles p where p.id=recipient_id and (p.role='admin' or (p.role='member' and p.invited=true)))));
drop policy if exists "Recipients can mark messages read" on public.team_messages;
create policy "Recipients can mark messages read" on public.team_messages
for update to authenticated using (recipient_id=(select auth.uid())) with check (recipient_id=(select auth.uid()));
grant select,insert,update on public.team_messages to authenticated;

create table if not exists public.team_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 140),
  body text not null default '',
  href text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists team_notifications_user_idx on public.team_notifications(user_id,created_at desc);
alter table public.team_notifications enable row level security;
drop policy if exists "Members read own notifications" on public.team_notifications;
create policy "Members read own notifications" on public.team_notifications
for select to authenticated using (public.is_team_member() and user_id=(select auth.uid()));
drop policy if exists "Members update own notifications" on public.team_notifications;
create policy "Members update own notifications" on public.team_notifications
for update to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
grant select,update on public.team_notifications to authenticated;

-- 5) Outils métier partagés : CRM, campagnes, finances, QA, livraisons et maquettes.
create table if not exists public.crm_leads (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 140),
  email text, phone text, company text, source text, notes text not null default '',
  stage text not null default 'new' check (stage in ('new','contacted','qualified','proposal','won','lost')),
  owner_id uuid references auth.users(id) on delete set null,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.marketing_campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 140),
  channel text not null default 'social',
  status text not null default 'draft' check (status in ('draft','scheduled','active','completed')),
  budget numeric(12,2) not null default 0 check (budget >= 0),
  starts_on date, ends_on date, notes text not null default '',
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.finance_entries (
  id uuid primary key default gen_random_uuid(),
  label text not null check (char_length(trim(label)) between 2 and 160),
  entry_type text not null check (entry_type in ('income','expense')),
  amount numeric(12,2) not null check (amount > 0),
  category text not null default 'Autre',
  entry_date date not null default current_date,
  notes text not null default '',
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
create table if not exists public.qa_issues (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 2 and 180),
  description text not null default '',
  severity text not null default 'medium' check (severity in ('low','medium','high','critical')),
  status text not null default 'open' check (status in ('open','in_progress','fixed','verified')),
  project_id uuid references public.projects(id) on delete set null,
  assignee_id uuid references public.profiles(id) on delete set null,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.design_deliverables (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 2 and 160),
  asset_url text,
  preview_url text,
  status text not null default 'draft' check (status in ('draft','review','approved','rejected')),
  feedback text not null default '',
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.development_deliveries (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 2 and 160),
  repository_url text, pull_request_url text, version text,
  status text not null default 'planned' check (status in ('planned','in_progress','review','released')),
  notes text not null default '',
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['crm_leads','marketing_campaigns','finance_entries','qa_issues','design_deliverables','development_deliveries'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('drop policy if exists "Active team can read %I" on public.%I',t,t);
    execute format('create policy "Active team can read %I" on public.%I for select to authenticated using (public.is_team_member())',t,t);
    execute format('drop policy if exists "Active team can create %I" on public.%I',t,t);
    execute format('create policy "Active team can create %I" on public.%I for insert to authenticated with check (public.is_team_member() and created_by=(select auth.uid()))',t,t);
    execute format('drop policy if exists "Admins or creators can update %I" on public.%I',t,t);
    execute format('create policy "Admins or creators can update %I" on public.%I for update to authenticated using (public.is_team_admin() or created_by=(select auth.uid())) with check (public.is_team_member() and (public.is_team_admin() or created_by=(select auth.uid())))',t,t);
    execute format('drop policy if exists "Admins or creators can delete %I" on public.%I',t,t);
    execute format('create policy "Admins or creators can delete %I" on public.%I for delete to authenticated using (public.is_team_admin() or created_by=(select auth.uid()))',t,t);
    execute format('grant select,insert,update,delete on public.%I to authenticated',t);
  end loop;
end $$;

commit;
