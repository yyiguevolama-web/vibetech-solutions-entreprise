-- Notifications automatiques liées aux tâches et aux projets.
-- À exécuter après enterprise-upgrade.sql.
create or replace function public.notify_team_task_changes()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  target_user uuid;
  notification_title text;
  notification_body text;
begin
  if tg_op = 'INSERT' then
    target_user := new.assigned_to;
    notification_title := 'Nouvelle tâche assignée';
    notification_body := new.title;
  elsif tg_op = 'UPDATE' and old.status is distinct from new.status then
    target_user := new.created_by;
    notification_title := 'Avancement d’une tâche modifié';
    notification_body := new.title || ' · ' || new.status;
  else
    return new;
  end if;
  if target_user is not null and target_user is distinct from auth.uid() then
    insert into public.team_notifications(user_id,title,body,href)
    values(target_user,notification_title,notification_body,'/equipe/projets');
  end if;
  return new;
end;
$$;
drop trigger if exists project_tasks_notify_members on public.project_tasks;
create trigger project_tasks_notify_members
after insert or update of status on public.project_tasks
for each row execute function public.notify_team_task_changes();

create or replace function public.notify_project_creator()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op='UPDATE' and old.status is distinct from new.status and new.created_by is distinct from auth.uid() then
    insert into public.team_notifications(user_id,title,body,href)
    values(new.created_by,'État du projet modifié',new.name || ' · ' || new.status,'/equipe/projets');
  end if;
  return new;
end;
$$;
drop trigger if exists projects_notify_creator on public.projects;
create trigger projects_notify_creator
after update of status on public.projects
for each row execute function public.notify_project_creator();
