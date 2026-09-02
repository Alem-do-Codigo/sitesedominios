-- Re-apply table permissions
grant all on table menus to postgres;
grant all on table menus to authenticated;
grant all on table menus to service_role;

-- Drop existing policies to ensure clean slate
drop policy if exists "Users can view own menus." on menus;
drop policy if exists "Users can insert own menus." on menus;
drop policy if exists "Users can update own menus." on menus;
drop policy if exists "Users can delete own menus." on menus;

drop policy if exists "Users can select own menus" on menus;
drop policy if exists "Users can insert own menus" on menus;
drop policy if exists "Users can update own menus" on menus;
drop policy if exists "Users can delete own menus" on menus;


-- Re-create simplified optimized policies
create policy "Users can select own menus" on menus
  for select using (
    exists ( select 1 from projects where id = menus.project_id and user_id = auth.uid() )
  );

create policy "Users can insert own menus" on menus
  for insert with check (
    exists ( select 1 from projects where id = menus.project_id and user_id = auth.uid() )
  );

create policy "Users can update own menus" on menus
  for update using (
    exists ( select 1 from projects where id = menus.project_id and user_id = auth.uid() )
  );

create policy "Users can delete own menus" on menus
  for delete using (
    exists ( select 1 from projects where id = menus.project_id and user_id = auth.uid() )
  );

-- Helper RPC function to bypass RLS if needed (Security Definer)
create or replace function create_menu_secure(p_project_id uuid, p_title text)
returns json
language plpgsql
security definer
as $$
declare
  v_menu json;
begin
  -- Check permission
  if not exists (select 1 from projects where id = p_project_id and user_id = auth.uid()) then
    raise exception 'Access denied to project';
  end if;

  insert into menus (project_id, title, structure, locations) 
  values (p_project_id, p_title, '[]'::jsonb, '[]'::jsonb) 
  returning row_to_json(menus.*) into v_menu;
  
  return v_menu;
end;
$$;
