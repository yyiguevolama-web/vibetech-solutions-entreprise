-- VibeTech Academy — harmonisation du catalogue sans suppression.
-- Fusionne les contenus des doublons dans les formations à conserver.
-- Les cours doublons restent en base et sont simplement dépubliés.
-- Les identifiants des leçons sont conservés : la progression des apprenants reste attachée aux mêmes leçons.

begin;

do $$
declare
  pair record;
  keep_id uuid;
  duplicate_id uuid;
  duplicate_module record;
  matching_module_id uuid;
  next_position integer;
begin
  for pair in
    select * from (values
      ('Développement Full Stack — De zéro à une application complète', 'Développement Full Stack', 'Débutant à avancé', 'Intermédiaire'),
      ('Design UI/UX professionnel', 'Design d’interfaces', null::text, 'Débutant à intermédiaire'),
      ('Cybersécurité et protection des données', 'Cybersécurité défensive', null::text, 'Débutant'),
      ('Marketing digital et acquisition', 'Marketing digital et acquisition', 'Débutant à intermédiaire', 'Débutant'),
      ('Gestion de projet agile', 'Gestion de projet agile', 'Intermédiaire', 'Débutant à intermédiaire')
    ) as p(keep_title, duplicate_title, keep_level, duplicate_level)
  loop
    select c.id into keep_id
    from public.academy_courses c
    where c.title = pair.keep_title
      and (pair.keep_level is null or lower(coalesce(c.level,'')) = lower(pair.keep_level))
    order by
      (select count(*) from public.academy_modules m where m.course_id=c.id) desc,
      c.created_at desc
    limit 1;

    if keep_id is null then
      raise exception 'Formation à conserver introuvable : % (niveau %)', pair.keep_title, pair.keep_level;
    end if;

    select c.id into duplicate_id
    from public.academy_courses c
    where c.title = pair.duplicate_title
      and lower(coalesce(c.level,'')) = lower(pair.duplicate_level)
      and c.id <> keep_id
    order by
      (select count(*) from public.academy_modules m where m.course_id=c.id) desc,
      c.created_at desc
    limit 1;

    if duplicate_id is null then
      raise exception 'Doublon introuvable : % (niveau %)', pair.duplicate_title, pair.duplicate_level;
    end if;

    -- Fusionner les modules. Si un module du même nom existe déjà,
    -- ses leçons sont transférées sans changer leurs identifiants.
    for duplicate_module in
      select m.id, m.title, m.description, m.position
      from public.academy_modules m
      where m.course_id = duplicate_id
      order by m.position, m.created_at
    loop
      matching_module_id := null;

      select m.id into matching_module_id
      from public.academy_modules m
      where m.course_id = keep_id
        and lower(trim(m.title)) = lower(trim(duplicate_module.title))
      order by m.position
      limit 1;

      if matching_module_id is null then
        select coalesce(max(m.position), -1) + 1 into next_position
        from public.academy_modules m where m.course_id = keep_id;

        update public.academy_modules
        set course_id = keep_id, position = next_position
        where id = duplicate_module.id;
      else
        select coalesce(max(l.position), -1) + 1 into next_position
        from public.academy_lessons l where l.module_id = matching_module_id;

        update public.academy_lessons
        set module_id = matching_module_id, position = position + next_position
        where module_id = duplicate_module.id;

        -- On garde le module d'origine dans le cours archivé, sans le supprimer.
        update public.academy_modules
        set title = 'Archive de fusion — ' || title,
            description = coalesce(description, '') || ' Contenu transféré dans la formation conservée.'
        where id = duplicate_module.id;
      end if;
    end loop;

    -- Transférer les inscriptions vers la formation conservée.
    -- Les anciennes lignes restent présentes dans le cours archivé.
    insert into public.academy_enrollments(user_id, course_id, enrolled_at)
    select e.user_id, keep_id, e.enrolled_at
    from public.academy_enrollments e
    where e.course_id = duplicate_id
    on conflict (user_id, course_id) do nothing;

    -- Déplacer les certificats lorsqu'il n'existe pas déjà un certificat
    -- pour la même personne sur la formation conservée.
    update public.academy_certificates cert
    set course_id = keep_id
    where cert.course_id = duplicate_id
      and not exists (
        select 1 from public.academy_certificates existing
        where existing.course_id = keep_id and existing.user_id = cert.user_id
      );

    -- Déplacer les questionnaires si la formation conservée n'en possède pas.
    if not exists (select 1 from public.academy_quizzes q where q.course_id = keep_id) then
      update public.academy_quizzes
      set course_id = keep_id
      where course_id = duplicate_id;
    end if;

    update public.academy_courses
    set published = false
    where id = duplicate_id;

    update public.academy_courses
    set published = true
    where id = keep_id;
  end loop;
end $$;

-- Retirer la mention technique des descriptions, pour toutes les formations.
update public.academy_courses
set description = regexp_replace(
  coalesce(description, ''),
  '^Formation officielle importée depuis les PDF VibeTech[.][[:space:]]*',
  ''
)
where description like 'Formation officielle importée depuis les PDF VibeTech.%';

-- Clarifier les prérequis du Full Stack sans promettre un apprentissage sans bases.
update public.academy_courses
set level = 'Débutant à avancé',
    description = 'Parcours complet pour construire une application web de bout en bout avec React, Next.js, Node.js, API REST, SQL, authentification, sécurité, tests et déploiement. Prérequis : connaître les bases de HTML, CSS et JavaScript. Si tu débutes totalement, commence par la formation Développement web.'
where title = 'Développement Full Stack — De zéro à une application complète';

-- Une seule catégorie pour les formations de cybersécurité.
update public.academy_courses
set category = 'Cybersécurité'
where lower(coalesce(category,'')) in ('sécurité', 'cybersécurité')
   or title ilike '%cybersécurité%';

commit;

-- Rapport de contrôle : vérifier le nombre de modules et de leçons après fusion.
select
  c.title,
  c.level,
  c.category,
  c.published,
  count(distinct m.id) as modules,
  count(l.id) as lecons,
  count(l.id) filter (where length(trim(coalesce(l.content,''))) > 500) as lecons_detaillees,
  count(l.id) filter (where length(trim(coalesce(l.content,''))) <= 500) as lecons_a_verifier
from public.academy_courses c
left join public.academy_modules m on m.course_id = c.id
left join public.academy_lessons l on l.module_id = m.id
where
  c.title ilike '%Full Stack%'
  or c.title ilike '%Design UI/UX%'
  or c.title ilike '%Design d’interfaces%'
  or c.title ilike '%Cybersécurité%'
  or c.title ilike '%Marketing digital%'
  or c.title ilike '%Gestion de projet agile%'
  or c.title ilike '%Python%'
  or c.title ilike '%Tests logiciels%'
  or c.title ilike '%Développement web%'
group by c.id, c.title, c.level, c.category, c.published
order by c.title, c.published desc, c.level;
