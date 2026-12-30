-- Ajout TEAM par adresse e-mail : recherche directement dans Supabase Auth.
-- Permet d'ajouter un compte existant même si sa ligne profiles est absente.
create or replace function public.academy_admin_add_team_member_by_email(
 p_team_id uuid,
 p_email text
)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
 v_user_id uuid;
begin
 if auth.uid() is null then
  raise exception 'Connexion requise';
 end if;

 if not public.academy_is_admin()
    and not exists(
      select 1 from public.academy_ai_team_members
      where team_id=p_team_id and user_id=auth.uid() and member_role='owner'
    ) then
  raise exception 'Accès refusé';
 end if;

 if p_email is null or length(trim(p_email))=0 then
  raise exception 'Adresse e-mail obligatoire';
 end if;

 select id into v_user_id
 from auth.users
 where lower(email)=lower(trim(p_email))
 limit 1;

 if v_user_id is null then
  raise exception 'Aucun compte VibeTech Academy trouvé avec cette adresse e-mail';
 end if;

 if not exists(
   select 1 from public.academy_ai_teams
   where id=p_team_id and status='active' and expires_at>now()
 ) then
  raise exception 'Équipe inactive ou expirée';
 end if;

 insert into public.academy_ai_team_members(team_id,user_id,member_role)
 values(p_team_id,v_user_id,'member')
 on conflict(team_id,user_id) do nothing;

 return v_user_id;
end;
$$;

revoke all on function public.academy_admin_add_team_member_by_email(uuid,text) from public;
grant execute on function public.academy_admin_add_team_member_by_email(uuid,text) to authenticated;
