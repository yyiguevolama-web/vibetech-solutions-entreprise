-- VibeTech Academy — TEAM uniquement, quota quotidien et durée administrable
-- À exécuter après ai-team-shared-wallet.sql dans Supabase SQL Editor.

create table if not exists public.academy_ai_team_daily_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null default (now() at time zone 'UTC')::date,
  used_seconds integer not null default 0 check (used_seconds between 0 and 3600),
  last_heartbeat_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key(user_id, usage_date)
);
create index if not exists academy_ai_team_daily_usage_date_idx
  on public.academy_ai_team_daily_usage(usage_date desc);
alter table public.academy_ai_team_daily_usage enable row level security;
drop policy if exists "team daily usage owner or admin read" on public.academy_ai_team_daily_usage;
create policy "team daily usage owner or admin read"
  on public.academy_ai_team_daily_usage for select to authenticated
  using (user_id=auth.uid() or public.academy_is_admin());
revoke all on public.academy_ai_team_daily_usage from anon,authenticated;
grant select on public.academy_ai_team_daily_usage to authenticated;

-- Le responsable ou l'administrateur peut ajouter/retirer des membres.
create or replace function public.academy_admin_add_team_member(p_team_id uuid,p_user_id uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
 if not public.academy_is_admin() and not exists(
   select 1 from public.academy_ai_team_members
   where team_id=p_team_id and user_id=auth.uid() and member_role='owner'
 ) then raise exception 'Accès refusé'; end if;
 if not exists(select 1 from public.academy_ai_teams where id=p_team_id and status='active' and expires_at>now()) then
   raise exception 'Équipe inactive ou expirée';
 end if;
 insert into public.academy_ai_team_members(team_id,user_id,member_role)
 values(p_team_id,p_user_id,'member') on conflict do nothing;
end $$;
revoke all on function public.academy_admin_add_team_member(uuid,uuid) from public;
grant execute on function public.academy_admin_add_team_member(uuid,uuid) to authenticated;

create or replace function public.academy_admin_remove_team_member(p_team_id uuid,p_user_id uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
 if not public.academy_is_admin() and not exists(
   select 1 from public.academy_ai_team_members
   where team_id=p_team_id and user_id=auth.uid() and member_role='owner'
 ) then raise exception 'Accès refusé'; end if;
 delete from public.academy_ai_team_members
 where team_id=p_team_id and user_id=p_user_id and member_role<>'owner';
end $$;
revoke all on function public.academy_admin_remove_team_member(uuid,uuid) from public;
grant execute on function public.academy_admin_remove_team_member(uuid,uuid) to authenticated;

-- Le quota est de 60 minutes d'activité visible par membre et par jour.
-- Un heartbeat toutes les 60 secondes crédite au maximum 90 secondes; les appels
-- rapprochés ne peuvent donc pas accélérer artificiellement le compteur.
create or replace function public.academy_team_track_usage()
returns jsonb language plpgsql security definer set search_path=public as $$
declare
 v_team public.academy_ai_teams%rowtype;
 v_usage public.academy_ai_team_daily_usage%rowtype;
 v_elapsed integer:=0;
 v_today date:=(now() at time zone 'UTC')::date;
begin
 if auth.uid() is null then raise exception 'Connexion requise'; end if;
 select t.* into v_team
 from public.academy_ai_teams t
 join public.academy_ai_team_members m on m.team_id=t.id
 where m.user_id=auth.uid() and t.status='active' and t.expires_at>now()
 order by t.expires_at desc,t.created_at desc limit 1;
 if not found then
   return jsonb_build_object('allowed',false,'reason','team_required','seconds_remaining',0);
 end if;
 insert into public.academy_ai_team_daily_usage(user_id,usage_date,used_seconds,last_heartbeat_at)
 values(auth.uid(),v_today,0,now()) on conflict(user_id,usage_date) do nothing;
 select * into v_usage from public.academy_ai_team_daily_usage
 where user_id=auth.uid() and usage_date=v_today for update;
 v_elapsed:=greatest(0,least(90,floor(extract(epoch from (now()-v_usage.last_heartbeat_at)))::integer));
 if v_elapsed>=45 and v_usage.used_seconds<3600 then
   update public.academy_ai_team_daily_usage
   set used_seconds=least(3600,used_seconds+v_elapsed),
       last_heartbeat_at=now(),updated_at=now()
   where user_id=auth.uid() and usage_date=v_today
   returning * into v_usage;
 end if;
 return jsonb_build_object(
   'allowed',v_usage.used_seconds<3600,
   'reason',case when v_usage.used_seconds>=3600 then 'daily_time_limit' else null end,
   'seconds_used',v_usage.used_seconds,
   'seconds_remaining',greatest(0,3600-v_usage.used_seconds),
   'credits_remaining',v_team.credits_remaining,
   'expires_at',v_team.expires_at
 );
end $$;
revoke all on function public.academy_team_track_usage() from public;
grant execute on function public.academy_team_track_usage() to authenticated;

-- La consommation est strictement TEAM : aucune bascule vers un abonnement individuel.
create or replace function public.academy_consume_ai_credit()
returns jsonb language plpgsql security definer set search_path=public as $$
declare
 v_team public.academy_ai_teams%rowtype;
 v_usage public.academy_ai_team_daily_usage%rowtype;
 v_today date:=(now() at time zone 'UTC')::date;
begin
 if auth.uid() is null then raise exception 'Connexion requise'; end if;
 select t.* into v_team
 from public.academy_ai_teams t
 join public.academy_ai_team_members m on m.team_id=t.id
 where m.user_id=auth.uid() and t.status='active' and t.expires_at>now()
 order by t.expires_at desc,t.created_at desc limit 1 for update of t;
 if not found then
   return jsonb_build_object('allowed',false,'reason','team_required','credits_remaining',0,'seconds_remaining',0);
 end if;
 insert into public.academy_ai_team_daily_usage(user_id,usage_date,used_seconds,last_heartbeat_at)
 values(auth.uid(),v_today,0,now()) on conflict(user_id,usage_date) do nothing;
 select * into v_usage from public.academy_ai_team_daily_usage
 where user_id=auth.uid() and usage_date=v_today for update;
 if v_usage.used_seconds>=3600 then
   return jsonb_build_object('allowed',false,'reason','daily_time_limit','credits_remaining',v_team.credits_remaining,'seconds_remaining',0);
 end if;
 if v_team.credits_remaining<1 then
   return jsonb_build_object('allowed',false,'reason','team_credits_empty','credits_remaining',0,'seconds_remaining',3600-v_usage.used_seconds);
 end if;
 update public.academy_ai_teams set credits_remaining=credits_remaining-1 where id=v_team.id;
 insert into public.academy_ai_team_ledger(team_id,user_id,change_amount,reason)
 values(v_team.id,auth.uid(),-1,'Utilisation de l’assistant IA');
 return jsonb_build_object(
   'allowed',true,'wallet_type','team','team_id',v_team.id,
   'credits_remaining',v_team.credits_remaining-1,
   'seconds_remaining',greatest(0,3600-v_usage.used_seconds),
   'expires_at',v_team.expires_at
 );
end $$;
revoke all on function public.academy_consume_ai_credit() from public;
grant execute on function public.academy_consume_ai_credit() to authenticated;

-- Supprime l’ancienne fonction individuelle sans argument pour éviter tout accès résiduel.
drop function if exists public.academy_refund_ai_credit();
drop function if exists public.academy_admin_activate_premium(uuid,integer,integer);

-- Supprime les anciennes signatures avant de recréer la fonction.
drop function if exists public.academy_refund_ai_credit(uuid);
drop function if exists public.academy_refund_ai_credit();

-- Le remboursement revient exactement au portefeuille qui a payé la requête.
create or replace function public.academy_refund_ai_credit(p_team_id uuid)
returns void language plpgsql security definer set search_path=public as $$
declare v_team public.academy_ai_teams%rowtype;
begin
 if auth.uid() is null then raise exception 'Connexion requise'; end if;
 if p_team_id is null then return; end if;
 select * into v_team from public.academy_ai_teams
 where id=p_team_id and exists(
   select 1 from public.academy_ai_team_members m
   where m.team_id=p_team_id and m.user_id=auth.uid()
 ) for update;
 if found and v_team.credits_remaining<v_team.credits_granted then
   update public.academy_ai_teams set credits_remaining=credits_remaining+1 where id=v_team.id;
   insert into public.academy_ai_team_ledger(team_id,user_id,change_amount,reason)
   values(v_team.id,auth.uid(),1,'Remboursement après échec du service IA');
 end if;
end $$;
-- L'ancienne signature sans argument a été supprimée ci-dessus.
revoke all on function public.academy_refund_ai_credit(uuid) from public;
grant execute on function public.academy_refund_ai_credit(uuid) to authenticated;

-- Désactive les abonnements individuels existants : ils restent en historique uniquement.
update public.academy_ai_subscriptions
set status='suspended'
where status='active';
