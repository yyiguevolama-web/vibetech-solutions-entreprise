-- VibeTech Academy: XP, séries quotidiennes et progression apprenant.
create table if not exists public.academy_learning_stats (
  user_id uuid primary key references auth.users(id) on delete cascade,
  xp integer not null default 0 check (xp >= 0),
  streak_days integer not null default 0 check (streak_days >= 0),
  last_activity_date date,
  updated_at timestamptz not null default now()
);
alter table public.academy_learning_stats enable row level security;
drop policy if exists "academy learners read own stats" on public.academy_learning_stats;
create policy "academy learners read own stats" on public.academy_learning_stats
  for select to authenticated using (user_id = auth.uid() or public.academy_is_admin());

create or replace function public.academy_complete_lesson(p_lesson_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_inserted uuid;
  v_today date := (now() at time zone 'utc')::date;
  v_stats public.academy_learning_stats%rowtype;
begin
  if v_user is null then
    raise exception 'Connexion requise.';
  end if;
  if not exists (
    select 1 from public.academy_lessons l
    join public.academy_modules m on m.id = l.module_id
    join public.academy_courses c on c.id = m.course_id
    where l.id = p_lesson_id and c.published
  ) then
    raise exception 'Cette leçon n’est pas disponible.';
  end if;

  insert into public.academy_progress(user_id, lesson_id, completed, completed_at)
  values (v_user, p_lesson_id, true, now())
  on conflict (user_id, lesson_id) do nothing
  returning id into v_inserted;

  insert into public.academy_learning_stats(user_id, xp, streak_days, last_activity_date)
  values (v_user, case when v_inserted is null then 0 else 10 end, 1, v_today)
  on conflict (user_id) do update set
    xp = public.academy_learning_stats.xp + case when v_inserted is null then 0 else 10 end,
    streak_days = case
      when public.academy_learning_stats.last_activity_date = v_today then public.academy_learning_stats.streak_days
      when public.academy_learning_stats.last_activity_date = v_today - 1 then public.academy_learning_stats.streak_days + 1
      else 1
    end,
    last_activity_date = v_today,
    updated_at = now()
  returning * into v_stats;

  return jsonb_build_object(
    'completed', true,
    'newly_completed', v_inserted is not null,
    'xp', v_stats.xp,
    'streak_days', v_stats.streak_days
  );
end;
$$;
revoke all on function public.academy_complete_lesson(uuid) from public;
grant execute on function public.academy_complete_lesson(uuid) to authenticated;
