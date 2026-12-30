-- VibeTech Academy — surveillance pédagogique et attribution des formateurs.
begin;

-- Autoriser le nouveau rôle dans le schéma central des profils.
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check(role in ('admin','member','formateur'));

create table if not exists public.academy_exam_attempts (
 id uuid primary key default gen_random_uuid(),
 session_id uuid not null references public.academy_exam_sessions(id) on delete cascade,
 course_id uuid not null references public.academy_courses(id) on delete cascade,
 quiz_id uuid not null references public.academy_quizzes(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 status text not null default 'in_progress' check(status in ('in_progress','completed','expired')),
 started_at timestamptz not null default now(),
 last_seen_at timestamptz not null default now(),
 submitted_at timestamptz,
 answers_count integer not null default 0 check(answers_count between 0 and 20),
 unique(session_id,user_id)
);
create table if not exists public.academy_exam_events (
 id uuid primary key default gen_random_uuid(),
 attempt_id uuid not null references public.academy_exam_attempts(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 event_type text not null check(event_type in ('tab_hidden','window_blur','page_exit','heartbeat')),
 details jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
alter table public.academy_exam_attempts enable row level security;
alter table public.academy_exam_events enable row level security;

drop policy if exists "academy candidate reads own attempts" on public.academy_exam_attempts;
create policy "academy candidate reads own attempts" on public.academy_exam_attempts
for select to authenticated using(user_id=auth.uid() or public.academy_can_manage_course(course_id));
drop policy if exists "academy managers read exam events" on public.academy_exam_events;
create policy "academy managers read exam events" on public.academy_exam_events
for select to authenticated using(exists(select 1 from public.academy_exam_attempts a where a.id=attempt_id and public.academy_can_manage_course(a.course_id)));

create or replace function public.academy_admin_assign_trainer(p_trainer_id uuid,p_course_id uuid,p_assign boolean default true)
returns void language plpgsql security definer set search_path=public
as $$
begin
 if auth.uid() is null or not public.academy_is_admin() then raise exception 'Action réservée à l’administration.'; end if;
 if not exists(select 1 from public.profiles where id=p_trainer_id) then raise exception 'Profil formateur introuvable.'; end if;
 if p_assign then
   update public.profiles set role='formateur' where id=p_trainer_id and role<>'admin';
   if not exists(select 1 from public.profiles where id=p_trainer_id and role in ('formateur','admin')) then raise exception 'Impossible d’attribuer le rôle formateur.'; end if;
   insert into public.academy_course_trainers(course_id,trainer_id,assigned_by)
   values(p_course_id,p_trainer_id,auth.uid()) on conflict do nothing;
 else
   delete from public.academy_course_trainers where course_id=p_course_id and trainer_id=p_trainer_id;
 end if;
end; $$;

drop policy if exists "academy assigned trainers read courses" on public.academy_courses;
create policy "academy assigned trainers read courses" on public.academy_courses
for select to authenticated using(public.academy_can_manage_course(id));
drop policy if exists "academy assigned trainers read modules" on public.academy_modules;
create policy "academy assigned trainers read modules" on public.academy_modules
for select to authenticated using(public.academy_can_manage_course(course_id));
drop policy if exists "academy assigned trainers read lessons" on public.academy_lessons;
create policy "academy assigned trainers read lessons" on public.academy_lessons
for select to authenticated using(exists(select 1 from public.academy_modules m where m.id=module_id and public.academy_can_manage_course(m.course_id)));

create or replace function public.academy_start_exam_attempt(p_course_id uuid)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare s public.academy_exam_sessions%rowtype; a public.academy_exam_attempts%rowtype;
begin
 if auth.uid() is null then raise exception 'Connexion requise.'; end if;
 select * into s from public.academy_exam_sessions
 where course_id=p_course_id and published and is_open
 and (opens_at is null or opens_at<=now()) and (closes_at is null or closes_at>now())
 order by updated_at desc limit 1;
 if not found then raise exception 'Cet examen n’est pas publié ou la session est fermée.'; end if;
 insert into public.academy_exam_attempts(session_id,course_id,quiz_id,user_id)
 values(s.id,s.course_id,s.quiz_id,auth.uid())
 on conflict(session_id,user_id) do update set status='in_progress',started_at=now(),last_seen_at=now(),submitted_at=null,answers_count=0
 returning * into a;
 if a.status<>'in_progress' then raise exception 'Cette tentative est déjà terminée.'; end if;
 if now()>a.started_at+make_interval(mins=>s.duration_minutes) then
   update public.academy_exam_attempts set status='expired',submitted_at=now() where id=a.id;
   raise exception 'Le temps imparti est écoulé.';
 end if;
 return jsonb_build_object('attempt_id',a.id,'started_at',a.started_at,'duration_minutes',s.duration_minutes);
end; $$;

create or replace function public.academy_exam_heartbeat(p_attempt_id uuid,p_answers_count integer default 0)
returns void language plpgsql security definer set search_path=public
as $$
declare a public.academy_exam_attempts%rowtype; d integer;
begin
 select * into a from public.academy_exam_attempts where id=p_attempt_id and user_id=auth.uid() for update;
 if not found or a.status<>'in_progress' then raise exception 'Tentative invalide.'; end if;
 select duration_minutes into d from public.academy_exam_sessions where id=a.session_id;
 if now()>a.started_at+make_interval(mins=>d) then
   update public.academy_exam_attempts set status='expired',submitted_at=now() where id=a.id;
   raise exception 'Le temps imparti est écoulé.';
 end if;
 update public.academy_exam_attempts set last_seen_at=now(),answers_count=greatest(0,least(20,p_answers_count)) where id=a.id;
 insert into public.academy_exam_events(attempt_id,user_id,event_type)
 values(a.id,auth.uid(),'heartbeat');
end; $$;

create or replace function public.academy_exam_log_event(p_attempt_id uuid,p_event_type text,p_details jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path=public
as $$
declare a public.academy_exam_attempts%rowtype;
begin
 if p_event_type not in ('tab_hidden','window_blur','page_exit') then raise exception 'Événement non autorisé.'; end if;
 select * into a from public.academy_exam_attempts where id=p_attempt_id and user_id=auth.uid() and status='in_progress';
 if not found then return; end if;
 insert into public.academy_exam_events(attempt_id,user_id,event_type,details)
 values(a.id,auth.uid(),p_event_type,coalesce(p_details,'{}'::jsonb));
end; $$;

create or replace function public.academy_trainer_exam_overview()
returns table(course_id uuid,course_title text,session_id uuid,published boolean,is_open boolean,duration_minutes integer,
 attempt_id uuid,candidate_id uuid,candidate_name text,candidate_email text,status text,started_at timestamptz,last_seen_at timestamptz,
 submitted_at timestamptz,answers_count integer,alert_count bigint)
language sql stable security definer set search_path=public
as $$
 select c.id,c.title,s.id,s.published,s.is_open,s.duration_minutes,a.id,a.user_id,
        coalesce(nullif(p.full_name,''),'Apprenant'),p.email,
        coalesce(a.status,'waiting'),a.started_at,a.last_seen_at,a.submitted_at,coalesce(a.answers_count,0),
        (select count(*) from public.academy_exam_events e where e.attempt_id=a.id and e.event_type<>'heartbeat')
 from public.academy_courses c
 left join public.academy_exam_sessions s on s.course_id=c.id
 left join public.academy_exam_attempts a on a.session_id=s.id
 left join public.profiles p on p.id=a.user_id
 where public.academy_can_manage_course(c.id)
 order by c.title,a.started_at desc
$$;

revoke all on function public.academy_admin_assign_trainer(uuid,uuid,boolean) from public;
revoke all on function public.academy_start_exam_attempt(uuid) from public;
revoke all on function public.academy_exam_heartbeat(uuid,integer) from public;
revoke all on function public.academy_exam_log_event(uuid,text,jsonb) from public;
revoke all on function public.academy_trainer_exam_overview() from public;
grant execute on function public.academy_admin_assign_trainer(uuid,uuid,boolean) to authenticated;
grant execute on function public.academy_start_exam_attempt(uuid) to authenticated;
grant execute on function public.academy_exam_heartbeat(uuid,integer) to authenticated;
grant execute on function public.academy_exam_log_event(uuid,text,jsonb) to authenticated;
grant execute on function public.academy_trainer_exam_overview() to authenticated;
commit;


-- Verrouiller l'accès aux questions derrière une session publiée et ouverte.
create or replace function public.academy_get_final_exam(p_course_id uuid)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare v_quiz public.academy_quizzes%rowtype; v_questions jsonb; v_attempt public.academy_exam_attempts%rowtype;
begin
 if auth.uid() is null then raise exception 'Connexion requise.'; end if;
 select q.* into v_quiz from public.academy_quizzes q
 join public.academy_exam_sessions s on s.quiz_id=q.id
 where q.course_id=p_course_id and s.published and s.is_open
 and (s.opens_at is null or s.opens_at<=now()) and (s.closes_at is null or s.closes_at>now())
 order by q.created_at desc limit 1;
 if not found then raise exception 'Cet examen n’est pas publié ou sa session est fermée.'; end if;
 select * into v_attempt from public.academy_exam_attempts
 where quiz_id=v_quiz.id and user_id=auth.uid() and status='in_progress';
 if not found then raise exception 'Commence la session avant de charger les questions.'; end if;
 if jsonb_typeof(v_quiz.questions)<>'array' or jsonb_array_length(v_quiz.questions)<>20 then
   raise exception 'L’examen doit contenir exactement 20 questions.';
 end if;
 select jsonb_agg(item - 'answer' - 'correct_index' - 'answer_index' - 'explanation' order by ord)
 into v_questions from jsonb_array_elements(v_quiz.questions) with ordinality as x(item,ord);
 return jsonb_build_object('quiz_id',v_quiz.id,'title',v_quiz.title,'questions',v_questions,
   'attempt_id',v_attempt.id,'started_at',v_attempt.started_at,
   'duration_minutes',(select duration_minutes from public.academy_exam_sessions where id=v_attempt.session_id));
end; $$;

-- La correction reste côté serveur ; une tentative ne peut être validée qu'une fois.
create or replace function public.academy_submit_final_exam(p_course_id uuid,p_answers jsonb)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare
 v_quiz public.academy_quizzes%rowtype; v_attempt public.academy_exam_attempts%rowtype;
 v_questions jsonb; v_total_lessons integer; v_done_lessons integer;
 v_correct integer:=0; v_score integer; v_passed boolean; v_result_id uuid;
 v_certificate public.academy_certificates%rowtype; v_i integer; v_q jsonb; v_answer integer;
 v_duration integer; v_timed_out boolean:=false;
begin
 if auth.uid() is null then raise exception 'Connexion requise.'; end if;
 if jsonb_typeof(p_answers)<>'array' or jsonb_array_length(p_answers)<>20 then
   raise exception 'Les 20 réponses sont obligatoires.';
 end if;
 select q.* into v_quiz from public.academy_quizzes q
 join public.academy_exam_sessions s on s.quiz_id=q.id
 join public.academy_exam_attempts active_attempt on active_attempt.quiz_id=q.id and active_attempt.user_id=auth.uid() and active_attempt.status='in_progress'
 where q.course_id=p_course_id and s.published
 order by q.created_at desc limit 1;
 if not found then raise exception 'Aucune tentative active pour cet examen.'; end if;
 select * into v_attempt from public.academy_exam_attempts
 where quiz_id=v_quiz.id and user_id=auth.uid() and status='in_progress' for update;
 if not found then raise exception 'Aucune tentative active pour cet examen.'; end if;
 select duration_minutes into v_duration from public.academy_exam_sessions where id=v_attempt.session_id;
 v_timed_out:=now()>v_attempt.started_at+make_interval(mins=>v_duration);
 v_questions:=v_quiz.questions;
 if jsonb_typeof(v_questions)<>'array' or jsonb_array_length(v_questions)<>20 then raise exception 'Questionnaire invalide.'; end if;
 select count(*) into v_total_lessons from public.academy_lessons l join public.academy_modules m on m.id=l.module_id where m.course_id=p_course_id;
 select count(*) into v_done_lessons from public.academy_progress p join public.academy_lessons l on l.id=p.lesson_id join public.academy_modules m on m.id=l.module_id where m.course_id=p_course_id and p.user_id=auth.uid() and p.completed=true;
 if v_total_lessons=0 or v_done_lessons<>v_total_lessons then raise exception 'Termine toutes les leçons avant de passer l’examen.'; end if;
 for v_i in 0..19 loop
   v_q:=v_questions->v_i;
   v_answer:=case when (p_answers->>v_i) ~ '^[0-9]+$' then (p_answers->>v_i)::integer else -1 end;
   if v_answer=coalesce((v_q->>'correct_index')::integer,(v_q->>'answer_index')::integer,(v_q->>'answer')::integer,-999) then v_correct:=v_correct+1; end if;
 end loop;
 v_score:=round(v_correct*100.0/20); v_passed:=v_score>=80;
 insert into public.academy_results(user_id,quiz_id,score,passed) values(auth.uid(),v_quiz.id,v_score,v_passed) returning id into v_result_id;
 update public.academy_exam_attempts set status=case when v_timed_out then 'expired' else 'completed' end,submitted_at=now(),answers_count=20 where id=v_attempt.id;
 if v_passed then
   insert into public.academy_certificates(user_id,course_id) values(auth.uid(),p_course_id)
   on conflict(user_id,course_id) do update set course_id=excluded.course_id returning * into v_certificate;
 else
   select * into v_certificate from public.academy_certificates where user_id=auth.uid() and course_id=p_course_id;
 end if;
 return jsonb_build_object('score',v_score,'correct',v_correct,'total',20,'passed',v_passed,
  'timed_out',v_timed_out,'certificate_code',case when v_passed then v_certificate.certificate_code else null end,
  'certificate_id',case when v_passed then v_certificate.id else null end);
end; $$;

-- Résultats et historique des alertes visibles uniquement aux responsables de la formation.
create or replace function public.academy_trainer_exam_results()
returns table(course_title text,candidate_name text,candidate_email text,score integer,passed boolean,submitted_at timestamptz)
language sql stable security definer set search_path=public
as $$
 select c.title,coalesce(nullif(p.full_name,''),'Apprenant'),p.email,r.score,r.passed,r.submitted_at
 from public.academy_results r
 join public.academy_quizzes q on q.id=r.quiz_id
 join public.academy_courses c on c.id=q.course_id
 left join public.profiles p on p.id=r.user_id
 where public.academy_can_manage_course(c.id)
 order by r.submitted_at desc
$$;

create or replace function public.academy_trainer_exam_event_history()
returns table(course_title text,candidate_name text,event_type text,event_details jsonb,occurred_at timestamptz)
language sql stable security definer set search_path=public
as $$
 select c.title,coalesce(nullif(p.full_name,''),'Apprenant'),e.event_type,e.details,e.created_at
 from public.academy_exam_events e
 join public.academy_exam_attempts a on a.id=e.attempt_id
 join public.academy_courses c on c.id=a.course_id
 left join public.profiles p on p.id=a.user_id
 where public.academy_can_manage_course(c.id) and e.event_type<>'heartbeat'
 order by e.created_at desc
 limit 500
$$;

revoke all on function public.academy_trainer_exam_results() from public;
revoke all on function public.academy_trainer_exam_event_history() from public;
grant execute on function public.academy_trainer_exam_results() to authenticated;
grant execute on function public.academy_trainer_exam_event_history() to authenticated;
 then (p_answers->>v_i)::integer else -1 end;
   if v_answer=coalesce((v_q->>'correct_index')::integer,(v_q->>'answer_index')::integer,(v_q->>'answer')::integer,-999) then v_correct:=v_correct+1; end if;
 end loop;
 v_score:=round(v_correct*100.0/20); v_passed:=v_score>=80;
 insert into public.academy_results(user_id,quiz_id,score,passed) values(auth.uid(),v_quiz.id,v_score,v_passed) returning id into v_result_id;
 update public.academy_exam_attempts set status=case when v_timed_out then 'expired' else 'completed' end,submitted_at=now(),answers_count=20 where id=v_attempt.id;
 if v_passed then
   insert into public.academy_certificates(user_id,course_id) values(auth.uid(),p_course_id)
   on conflict(user_id,course_id) do update set course_id=excluded.course_id returning * into v_certificate;
 else
   select * into v_certificate from public.academy_certificates where user_id=auth.uid() and course_id=p_course_id;
 end if;
 return jsonb_build_object('score',v_score,'correct',v_correct,'total',20,'passed',v_passed,
  'timed_out',v_timed_out,'certificate_code',case when v_passed then v_certificate.certificate_code else null end,
  'certificate_id',case when v_passed then v_certificate.id else null end);
end; $$;

-- Résultats et historique des alertes visibles uniquement aux responsables de la formation.
create or replace function public.academy_trainer_exam_results()
returns table(course_title text,candidate_name text,candidate_email text,score integer,passed boolean,submitted_at timestamptz)
language sql stable security definer set search_path=public
as $$
 select c.title,coalesce(nullif(p.full_name,''),'Apprenant'),p.email,r.score,r.passed,r.submitted_at
 from public.academy_results r
 join public.academy_quizzes q on q.id=r.quiz_id
 join public.academy_courses c on c.id=q.course_id
 left join public.profiles p on p.id=r.user_id
 where public.academy_can_manage_course(c.id)
 order by r.submitted_at desc
$$;

create or replace function public.academy_trainer_exam_event_history()
returns table(course_title text,candidate_name text,event_type text,event_details jsonb,occurred_at timestamptz)
language sql stable security definer set search_path=public
as $$
 select c.title,coalesce(nullif(p.full_name,''),'Apprenant'),e.event_type,e.details,e.created_at
 from public.academy_exam_events e
 join public.academy_exam_attempts a on a.id=e.attempt_id
 join public.academy_courses c on c.id=a.course_id
 left join public.profiles p on p.id=a.user_id
 where public.academy_can_manage_course(c.id) and e.event_type<>'heartbeat'
 order by e.created_at desc
 limit 500
$$;

revoke all on function public.academy_trainer_exam_results() from public;
revoke all on function public.academy_trainer_exam_event_history() from public;
grant execute on function public.academy_trainer_exam_results() to authenticated;
grant execute on function public.academy_trainer_exam_event_history() to authenticated;
 then (p_answers->>v_i)::integer else -1 end;
   if v_answer=coalesce((v_q->>'correct_index')::integer,(v_q->>'answer_index')::integer,(v_q->>'answer')::integer,-999) then v_correct:=v_correct+1; end if;
 end loop;
 v_score:=round(v_correct*100.0/20); v_passed:=v_score>=80;
 insert into public.academy_results(user_id,quiz_id,score,passed) values(auth.uid(),v_quiz.id,v_score,v_passed) returning id into v_result_id;
 update public.academy_exam_attempts set status=case when v_timed_out then 'expired' else 'completed' end,submitted_at=now(),answers_count=20 where id=v_attempt.id;
 if v_passed then
   insert into public.academy_certificates(user_id,course_id) values(auth.uid(),p_course_id)
   on conflict(user_id,course_id) do update set course_id=excluded.course_id returning * into v_certificate;
 else
   select * into v_certificate from public.academy_certificates where user_id=auth.uid() and course_id=p_course_id;
 end if;
 return jsonb_build_object('score',v_score,'correct',v_correct,'total',20,'passed',v_passed,
  'timed_out',v_timed_out,'certificate_code',case when v_passed then v_certificate.certificate_code else null end,
  'certificate_id',case when v_passed then v_certificate.id else null end);
end; $$;

-- Résultats et historique des alertes visibles uniquement aux responsables de la formation.
create or replace function public.academy_trainer_exam_results()
returns table(course_title text,candidate_name text,candidate_email text,score integer,passed boolean,submitted_at timestamptz)
language sql stable security definer set search_path=public
as $$
 select c.title,coalesce(nullif(p.full_name,''),'Apprenant'),p.email,r.score,r.passed,r.submitted_at
 from public.academy_results r
 join public.academy_quizzes q on q.id=r.quiz_id
 join public.academy_courses c on c.id=q.course_id
 left join public.profiles p on p.id=r.user_id
 where public.academy_can_manage_course(c.id)
 order by r.submitted_at desc
$$;

create or replace function public.academy_trainer_exam_event_history()
returns table(course_title text,candidate_name text,event_type text,event_details jsonb,occurred_at timestamptz)
language sql stable security definer set search_path=public
as $$
 select c.title,coalesce(nullif(p.full_name,''),'Apprenant'),e.event_type,e.details,e.created_at
 from public.academy_exam_events e
 join public.academy_exam_attempts a on a.id=e.attempt_id
 join public.academy_courses c on c.id=a.course_id
 left join public.profiles p on p.id=a.user_id
 where public.academy_can_manage_course(c.id) and e.event_type<>'heartbeat'
 order by e.created_at desc
 limit 500
$$;

revoke all on function public.academy_trainer_exam_results() from public;
revoke all on function public.academy_trainer_exam_event_history() from public;
grant execute on function public.academy_trainer_exam_results() to authenticated;
grant execute on function public.academy_trainer_exam_event_history() to authenticated;
