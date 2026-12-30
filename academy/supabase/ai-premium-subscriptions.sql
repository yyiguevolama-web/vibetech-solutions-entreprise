-- VibeTech Academy — abonnements IA Premium et crédits
-- À exécuter une seule fois dans Supabase SQL Editor.
create table if not exists public.academy_ai_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_code text not null default 'premium' check (plan_code = 'premium'),
  amount_xof integer not null default 10000 check (amount_xof = 10000),
  credits_granted integer not null default 800 check (credits_granted > 0),
  credits_remaining integer not null default 800 check (credits_remaining >= 0),
  status text not null default 'active' check (status in ('active','expired','suspended')),
  starts_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 days'),
  activated_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists academy_ai_subscriptions_user_idx
  on public.academy_ai_subscriptions(user_id, created_at desc);
create index if not exists academy_ai_subscriptions_active_idx
  on public.academy_ai_subscriptions(user_id, expires_at desc) where status='active';

create table if not exists public.academy_ai_credit_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subscription_id uuid references public.academy_ai_subscriptions(id) on delete set null,
  change_amount integer not null,
  reason text not null,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists academy_ai_credit_ledger_user_idx
  on public.academy_ai_credit_ledger(user_id, created_at desc);

alter table public.academy_ai_subscriptions enable row level security;
alter table public.academy_ai_credit_ledger enable row level security;
drop policy if exists "ai subscription owner or admin read" on public.academy_ai_subscriptions;
create policy "ai subscription owner or admin read" on public.academy_ai_subscriptions
  for select to authenticated using (user_id=auth.uid() or public.academy_is_admin());
drop policy if exists "ai ledger owner or admin read" on public.academy_ai_credit_ledger;
create policy "ai ledger owner or admin read" on public.academy_ai_credit_ledger
  for select to authenticated using (user_id=auth.uid() or public.academy_is_admin());
revoke all on public.academy_ai_subscriptions from anon, authenticated;
revoke all on public.academy_ai_credit_ledger from anon, authenticated;
grant select on public.academy_ai_subscriptions, public.academy_ai_credit_ledger to authenticated;

create or replace function public.academy_admin_activate_premium(
  p_user_id uuid, p_credits integer default 800, p_days integer default 30
) returns jsonb
language plpgsql security definer set search_path=public
as $$
declare v_sub public.academy_ai_subscriptions%rowtype;
begin
  if not public.academy_is_admin() then raise exception 'Accès administrateur requis'; end if;
  if p_credits < 1 or p_credits > 100000 or p_days < 1 or p_days > 365 then
    raise exception 'Paramètres d’abonnement invalides';
  end if;
  insert into public.academy_ai_subscriptions
    (user_id, plan_code, amount_xof, credits_granted, credits_remaining, status, starts_at, expires_at, activated_by)
  values (p_user_id,'premium',10000,p_credits,p_credits,'active',now(),now()+make_interval(days=>p_days),auth.uid())
  returning * into v_sub;
  insert into public.academy_ai_credit_ledger(user_id,subscription_id,change_amount,reason,created_by)
  values(p_user_id,v_sub.id,p_credits,'Activation manuelle de l’abonnement Premium',auth.uid());
  return jsonb_build_object('id',v_sub.id,'credits_remaining',v_sub.credits_remaining,'expires_at',v_sub.expires_at);
end;
$$;
revoke all on function public.academy_admin_activate_premium(uuid,integer,integer) from public;
grant execute on function public.academy_admin_activate_premium(uuid,integer,integer) to authenticated;

create or replace function public.academy_consume_ai_credit()
returns jsonb
language plpgsql security definer set search_path=public
as $$
declare v_sub public.academy_ai_subscriptions%rowtype;
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  select * into v_sub from public.academy_ai_subscriptions
   where user_id=auth.uid() and status='active' and expires_at>now() and credits_remaining>0
   order by expires_at desc, created_at desc limit 1 for update;
  if not found then
    return jsonb_build_object('allowed',false,'reason','subscription_or_credits','credits_remaining',0);
  end if;
  update public.academy_ai_subscriptions set credits_remaining=credits_remaining-1 where id=v_sub.id;
  insert into public.academy_ai_credit_ledger(user_id,subscription_id,change_amount,reason)
  values(auth.uid(),v_sub.id,-1,'Utilisation de l’assistant IA');
  return jsonb_build_object('allowed',true,'credits_remaining',v_sub.credits_remaining-1,'expires_at',v_sub.expires_at);
end;
$$;
revoke all on function public.academy_consume_ai_credit() from public;
grant execute on function public.academy_consume_ai_credit() to authenticated;

create or replace function public.academy_refund_ai_credit()
returns void
language plpgsql security definer set search_path=public
as $$
declare v_sub public.academy_ai_subscriptions%rowtype;
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  select * into v_sub from public.academy_ai_subscriptions
   where user_id=auth.uid() and status='active' and expires_at>now()
   order by expires_at desc, created_at desc limit 1 for update;
  if found then
    update public.academy_ai_subscriptions set credits_remaining=credits_remaining+1 where id=v_sub.id;
    insert into public.academy_ai_credit_ledger(user_id,subscription_id,change_amount,reason)
    values(auth.uid(),v_sub.id,1,'Remboursement après échec du service IA');
  end if;
end;
$$;
revoke all on function public.academy_refund_ai_credit() from public;
grant execute on function public.academy_refund_ai_credit() to authenticated;
