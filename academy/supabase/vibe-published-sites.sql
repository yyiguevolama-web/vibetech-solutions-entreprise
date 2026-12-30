-- Vibe Coding: public student websites, one published site per authenticated user.
create table if not exists public.vibe_published_sites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  slug text not null unique,
  title text not null default 'Mon site',
  html text not null,
  published_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.vibe_published_sites enable row level security;

drop policy if exists "Published sites are publicly readable" on public.vibe_published_sites;
create policy "Published sites are publicly readable"
on public.vibe_published_sites for select
to anon, authenticated
using (true);

drop policy if exists "Users can create their own published site" on public.vibe_published_sites;
create policy "Users can create their own published site"
on public.vibe_published_sites for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Users can update their own published site" on public.vibe_published_sites;
create policy "Users can update their own published site"
on public.vibe_published_sites for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

grant select on public.vibe_published_sites to anon, authenticated;
grant insert, update on public.vibe_published_sites to authenticated;
