-- Autoriser la lecture publique des formations publiées dans le catalogue.
-- Les opérations d'administration restent protégées par les politiques existantes.
grant usage on schema public to anon, authenticated;
grant select on table public.academy_courses to anon, authenticated;

drop policy if exists "academy published courses public read" on public.academy_courses;
create policy "academy published courses public read"
on public.academy_courses
for select
to anon, authenticated
using (published = true);
