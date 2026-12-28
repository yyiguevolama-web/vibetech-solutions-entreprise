-- Activer les événements temps réel pour la messagerie et le journal d'activité.
-- À exécuter après enterprise-upgrade.sql dans Supabase SQL Editor.
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='team_messages') then
    alter publication supabase_realtime add table public.team_messages;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='team_activity_logs') then
    alter publication supabase_realtime add table public.team_activity_logs;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='team_notifications') then
    alter publication supabase_realtime add table public.team_notifications;
  end if;
end $$;
