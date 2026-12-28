-- Permissions métier fines et protection des colonnes de collaboration.
-- À exécuter après enterprise-upgrade.sql.
create or replace function public.can_access_workspace_module(module_name text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select public.is_team_admin() or exists (
    select 1 from public.profiles p
    where p.id=(select auth.uid())
      and p.role='member'
      and p.invited=true
      and (
        (module_name='crm' and p.job_title='Responsable commercial')
        or (module_name='marketing' and p.job_title='Responsable marketing et communication')
        or (module_name='finance' and p.job_title='Responsable administratif et financier')
        or (module_name='qa' and p.job_title in ('Testeur qualité (QA)','Directeur technique'))
        or (module_name='design' and p.job_title='Designer UI/UX')
        or (module_name='development' and p.job_title in ('Développeur web et mobile','Directeur technique'))
      )
  );
$$;
revoke all on function public.can_access_workspace_module(text) from public, anon;
grant execute on function public.can_access_workspace_module(text) to authenticated;

-- Chaque module est visible uniquement par le poste concerné et la direction.
do $$
declare item record;
begin
  for item in select * from (values
    ('crm_leads','crm'),
    ('marketing_campaigns','marketing'),
    ('finance_entries','finance'),
    ('qa_issues','qa'),
    ('design_deliverables','design'),
    ('development_deliveries','development')
  ) as x(table_name,module_name)
  loop
    execute format('drop policy if exists "Active team can read %I" on public.%I',item.table_name,item.table_name);
    execute format('drop policy if exists "Role can read %I" on public.%I',item.table_name,item.table_name);
    execute format('create policy "Role can read %I" on public.%I for select to authenticated using (public.can_access_workspace_module(%L))',item.table_name,item.table_name,item.module_name);
    execute format('drop policy if exists "Active team can create %I" on public.%I',item.table_name,item.table_name);
    execute format('drop policy if exists "Role can create %I" on public.%I',item.table_name,item.table_name);
    execute format('create policy "Role can create %I" on public.%I for insert to authenticated with check (public.can_access_workspace_module(%L) and created_by=(select auth.uid()))',item.table_name,item.table_name,item.module_name);
    execute format('drop policy if exists "Admins or creators can update %I" on public.%I',item.table_name,item.table_name);
    execute format('drop policy if exists "Role can update %I" on public.%I',item.table_name,item.table_name);
    execute format('create policy "Role can update %I" on public.%I for update to authenticated using (public.can_access_workspace_module(%L) and (public.is_team_admin() or created_by=(select auth.uid()))) with check (public.can_access_workspace_module(%L) and (public.is_team_admin() or created_by=(select auth.uid())))',item.table_name,item.table_name,item.module_name,item.module_name);
    execute format('drop policy if exists "Admins or creators can delete %I" on public.%I',item.table_name,item.table_name);
    execute format('drop policy if exists "Role can delete %I" on public.%I',item.table_name,item.table_name);
    execute format('create policy "Role can delete %I" on public.%I for delete to authenticated using (public.can_access_workspace_module(%L) and (public.is_team_admin() or created_by=(select auth.uid())))',item.table_name,item.table_name,item.module_name);
  end loop;
end $$;

-- Les membres ne peuvent modifier que le contenu des messages reçus, pas leur auteur.
revoke update on public.team_messages from authenticated;
grant update (read_at) on public.team_messages to authenticated;
-- Les notifications ne peuvent être marquées comme lues que par leur destinataire.
revoke update on public.team_notifications from authenticated;
grant update (read_at) on public.team_notifications to authenticated;
