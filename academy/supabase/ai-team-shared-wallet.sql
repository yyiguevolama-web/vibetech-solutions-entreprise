-- VibeTech Academy — portefeuilles TEAM partagés
-- À exécuter après ai-premium-subscriptions.sql.
create table if not exists public.academy_ai_teams (
 id uuid primary key default gen_random_uuid(),
 name text not null,
 owner_id uuid not null references auth.users(id) on delete cascade,
 credits_granted integer not null check (credits_granted > 0),
 credits_remaining integer not null check (credits_remaining >= 0),
 status text not null default 'active' check (status in ('active','expired','suspended')),
 starts_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '30 days'),
 created_by uuid references auth.users(id),
 created_at timestamptz not null default now()
);
create table if not exists public.academy_ai_team_members (
 team_id uuid not null references public.academy_ai_teams(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 member_role text not null default 'member' check (member_role in ('owner','member')),
 joined_at timestamptz not null default now(),
 primary key(team_id,user_id)
);
create index if not exists academy_ai_team_members_user_idx on public.academy_ai_team_members(user_id);
create table if not exists public.academy_ai_team_ledger (
 id uuid primary key default gen_random_uuid(),
 team_id uuid not null references public.academy_ai_teams(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 change_amount integer not null,
 reason text not null,
 created_at timestamptz not null default now()
);
create index if not exists academy_ai_team_ledger_team_idx on public.academy_ai_team_ledger(team_id,created_at desc);
alter table public.academy_ai_teams enable row level security;
alter table public.academy_ai_team_members enable row level security;
alter table public.academy_ai_team_ledger enable row level security;

-- IMPORTANT: la policy de membres ne doit jamais relire academy_ai_team_members.
-- Les administrateurs voient toutes les lignes; un utilisateur voit sa propre adhésion.
drop policy if exists "team members can read team" on public.academy_ai_teams;
create policy "team members can read team" on public.academy_ai_teams for select to authenticated
 using (exists(select 1 from public.academy_ai_team_members m where m.team_id=academy_ai_teams.id and m.user_id=auth.uid()) or public.academy_is_admin());
drop policy if exists "team members can read membership" on public.academy_ai_team_members;
drop policy if exists "team members can read membership v2" on public.academy_ai_team_members;
create policy "team members can read membership v2" on public.academy_ai_team_members for select to authenticated
 using (user_id=auth.uid() or public.academy_is_admin());
drop policy if exists "team members can read ledger" on public.academy_ai_team_ledger;
create policy "team members can read ledger" on public.academy_ai_team_ledger for select to authenticated
 using (exists(select 1 from public.academy_ai_team_members m where m.team_id=academy_ai_team_ledger.team_id and m.user_id=auth.uid()) or public.academy_is_admin());
revoke all on public.academy_ai_teams,public.academy_ai_team_members,public.academy_ai_team_ledger from anon,authenticated;
grant select on public.academy_ai_teams,public.academy_ai_team_members,public.academy_ai_team_ledger to authenticated;

create or replace function public.academy_admin_create_team(p_owner_id uuid,p_name text,p_credits integer,p_days integer default 30)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_team public.academy_ai_teams%rowtype;
begin
 if not public.academy_is_admin() then raise exception 'Accès administrateur requis'; end if;
 if p_name is null or length(trim(p_name))<2 or length(p_name)>80 or p_credits<1 or p_credits>1000000 or p_days<1 or p_days>365 then raise exception 'Paramètres TEAM invalides'; end if;
 insert into public.academy_ai_teams(name,owner_id,credits_granted,credits_remaining,expires_at,created_by)
 values(trim(p_name),p_owner_id,p_credits,p_credits,now()+make_interval(days=>p_days),auth.uid()) returning * into v_team;
 insert into public.academy_ai_team_members(team_id,user_id,member_role) values(v_team.id,p_owner_id,'owner');
 insert into public.academy_ai_team_ledger(team_id,user_id,change_amount,reason) values(v_team.id,p_owner_id,p_credits,'Activation du portefeuille TEAM');
 return jsonb_build_object('team_id',v_team.id,'credits_remaining',v_team.credits_remaining,'expires_at',v_team.expires_at);
end $$;
revoke all on function public.academy_admin_create_team(uuid,text,integer,integer) from public;
grant execute on function public.academy_admin_create_team(uuid,text,integer,integer) to authenticated;

create or replace function public.academy_admin_add_team_member(p_team_id uuid,p_user_id uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
 if not public.academy_is_admin() and not exists(select 1 from public.academy_ai_team_members where team_id=p_team_id and user_id=auth.uid() and member_role='owner') then raise exception 'Accès refusé'; end if;
 if not exists(select 1 from public.academy_ai_teams where id=p_team_id and status='active' and expires_at>now()) then raise exception 'Équipe inactive ou expirée'; end if;
 insert into public.academy_ai_team_members(team_id,user_id,member_role) values(p_team_id,p_user_id,'member') on conflict do nothing;
end $$;
revoke all on function public.academy_admin_add_team_member(uuid,uuid) from public;
grant execute on function public.academy_admin_add_team_member(uuid,uuid) to authenticated;

create or replace function public.academy_admin_remove_team_member(p_team_id uuid,p_user_id uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
 if not public.academy_is_admin() and not exists(select 1 from public.academy_ai_team_members where team_id=p_team_id and user_id=auth.uid() and member_role='owner') then raise exception 'Accès refusé'; end if;
 delete from public.academy_ai_team_members where team_id=p_team_id and user_id=p_user_id and member_role<>'owner';
end $$;
revoke all on function public.academy_admin_remove_team_member(uuid,uuid) from public;
grant execute on function public.academy_admin_remove_team_member(uuid,uuid) to authenticated;

-- La consommation TEAM est prioritaire; si aucun portefeuille TEAM actif, Premium individuel reste disponible.
create or replace function public.academy_consume_ai_credit()
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_team public.academy_ai_teams%rowtype; v_sub public.academy_ai_subscriptions%rowtype;
begin
 if auth.uid() is null then raise exception 'Connexion requise'; end if;
 select t.* into v_team from public.academy_ai_teams t
 join public.academy_ai_team_members m on m.team_id=t.id
 where m.user_id=auth.uid() and t.status='active' and t.expires_at>now() and t.credits_remaining>0
 order by t.expires_at desc,t.created_at desc limit 1 for update of t;
 if found then
  update public.academy_ai_teams set credits_remaining=credits_remaining-1 where id=v_team.id;
  insert into public.academy_ai_team_ledger(team_id,user_id,change_amount,reason) values(v_team.id,auth.uid(),-1,'Utilisation de l’assistant IA');
  return jsonb_build_object('allowed',true,'wallet_type','team','team_id',v_team.id,'credits_remaining',v_team.credits_remaining-1,'expires_at',v_team.expires_at);
 end if;
 select * into v_sub from public.academy_ai_subscriptions where user_id=auth.uid() and status='active' and expires_at>now() and credits_remaining>0 order by expires_at desc,created_at desc limit 1 for update;
 if not found then return jsonb_build_object('allowed',false,'reason','subscription_or_credits','credits_remaining',0); end if;
 update public.academy_ai_subscriptions set credits_remaining=credits_remaining-1 where id=v_sub.id;
 insert into public.academy_ai_credit_ledger(user_id,subscription_id,change_amount,reason) values(auth.uid(),v_sub.id,-1,'Utilisation de l’assistant IA');
 return jsonb_build_object('allowed',true,'wallet_type','individual','credits_remaining',v_sub.credits_remaining-1,'expires_at',v_sub.expires_at);
end $$;
revoke all on function public.academy_consume_ai_credit() from public;
grant execute on function public.academy_consume_ai_credit() to authenticated;

create or replace function public.academy_refund_ai_credit()
returns void language plpgsql security definer set search_path=public as $$
declare v_team public.academy_ai_teams%rowtype; v_sub public.academy_ai_subscriptions%rowtype;
begin
 if auth.uid() is null then raise exception 'Connexion requise'; end if;
 select t.* into v_team from public.academy_ai_teams t join public.academy_ai_team_members m on m.team_id=t.id
 where m.user_id=auth.uid() and t.status='active' and t.expires_at>now()
 order by t.expires_at desc,t.created_at desc limit 1 for update of t;
 if found then
  update public.academy_ai_teams set credits_remaining=credits_remaining+1 where id=v_team.id;
  insert into public.academy_ai_team_ledger(team_id,user_id,change_amount,reason) values(v_team.id,auth.uid(),1,'Remboursement après échec du service IA');
  return;
 end if;
 select * into v_sub from public.academy_ai_subscriptions where user_id=auth.uid() and status='active' and expires_at>now() order by expires_at desc,created_at desc limit 1 for update;
 if found then
  update public.academy_ai_subscriptions set credits_remaining=credits_remaining+1 where id=v_sub.id;
  insert into public.academy_ai_credit_ledger(user_id,subscription_id,change_amount,reason) values(auth.uid(),v_sub.id,1,'Remboursement après échec du service IA');
 end if;
end $$;
revoke all on function public.academy_refund_ai_credit() from public;
grant execute on function public.academy_refund_ai_credit() to authenticated;
