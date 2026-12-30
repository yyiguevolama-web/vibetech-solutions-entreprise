-- VibeTech Academy — correctifs de sécurité et de reprise des examens.
-- À exécuter dans Supabase SQL Editor après le déploiement du code.
-- Ce correctif empêche de remettre le chronomètre à zéro en actualisant la page.
-- Il vérifie aussi que le candidat est bien inscrit à la formation.

begin;

create or replace function public.academy_start_exam_attempt(p_course_id uuid)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare
 s public.academy_exam_sessions%rowtype;
 a public.academy_exam_attempts%rowtype;
 v_duration integer;
begin
 if auth.uid() is null then raise exception 'Connexion requise.'; end if;

 if not exists (
   select 1 from public.academy_enrollments e
   where e.user_id=auth.uid() and e.course_id=p_course_id
 ) then
   raise exception 'Inscris-toi à cette formation avant de commencer son examen.';
 end if;

 -- Une tentative active est toujours prioritaire, même si le formateur a
 -- fermé ou dépublié la session depuis son démarrage.
 select attempt,s.duration_minutes into a,v_duration
 from public.academy_exam_attempts attempt
 join public.academy_exam_sessions s on s.id=attempt.session_id
 where attempt.course_id=p_course_id
   and attempt.user_id=auth.uid()
   and attempt.status='in_progress'
 order by attempt.started_at desc
 limit 1
 for update of attempt;

 if found then
   return jsonb_build_object(
     'attempt_id',a.id,
     'started_at',a.started_at,
     'duration_minutes',v_duration
   );
 end if;

 select * into s from public.academy_exam_sessions
 where course_id=p_course_id and published and is_open
   and (opens_at is null or opens_at<=now())
   and (closes_at is null or closes_at>now())
 order by updated_at desc limit 1;
 if not found then
   raise exception 'Cet examen n’est pas publié ou la session est fermée.';
 end if;

 -- Un rechargement conserve l'heure de départ ; seule une nouvelle tentative
 -- après une soumission/expiration peut repartir avec un nouveau chronomètre.
 insert into public.academy_exam_attempts(session_id,course_id,quiz_id,user_id)
 values(s.id,s.course_id,s.quiz_id,auth.uid())
 on conflict(session_id,user_id) do update
   set status='in_progress',started_at=now(),last_seen_at=now(),
       submitted_at=null,answers_count=0
   where public.academy_exam_attempts.status in ('completed','expired')
 returning * into a;

 if not found then
   select * into a from public.academy_exam_attempts
   where session_id=s.id and user_id=auth.uid()
   for update;
 end if;

 if not found or a.status<>'in_progress' then
   raise exception 'Impossible de reprendre cette tentative. Contacte ton formateur.';
 end if;

 return jsonb_build_object(
   'attempt_id',a.id,
   'started_at',a.started_at,
   'duration_minutes',s.duration_minutes
 );
end;
$$;

create or replace function public.academy_get_final_exam(p_course_id uuid)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare
 v_quiz public.academy_quizzes%rowtype;
 v_questions jsonb;
 v_attempt public.academy_exam_attempts%rowtype;
begin
 if auth.uid() is null then raise exception 'Connexion requise.'; end if;

 if not exists (
   select 1 from public.academy_enrollments e
   where e.user_id=auth.uid() and e.course_id=p_course_id
 ) then
   raise exception 'Inscris-toi à cette formation avant d’accéder à son examen.';
 end if;

 -- Le statut de publication/ouverture ne bloque plus un candidat déjà engagé.
 select q.* into v_quiz
 from public.academy_quizzes q
 join public.academy_exam_sessions s on s.quiz_id=q.id
 where q.course_id=p_course_id
 order by q.created_at desc limit 1;
 if not found then
   raise exception 'Examen introuvable.';
 end if;

 select * into v_attempt
 from public.academy_exam_attempts
 where quiz_id=v_quiz.id and user_id=auth.uid() and status='in_progress';
 if not found then
   raise exception 'Commence la session avant de charger les questions.';
 end if;

 if jsonb_typeof(v_quiz.questions)<>'array' or jsonb_array_length(v_quiz.questions)<>20 then
   raise exception 'L’examen doit contenir exactement 20 questions.';
 end if;

 select jsonb_agg(
   item - 'answer' - 'correct_index' - 'answer_index' - 'explanation'
   order by ord
 ) into v_questions
 from jsonb_array_elements(v_quiz.questions) with ordinality as x(item,ord);

 return jsonb_build_object(
   'quiz_id',v_quiz.id,
   'title',v_quiz.title,
   'questions',v_questions,
   'attempt_id',v_attempt.id,
   'started_at',v_attempt.started_at,
   'duration_minutes',(
     select duration_minutes from public.academy_exam_sessions
     where id=v_attempt.session_id
   )
 );
end;
$$;

create or replace function public.academy_submit_final_exam(p_course_id uuid,p_answers jsonb)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare
 v_quiz public.academy_quizzes%rowtype;
 v_attempt public.academy_exam_attempts%rowtype;
 v_questions jsonb;
 v_total_lessons integer;
 v_done_lessons integer;
 v_correct integer:=0;
 v_score integer;
 v_passed boolean;
 v_result_id uuid;
 v_certificate public.academy_certificates%rowtype;
 v_i integer;
 v_q jsonb;
 v_answer integer;
 v_duration integer;
 v_timed_out boolean:=false;
