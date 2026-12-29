-- VibeTech Academy: récompenses mensuelles et propositions de postes provisoires.
-- Exécuter une seule fois dans Supabase SQL Editor après academy-schema.sql,
-- learning-gamification.sql et certification-system.sql.

create table if not exists public.academy_job_proposals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.academy_courses(id) on delete cascade,
  result_id uuid references public.academy_results(id) on delete set null,
  proposed_title text not null,
  course_category text,
  exam_score integer not null check (exam_score between 80 and 100),
  rationale text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now(),
  unique(user_id, course_id)
);

alter table public.academy_job_proposals enable row level security;
drop policy if exists "academy proposals own read" on public.academy_job_proposals;
create policy "academy proposals own read" on public.academy_job_proposals
  for select to authenticated using (user_id = auth.uid() or public.academy_is_admin());
drop policy if exists "academy admins manage proposals" on public.academy_job_proposals;
create policy "academy admins manage proposals" on public.academy_job_proposals
  for all to authenticated using (public.academy_is_admin()) with check (public.academy_is_admin());
revoke insert, update, delete on public.academy_job_proposals from anon, authenticated;
grant select on public.academy_job_proposals to authenticated;

create or replace function public.academy_submit_job_proposal(p_course_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_course public.academy_courses%rowtype;
  v_result public.academy_results%rowtype;
  v_total integer;
  v_done integer;
  v_title text;
  v_rationale text;
  v_proposal public.academy_job_proposals%rowtype;
begin
  if v_user is null then raise exception 'Connexion requise.'; end if;
  select * into v_course from public.academy_courses where id = p_course_id and published = true;
  if not found then raise exception 'Formation introuvable ou non publiée.'; end if;

  select r.* into v_result
  from public.academy_results r
  join public.academy_quizzes q on q.id = r.quiz_id
  where r.user_id = v_user and q.course_id = p_course_id and r.passed = true
  order by r.submitted_at desc limit 1;
  if not found then raise exception 'Réussis d’abord l’examen final pour proposer un poste.'; end if;

  select count(*) into v_total
  from public.academy_lessons l join public.academy_modules m on m.id = l.module_id
  where m.course_id = p_course_id;
  select count(*) into v_done
  from public.academy_progress p
  join public.academy_lessons l on l.id = p.lesson_id
  join public.academy_modules m on m.id = l.module_id
  where m.course_id = p_course_id and p.user_id = v_user and p.completed = true;
  if v_total = 0 or v_done <> v_total then
    raise exception 'Toutes les leçons doivent être validées avant la proposition de poste.';
  end if;

  v_title := case
    when lower(coalesce(v_course.category,'')) like '%développ%' or lower(v_course.title) like '%développ%' or lower(v_course.title) like '%program%' then 'Développeur junior'
    when lower(coalesce(v_course.category,'')) like '%sécur%' or lower(v_course.title) like '%cybersécur%' then 'Assistant en cybersécurité'
    when lower(coalesce(v_course.category,'')) like '%marketing%' or lower(v_course.title) like '%marketing%' then 'Assistant marketing digital'
    when lower(coalesce(v_course.category,'')) like '%design%' or lower(v_course.title) like '%design%' then 'Designer UI/UX junior'
    when lower(coalesce(v_course.category,'')) like '%qualité%' or lower(v_course.title) like '%test logiciel%' then 'Testeur logiciel junior (QA)'
    when lower(coalesce(v_course.category,'')) like '%management%' or lower(v_course.title) like '%gestion de projet%' then 'Assistant chef de projet'
    when lower(coalesce(v_course.category,'')) like '%bureautique%' then 'Assistant bureautique et administratif'
    when lower(coalesce(v_course.category,'')) like '%commercial%' then 'Assistant commercial'
    else 'Assistant opérationnel junior'
  end;
  v_rationale := format('Formation terminée à 100%% et examen final réussi avec %s%%. Poste suggéré selon la spécialité « %s ». Cette proposition reste soumise à validation humaine.', v_result.score, coalesce(v_course.category, v_course.title));

  insert into public.academy_job_proposals(user_id, course_id, result_id, proposed_title, course_category, exam_score, rationale)
  values(v_user, p_course_id, v_result.id, v_title, v_course.category, v_result.score, v_rationale)
  on conflict(user_id, course_id) do nothing;

  select * into v_proposal from public.academy_job_proposals
  where user_id = v_user and course_id = p_course_id;

  return jsonb_build_object(
    'id', v_proposal.id,
    'proposed_title', v_proposal.proposed_title,
    'status', v_proposal.status,
    'exam_score', v_proposal.exam_score,
    'rationale', v_proposal.rationale
  );
end;
$$;

create or replace function public.academy_review_job_proposal(p_proposal_id uuid, p_decision text, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_proposal public.academy_job_proposals%rowtype;
begin
  if not public.academy_is_admin() then raise exception 'Accès réservé à l’administration VibeTech Solutions Entreprise.'; end if;
  if p_decision not in ('approved','rejected') then raise exception 'Décision invalide.'; end if;

  update public.academy_job_proposals
  set status = p_decision,
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      review_note = nullif(trim(p_note), '')
  where id = p_proposal_id and status = 'pending'
  returning * into v_proposal;
  if not found then raise exception 'Proposition introuvable ou déjà traitée.'; end if;

  if p_decision = 'approved' then
    update public.profiles
    set job_title = v_proposal.proposed_title
    where id = v_proposal.user_id;
  end if;

  return jsonb_build_object('id', v_proposal.id, 'status', v_proposal.status, 'proposed_title', v_proposal.proposed_title);
end;
$$;

create or replace function public.academy_get_monthly_leaderboard()
returns table (
  rank bigint,
  learner_name text,
  monthly_xp bigint,
  lessons_completed bigint
)
language sql
stable
security definer
set search_path = public
as $$
  with monthly_scores as (
    select
      p.user_id,
      coalesce(nullif(trim(pr.full_name), ''), 'Apprenant') as display_name,
      count(*) filter (where p.completed = true) * 10 as points,
      count(*) filter (where p.completed = true) as lesson_count
    from public.academy_progress p
    join public.academy_lessons l on l.id = p.lesson_id
    join public.academy_modules m on m.id = l.module_id
    join public.academy_courses c on c.id = m.course_id and c.published = true
    join public.profiles pr on pr.id = p.user_id
    where p.completed = true
      and p.completed_at >= date_trunc('month', now())
      and p.completed_at < date_trunc('month', now()) + interval '1 month'
      and coalesce(pr.role, 'student') <> 'admin'
    group by p.user_id, pr.full_name
  ), ranked as (
    select row_number() over (order by points desc, lesson_count desc, display_name asc) as pos,
           display_name, points, lesson_count
    from monthly_scores
  )
  select pos, display_name, points, lesson_count
  from ranked order by pos limit 50;
$$;

create or replace function public.academy_get_badges()
returns table (
  badge_code text,
  badge_title text,
  badge_description text,
  earned boolean,
  progress integer,
  target integer
)
language sql
stable
security definer
set search_path = public
as $$
  with stats as (
    select coalesce(s.xp,0) as xp, coalesce(s.streak_days,0) as streak,
      (select count(*) from public.academy_progress p where p.user_id = auth.uid() and p.completed = true) as lessons,
      (select count(*) * 10 from public.academy_progress p where p.user_id = auth.uid()
       and p.completed = true and p.completed_at >= date_trunc('month', now())
       and p.completed_at < date_trunc('month', now()) + interval '1 month') as month_xp
    from (select auth.uid() as user_id) u
    left join public.academy_learning_stats s on s.user_id = u.user_id
  )
  select 'first_lesson', 'Premier pas', 'Valide ta première leçon.', lessons >= 1, least(lessons,1)::integer, 1 from stats
  union all select 'xp_100', 'Énergie 100', 'Atteins 100 XP au total.', xp >= 100, least(xp,100), 100 from stats
  union all select 'xp_500', 'Explorateur', 'Atteins 500 XP au total.', xp >= 500, least(xp,500), 500 from stats
  union all select 'streak_7', 'Régularité', 'Apprends pendant 7 jours consécutifs.', streak >= 7, least(streak,7), 7 from stats
  union all select 'month_100', 'Champion du mois', 'Gagne 100 XP pendant le mois en cours.', month_xp >= 100, least(month_xp,100)::integer, 100 from stats
  union all select 'month_300', 'Légende mensuelle', 'Gagne 300 XP pendant le mois en cours.', month_xp >= 300, least(month_xp,300)::integer, 300 from stats;
$$;

revoke all on function public.academy_submit_job_proposal(uuid) from public;
revoke all on function public.academy_review_job_proposal(uuid,text,text) from public;
revoke all on function public.academy_get_monthly_leaderboard() from public;
revoke all on function public.academy_get_badges() from public;
grant execute on function public.academy_submit_job_proposal(uuid) to authenticated;
grant execute on function public.academy_review_job_proposal(uuid,text,text) to authenticated;
grant execute on function public.academy_get_monthly_leaderboard() to authenticated;
grant execute on function public.academy_get_badges() to authenticated;
