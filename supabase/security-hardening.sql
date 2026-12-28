-- VibeTech Solutions Enterprise — durcissement des profils
-- À exécuter dans Supabase SQL Editor sur la base existante.
-- Empêche un collaborateur de s'accorder lui-même l'accès à l'équipe
-- en modifiant la colonne invited via l'API publique.

drop policy if exists "Members can update own basic profile" on public.profiles;

revoke update on table public.profiles from anon, authenticated;
grant update (job_title) on table public.profiles to authenticated;

-- L'administration peut toujours modifier le poste via l'interface.
-- Les colonnes role et invited ne sont plus modifiables par les clients connectés.
-- Les opérations sensibles sur ces colonnes doivent passer par le serveur
-- avec la clé service_role, qui ne doit jamais être exposée au navigateur.
