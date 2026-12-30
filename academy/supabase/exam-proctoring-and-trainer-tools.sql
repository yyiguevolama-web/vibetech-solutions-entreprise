-- VibeTech Academy — surveillance pédagogique et attribution des formateurs.
begin;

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
 on conflict(session_id,user_id) do update set last_seen_at=now()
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
