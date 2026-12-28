-- VibeTech Academy: examens finaux sécurisés et vérification publique des certificats.
-- Les réponses correctes restent dans la base et ne sont jamais envoyées au navigateur.
create or replace function public.academy_get_final_exam(p_course_id uuid)
returns jsonb
language plpgsql
security definer
set search_path=public
as $$
declare v_quiz public.academy_quizzes%rowtype; v_questions jsonb; v_total integer;
begin
 if auth.uid() is null then raise exception 'Connexion requise.'; end if;
 select q.* into v_quiz from public.academy_quizzes q
 where q.course_id=p_course_id order by q.created_at desc limit 1;
 if not found then raise exception 'Aucun examen final n’est encore configuré pour cette formation.'; end if;
 if jsonb_typeof(v_quiz.questions)<>'array' or jsonb_array_length(v_quiz.questions)<>20 then
   raise exception 'L’examen doit contenir exactement 20 questions.';
 end if;
 select jsonb_agg(
   (item - 'answer' - 'correct_index' - 'answer_index' - 'explanation')
   order by ord
 ) into v_questions
 from jsonb_array_elements(v_quiz.questions) with ordinality as x(item,ord);
 return jsonb_build_object('quiz_id',v_quiz.id,'title',v_quiz.title,'questions',v_questions);
end; $$;

create or replace function public.academy_submit_final_exam(p_course_id uuid,p_answers jsonb)
returns jsonb
language plpgsql
security definer
set search_path=public
as $$
declare
 v_quiz public.academy_quizzes%rowtype;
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
begin
 if auth.uid() is null then raise exception 'Connexion requise.'; end if;
 if jsonb_typeof(p_answers)<>'array' or jsonb_array_length(p_answers)<>20 then
   raise exception 'Les 20 réponses sont obligatoires.';
 end if;
 select q.* into v_quiz from public.academy_quizzes q
 where q.course_id=p_course_id order by q.created_at desc limit 1;
 if not found then raise exception 'Examen final introuvable.'; end if;
 v_questions:=v_quiz.questions;
 if jsonb_typeof(v_questions)<>'array' or jsonb_array_length(v_questions)<>20 then
   raise exception 'Cet examen doit contenir exactement 20 questions.';
 end if;
 select count(*) into v_total_lessons
 from public.academy_lessons l join public.academy_modules m on m.id=l.module_id
 where m.course_id=p_course_id;
 select count(*) into v_done_lessons
 from public.academy_progress p join public.academy_lessons l on l.id=p.lesson_id
 join public.academy_modules m on m.id=l.module_id
 where m.course_id=p_course_id and p.user_id=auth.uid() and p.completed=true;
 if v_total_lessons=0 or v_done_lessons<>v_total_lessons then
   raise exception 'Termine toutes les leçons de cette formation avant de passer l’examen.';
 end if;
 for v_i in 0..19 loop
   v_q:=v_questions->v_i;
   v_answer:=case when (p_answers->>v_i) ~ '^\d+$' then (p_answers->>v_i)::integer else -1 end;
   if v_answer=coalesce((v_q->>'correct_index')::integer,(v_q->>'answer_index')::integer,(v_q->>'answer')::integer,-999) then
     v_correct:=v_correct+1;
   end if;
 end loop;
 v_score:=round(v_correct*100.0/20);
 v_passed:=v_score>=80;
 insert into public.academy_results(user_id,quiz_id,score,passed)
 values(auth.uid(),v_quiz.id,v_score,v_passed) returning id into v_result_id;
 if v_passed then
   insert into public.academy_certificates(user_id,course_id)
   values(auth.uid(),p_course_id)
   on conflict(user_id,course_id) do update set course_id=excluded.course_id
   returning * into v_certificate;
 else
   select * into v_certificate from public.academy_certificates
   where user_id=auth.uid() and course_id=p_course_id;
 end if;
 return jsonb_build_object(
   'score',v_score,'correct',v_correct,'total',20,'passed',v_passed,
   'certificate_code',case when v_passed then v_certificate.certificate_code else null end,
   'certificate_id',case when v_passed then v_certificate.id else null end
 );
end; $$;

create or replace function public.academy_verify_certificate(p_code text)
returns table(certificate_code text,student_name text,course_title text,issued_at timestamptz,valid boolean)
language sql
stable
security definer
set search_path=public
as $$
 select c.certificate_code,coalesce(nullif(p.full_name,''),'Étudiant VibeTech'),
        co.title,c.issued_at,true
 from public.academy_certificates c
 join public.academy_courses co on co.id=c.course_id
 left join public.profiles p on p.id=c.user_id
 where upper(c.certificate_code)=upper(trim(p_code))
 limit 1;
$$;

drop policy if exists "academy quizzes visible" on public.academy_quizzes;
revoke select on public.academy_quizzes from anon,authenticated;

revoke all on function public.academy_get_final_exam(uuid) from public;
revoke all on function public.academy_submit_final_exam(uuid,jsonb) from public;
revoke all on function public.academy_verify_certificate(text) from public;
grant execute on function public.academy_get_final_exam(uuid) to authenticated;
grant execute on function public.academy_submit_final_exam(uuid,jsonb) to authenticated;
grant execute on function public.academy_verify_certificate(text) to anon,authenticated;
