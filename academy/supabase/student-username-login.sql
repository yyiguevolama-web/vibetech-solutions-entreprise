-- Identifiant de connexion VibeTech Academy pour les apprenants.
-- À exécuter dans Supabase SQL Editor avant d'activer la nouvelle connexion.
alter table public.profiles
  add column if not exists username text;

create unique index if not exists profiles_username_lower_uidx
  on public.profiles (lower(username))
  where username is not null;

-- Attribue également un identifiant aux comptes déjà présents.
do $$
declare
  p record;
  words text[];
  first_part text;
  last_part text;
  base_name text;
  candidate text;
  suffix integer;
begin
  for p in
    select id, full_name, email
    from public.profiles
    where username is null
    order by created_at, id
  loop
    words := string_to_array(
      regexp_replace(trim(coalesce(p.full_name, '')), '\\s+', ' ', 'g'),
      ' '
    );
    first_part := '';
    last_part := '';
    if coalesce(array_length(words, 1), 0) > 0 then
      first_part := words[1];
      last_part := words[array_length(words, 1)];
    end if;

    first_part := regexp_replace(
      translate(lower(first_part),
        'áàâäãåéèêëíìîïóòôöõúùûüýÿçñ',
        'aaaaaaeeeeiiiiooooouuuuyycn'),
      '[^a-z0-9]', '', 'g'
    );
    last_part := regexp_replace(
      translate(lower(last_part),
        'áàâäãåéèêëíìîïóòôöõúùûüýÿçñ',
        'aaaaaaeeeeiiiiooooouuuuyycn'),
      '[^a-z0-9]', '', 'g'
    );

    if first_part = '' then
      first_part := regexp_replace(
        translate(lower(split_part(coalesce(p.email, ''), '@', 1)),
          'áàâäãåéèêëíìîïóòôöõúùûüýÿçñ',
          'aaaaaaeeeeiiiiooooouuuuyycn'),
        '[^a-z0-9]', '', 'g'
      );
    end if;
    if first_part = '' then first_part := 'apprenant'; end if;

    if last_part <> '' and last_part <> first_part then
      base_name := first_part || '.' || last_part;
    else
      base_name := first_part;
    end if;

    candidate := base_name;
    suffix := 2;
    while exists (
      select 1 from public.profiles x
      where lower(x.username) = lower(candidate) and x.id <> p.id
    ) loop
      candidate := base_name || lpad(suffix::text, 2, '0');
      suffix := suffix + 1;
    end loop;

    update public.profiles set username = candidate where id = p.id;
  end loop;
end $$;

comment on column public.profiles.username is
  'Identifiant unique utilisé pour la connexion à VibeTech Academy.';