begin
 if auth.uid() is null then raise exception 'Connexion requise.'; end if;

 if not exists (
   select 1 from public.academy_enrollments e
   where e.user_id=auth.uid() and e.course_id=p_course_id
 ) then
   raise exception 'Inscris-toi à cette formation avant de soumettre ton examen.';
 end if;

 if jsonb_typeof(p_answers)<>'array' or jsonb_array_length(p_answers)<>20 then
   raise exception 'Les 20 réponses sont obligatoires.';
 end if;

 select q.* into v_quiz
 from public.academy_quizzes q
 join public.academy_exam_sessions s on s.quiz_id=q.id
 join public.academy_exam_attempts active_attempt
   on active_attempt.quiz_id=q.id
  and active_attempt.user_id=auth.uid()
  and active_attempt.status='in_progress'
 where q.course_id=p_course_id
 order by q.created_at desc limit 1;
 if not found then raise exception 'Aucune tentative active pour cet examen.'; end if;

 select * into v_attempt
 from public.academy_exam_attempts
 where quiz_id=v_quiz.id and user_id=auth.uid() and status='in_progress'
 for update;
 if not found then raise exception 'Aucune tentative active pour cet examen.'; end if;

 select duration_minutes into v_duration
 from public.academy_exam_sessions where id=v_attempt.session_id;
 v_timed_out:=now()>v_attempt.started_at+make_interval(mins=>v_duration);

 v_questions:=v_quiz.questions;
 if jsonb_typeof(v_questions)<>'array' or jsonb_array_length(v_questions)<>20 then
   raise exception 'Questionnaire invalide.';
 end if;

 select count(*) into v_total_lessons
 from public.academy_lessons l
 join public.academy_modules m on m.id=l.module_id
 where m.course_id=p_course_id;

 select count(*) into v_done_lessons
 from public.academy_progress p
 join public.academy_lessons l on l.id=p.lesson_id
 join public.academy_modules m on m.id=l.module_id
 where m.course_id=p_course_id
   and p.user_id=auth.uid()
   and p.completed=true;

 if v_total_lessons=0 or v_done_lessons<>v_total_lessons then
   raise exception 'Termine toutes les leçons avant de passer l’examen.';
 end if;

 for v_i in 0..19 loop
   v_q:=v_questions->v_i;
   v_answer:=case
     when (p_answers->>v_i) ~ '^[0-9]+$' then (p_answers->>v_i)::integer
     else -1
   end;
   if v_answer=coalesce(
     (v_q->>'correct_index')::integer,
     (v_q->>'answer_index')::integer,
     (v_q->>'answer')::integer,
     -999
   ) then
     v_correct:=v_correct+1;
   end if;
 end loop;

 v_score:=round(v_correct*100.0/20);
 v_passed:=v_score>=80;

 insert into public.academy_results(user_id,quiz_id,score,passed)
 values(auth.uid(),v_quiz.id,v_score,v_passed)
 returning id into v_result_id;

 update public.academy_exam_attempts
 set status=case when v_timed_out then 'expired' else 'completed' end,
     submitted_at=now(),
     answers_count=(
       select count(*)::integer
       from jsonb_array_elements_text(p_answers) answer(value)
       where case when answer.value ~ '^[0-9]+
     )
 where id=v_attempt.id;

 if v_passed then
   insert into public.academy_certificates(user_id,course_id)
   values(auth.uid(),p_course_id)
   on conflict(user_id,course_id) do update
     set course_id=excluded.course_id
   returning * into v_certificate;
 else
   select * into v_certificate
   from public.academy_certificates
   where user_id=auth.uid() and course_id=p_course_id;
 end if;

 return jsonb_build_object(
   'score',v_score,
   'correct',v_correct,
   'total',20,
   'passed',v_passed,
   'timed_out',v_timed_out,
   'certificate_code',case when v_passed then v_certificate.certificate_code else null end,
   'certificate_id',case when v_passed then v_certificate.id else null end
 );
end;
$$;

revoke all on function public.academy_start_exam_attempt(uuid) from public;
revoke all on function public.academy_get_final_exam(uuid) from public;
revoke all on function public.academy_submit_final_exam(uuid,jsonb) from public;
grant execute on function public.academy_start_exam_attempt(uuid) to authenticated;
grant execute on function public.academy_get_final_exam(uuid) to authenticated;
grant execute on function public.academy_submit_final_exam(uuid,jsonb) to authenticated;

commit;
 then answer.value::integer between 0 and 3 else false end
     )
 where id=v_attempt.id;

 if v_passed then
   insert into public.academy_certificates(user_id,course_id)
   values(auth.uid(),p_course_id)
   on conflict(user_id,course_id) do update
     set course_id=excluded.course_id
   returning * into v_certificate;
 else
   select * into v_certificate
   from public.academy_certificates
   where user_id=auth.uid() and course_id=p_course_id;
 end if;

 return jsonb_build_object(
   'score',v_score,
   'correct',v_correct,
   'total',20,
   'passed',v_passed,
   'timed_out',v_timed_out,
   'certificate_code',case when v_passed then v_certificate.certificate_code else null end,
   'certificate_id',case when v_passed then v_certificate.id else null end
 );
end;
$$;

revoke all on function public.academy_start_exam_attempt(uuid) from public;
revoke all on function public.academy_get_final_exam(uuid) from public;
revoke all on function public.academy_submit_final_exam(uuid,jsonb) from public;
grant execute on function public.academy_start_exam_attempt(uuid) to authenticated;
grant execute on function public.academy_get_final_exam(uuid) to authenticated;
grant execute on function public.academy_submit_final_exam(uuid,jsonb) to authenticated;

commit;
