-- VibeTech Academy — préparation des paiements d'examens
-- Tarif de lancement : 2 000 FCFA (XOF) par tentative.
-- Cette migration prépare le registre sécurisé. Elle n'active pas encore
-- le verrouillage des examens : celui-ci sera activé avec le webhook serveur
-- du prestataire de paiement afin d'éviter tout blocage avant configuration.

create table if not exists public.academy_exam_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  course_id uuid not null references public.academy_courses(id) on delete restrict,
  amount integer not null default 2000 check (amount = 2000),
  currency text not null default 'XOF' check (currency = 'XOF'),
  provider text not null default 'cinetpay' check (provider in ('cinetpay')),
  provider_transaction_id text unique,
  payment_reference text not null unique,
  status text not null default 'pending'
    check (status in ('pending','paid','failed','cancelled','expired')),
  checkout_url text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists academy_exam_payments_user_course_idx
  on public.academy_exam_payments(user_id, course_id, created_at desc);
create index if not exists academy_exam_payments_status_idx
  on public.academy_exam_payments(status, created_at desc);

alter table public.academy_exam_payments enable row level security;

drop policy if exists "academy users read own exam payments" on public.academy_exam_payments;
create policy "academy users read own exam payments"
  on public.academy_exam_payments
  for select to authenticated
  using (user_id = (select auth.uid()) or public.academy_is_admin());

-- Aucun INSERT/UPDATE/DELETE client : seul le serveur de paiement,
-- avec la clé Supabase service_role conservée côté serveur, écrit ces lignes.
revoke all on public.academy_exam_payments from anon, authenticated;
grant select on public.academy_exam_payments to authenticated;

drop trigger if exists academy_exam_payments_set_updated_at on public.academy_exam_payments;
create trigger academy_exam_payments_set_updated_at
before update on public.academy_exam_payments
for each row execute function public.set_updated_at();

comment on table public.academy_exam_payments is
  'Registre des paiements de tentatives d examens VibeTech Academy. Toute confirmation doit provenir du webhook serveur du prestataire.';
