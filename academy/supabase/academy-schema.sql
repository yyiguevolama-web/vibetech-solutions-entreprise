-- VibeTech Academy: tables séparées, identités Supabase Auth partagées.
create table if not exists public.academy_courses (
 id uuid primary key default gen_random_uuid(),
 title text not null,
 description text,
 category text,
 level text default 'Débutant',
 published boolean not null default false,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);
create table if not exists public.academy_modules (
 id uuid primary key default gen_random_uuid(),
 course_id uuid not null references public.academy_courses(id) on delete cascade,
 title text not null,
 description text,
 position integer not null default 0,
 created_at timestamptz not null default now()
);
create table if not exists public.academy_lessons (
 id uuid primary key default gen_random_uuid(),
 module_id uuid not null references public.academy_modules(id) on delete cascade,
 title text not null,
 content text,
 video_url text,
 position integer not null default 0,
 created_at timestamptz not null default now()
);
create table if not exists public.academy_enrollments (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 course_id uuid not null references public.academy_courses(id) on delete cascade,
 enrolled_at timestamptz not null default now(),
 unique(user_id,course_id)
);
create table if not exists public.academy_progress (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 lesson_id uuid not null references public.academy_lessons(id) on delete cascade,
 completed boolean not null default false,
 completed_at timestamptz,
 unique(user_id,lesson_id)
);
create table if not exists public.academy_quizzes (
 id uuid primary key default gen_random_uuid(),
 course_id uuid not null references public.academy_courses(id) on delete cascade,
 title text not null,
 questions jsonb not null default '[]'::jsonb,
 passing_score integer not null default 70,
 created_at timestamptz not null default now()
);
create table if not exists public.academy_results (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 quiz_id uuid not null references public.academy_quizzes(id) on delete cascade,
 score integer not null check(score between 0 and 100),
 passed boolean not null default false,
 submitted_at timestamptz not null default now()
);
create table if not exists public.academy_certificates (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 course_id uuid not null references public.academy_courses(id) on delete cascade,
 certificate_code text not null unique default upper(substr(replace(gen_random_uuid()::text,'-',''),1,12)),
 issued_at timestamptz not null default now(),
 unique(user_id,course_id)
);
alter table public.academy_courses enable row level security;
alter table public.academy_modules enable row level security;
alter table public.academy_lessons enable row level security;
alter table public.academy_enrollments enable row level security;
alter table public.academy_progress enable row level security;
alter table public.academy_quizzes enable row level security;
alter table public.academy_results enable row level security;
alter table public.academy_certificates enable row level security;
-- Les permissions administrateur sont dérivées du profil d'entreprise existant.
create or replace function public.academy_is_admin()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin') $$;
revoke all on function public.academy_is_admin() from public;
grant execute on function public.academy_is_admin() to authenticated;
drop policy if exists "academy courses visible" on public.academy_courses;
create policy "academy courses visible" on public.academy_courses for select to authenticated using (published or public.academy_is_admin());
drop policy if exists "academy admins manage courses" on public.academy_courses;
create policy "academy admins manage courses" on public.academy_courses for all to authenticated using(public.academy_is_admin()) with check(public.academy_is_admin());
drop policy if exists "academy modules visible" on public.academy_modules;
create policy "academy modules visible" on public.academy_modules for select to authenticated using(exists(select 1 from public.academy_courses c where c.id=course_id and (c.published or public.academy_is_admin())));
drop policy if exists "academy admins manage modules" on public.academy_modules;
create policy "academy admins manage modules" on public.academy_modules for all to authenticated using(public.academy_is_admin()) with check(public.academy_is_admin());
drop policy if exists "academy lessons visible" on public.academy_lessons;
create policy "academy lessons visible" on public.academy_lessons for select to authenticated using(exists(select 1 from public.academy_modules m join public.academy_courses c on c.id=m.course_id where m.id=module_id and (c.published or public.academy_is_admin())));
drop policy if exists "academy admins manage lessons" on public.academy_lessons;
create policy "academy admins manage lessons" on public.academy_lessons for all to authenticated using(public.academy_is_admin()) with check(public.academy_is_admin());
drop policy if exists "academy own enrollments read" on public.academy_enrollments;
create policy "academy own enrollments read" on public.academy_enrollments for select to authenticated using(user_id=auth.uid() or public.academy_is_admin());
drop policy if exists "academy own enrollments insert" on public.academy_enrollments;
create policy "academy own enrollments insert" on public.academy_enrollments for insert to authenticated with check(user_id=auth.uid());
drop policy if exists "academy admins manage enrollments" on public.academy_enrollments;
create policy "academy admins manage enrollments" on public.academy_enrollments for all to authenticated using(public.academy_is_admin()) with check(public.academy_is_admin());
drop policy if exists "academy own progress read" on public.academy_progress;
create policy "academy own progress read" on public.academy_progress for select to authenticated using(user_id=auth.uid() or public.academy_is_admin());
drop policy if exists "academy own progress write" on public.academy_progress;
create policy "academy own progress write" on public.academy_progress for insert to authenticated with check(user_id=auth.uid());
drop policy if exists "academy own progress update" on public.academy_progress;
create policy "academy own progress update" on public.academy_progress for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
drop policy if exists "academy quizzes visible" on public.academy_quizzes;
create policy "academy quizzes visible" on public.academy_quizzes for select to authenticated using(exists(select 1 from public.academy_courses c where c.id=course_id and (c.published or public.academy_is_admin())));
drop policy if exists "academy admins manage quizzes" on public.academy_quizzes;
create policy "academy admins manage quizzes" on public.academy_quizzes for all to authenticated using(public.academy_is_admin()) with check(public.academy_is_admin());
drop policy if exists "academy own results read" on public.academy_results;
create policy "academy own results read" on public.academy_results for select to authenticated using(user_id=auth.uid() or public.academy_is_admin());
drop policy if exists "academy own results insert" on public.academy_results;
create policy "academy own results insert" on public.academy_results for insert to authenticated with check(user_id=auth.uid());
drop policy if exists "academy own certificates read" on public.academy_certificates;
create policy "academy own certificates read" on public.academy_certificates for select to authenticated using(user_id=auth.uid() or public.academy_is_admin());
drop policy if exists "academy admins issue certificates" on public.academy_certificates;
create policy "academy admins issue certificates" on public.academy_certificates for insert to authenticated with check(public.academy_is_admin());
