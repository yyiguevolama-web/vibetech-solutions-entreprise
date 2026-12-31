-- Identifiant de connexion VibeTech Academy pour les apprenants.
-- À exécuter dans Supabase SQL Editor avant d'activer la nouvelle connexion.
alter table public.profiles
  add column if not exists username text;

create unique index if not exists profiles_username_lower_uidx
  on public.profiles (lower(username))
  where username is not null;

comment on column public.profiles.username is
  'Identifiant unique utilisé pour la connexion à VibeTech Academy.';
