-- VibeTech Academy: classement public des apprenants, sans exposer les e-mails ni les identifiants.
-- À exécuter dans Supabase SQL Editor.
create or replace function public.academy_get_leaderboard()
returns table (
  rank bigint,
  learner_name text,
  xp integer,
  streak_days integer,
  lessons_completed bigint
)
language sql
stable
security definer
set search_path = public
as $$
  with learner_scores as (
    select
      s.user_id,
      coalesce(nullif(trim(p.full_name), ''), 'Apprenant ' || upper(left(s.user_id::text, 4))) as display_name,
      s.xp,
      s.streak_days,
      count(distinct pr.lesson_id) filter (where pr.completed = true) as completed_count
    from public.academy_learning_stats s
    join public.profiles p on p.id = s.user_id
    left join public.academy_progress pr on pr.user_id = s.user_id
    where coalesce(p.role, 'student') <> 'admin'
    group by s.user_id, p.full_name, s.xp, s.streak_days
  ),
  ranked as (
    select
      row_number() over (order by xp desc, completed_count desc, streak_days desc, display_name asc) as position,
      display_name,
      xp,
      streak_days,
      completed_count
    from learner_scores
  )
  select position, display_name, xp, streak_days, completed_count
  from ranked
  order by position
  limit 50;
$$;

revoke all on function public.academy_get_leaderboard() from public;
grant execute on function public.academy_get_leaderboard() to authenticated;
