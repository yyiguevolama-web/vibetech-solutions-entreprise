-- VibeTech Academy — rôle Formateur et contrôle des sessions d'examen.
-- À exécuter dans Supabase SQL Editor avant le déploiement de l'interface.
begin;

-- Le rôle reste une valeur textuelle dans profiles : aucun changement de type n'est requis.
create or replace function public.academy_is_trainer()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='formateur') $$;

create table if not exists public.academy_course_trainers (
  course_id uuid not null references public.academy_courses(id) on delete cascade,
  trainer_id uuid not null references auth.users(id) on delete cascade,
  assigned_by uuid references auth.users(id) on delete set null,
  assigned_at timestamptz not null default now(),
  primary key(course_id, trainer_id)
);

create or replace function public.academy_can_manage_course(p_course_id uuid)
returns boolean language sql stable security definer set search_path=public
as $$
  select public.academy_is_admin()
    or exists(select 1 from public.academy_course_trainers a
              where a.course_id=p_course_id and a.trainer_id=auth.uid())
$$;

create table if not exists public.academy_exam_sessions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.academy_courses(id) on delete cascade,
  quiz_id uuid not null references public.academy_quizzes(id) on delete cascade,
  published boolean not null default false,
  is_open boolean not null default false,
  duration_minutes integer not null default 60 check(duration_minutes between 5 and 240),
  opens_at timestamptz,
  closes_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique(quiz_id)
);

alter table public.academy_course_trainers enable row level security;
alter table public.academy_exam_sessions enable row level security;

drop policy if exists "academy admin manages course trainers" on public.academy_course_trainers;
create policy "academy admin manages course trainers" on public.academy_course_trainers
for all to authenticated using(public.academy_is_admin()) with check(public.academy_is_admin());

drop policy if exists "academy trainers read own assignments" on public.academy_course_trainers;
create policy "academy trainers read own assignments" on public.academy_course_trainers
for select to authenticated using(trainer_id=auth.uid() or public.academy_is_admin());

drop policy if exists "academy exam sessions visible" on public.academy_exam_sessions;
create policy "academy exam sessions visible" on public.academy_exam_sessions
for select to authenticated using(
  public.academy_is_admin()
  or public.academy_can_manage_course(course_id)
  or (published=true and is_open=true)
);

drop policy if exists "academy managers create exam sessions" on public.academy_exam_sessions;
create policy "academy managers create exam sessions" on public.academy_exam_sessions
for insert to authenticated with check(public.academy_can_manage_course(course_id) and created_by=auth.uid());

drop policy if exists "academy managers update exam sessions" on public.academy_exam_sessions;
create policy "academy managers update exam sessions" on public.academy_exam_sessions
for update to authenticated using(public.academy_can_manage_course(course_id))
with check(public.academy_can_manage_course(course_id));

drop policy if exists "academy managers delete exam sessions" on public.academy_exam_sessions;
create policy "academy managers delete exam sessions" on public.academy_exam_sessions
for delete to authenticated using(public.academy_can_manage_course(course_id));

-- Un formateur ne peut modifier que les questionnaires des formations qui lui sont attribuées.
drop policy if exists "academy managers manage quizzes" on public.academy_quizzes;
create policy "academy managers manage quizzes" on public.academy_quizzes
for all to authenticated using(public.academy_can_manage_course(course_id))
with check(public.academy_can_manage_course(course_id));

-- Publication et ouverture sont deux actions explicites et distinctes.
create or replace function public.academy_set_exam_session(
  p_course_id uuid, p_published boolean, p_is_open boolean,
  p_duration_minutes integer default 60,
  p_opens_at timestamptz default null, p_closes_at timestamptz default null
) returns public.academy_exam_sessions
language plpgsql security definer set search_path=public
as $$
declare v_quiz public.academy_quizzes%rowtype; v_session public.academy_exam_sessions%rowtype;
begin
  if auth.uid() is null or not public.academy_can_manage_course(p_course_id) then
    raise exception 'Accès refusé : seuls l’administrateur ou le formateur affecté peuvent gérer cet examen.';
  end if;
  if p_duration_minutes < 5 or p_duration_minutes > 240 then
    raise exception 'La durée doit être comprise entre 5 et 240 minutes.';
  end if;
  if p_is_open and not p_published then
    raise exception 'Publie l’examen avant d’ouvrir la session.';
  end if;
  select * into v_quiz from public.academy_quizzes
  where course_id=p_course_id order by created_at desc limit 1;
  if not found then raise exception 'Aucun questionnaire configuré pour cette formation.'; end if;
  if jsonb_typeof(v_quiz.questions)<>'array' or jsonb_array_length(v_quiz.questions)<>20 then
    raise exception 'Le questionnaire doit contenir exactement 20 questions.';
  end if;
  insert into public.academy_exam_sessions(course_id,quiz_id,published,is_open,duration_minutes,opens_at,closes_at,created_by,updated_at)
  values(p_course_id,v_quiz.id,p_published,p_is_open,p_duration_minutes,p_opens_at,p_closes_at,auth.uid(),now())
  on conflict(quiz_id) do update set published=excluded.published,is_open=excluded.is_open,
    duration_minutes=excluded.duration_minutes,opens_at=excluded.opens_at,closes_at=excluded.closes_at,updated_at=now()
  returning * into v_session;
  return v_session;
end; $$;

revoke all on function public.academy_set_exam_session(uuid,boolean,boolean,integer,timestamptz,timestamptz) from public;
grant execute on function public.academy_set_exam_session(uuid,boolean,boolean,integer,timestamptz,timestamptz) to authenticated;
revoke all on function public.academy_is_trainer() from public;
grant execute on function public.academy_is_trainer() to authenticated;
revoke all on function public.academy_can_manage_course(uuid) from public;
grant execute on function public.academy_can_manage_course(uuid) to authenticated;

commit;
