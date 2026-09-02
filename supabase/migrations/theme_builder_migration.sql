-- Theme Builder Migration Script

-- 1. Create Templates Table
create table if not exists templates (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  project_id uuid references projects(id) on delete cascade not null,
  title text not null,
  type text not null check (type in ('header', 'footer', 'section')),
  content jsonb default '[]'::jsonb,
  conditions jsonb default '[]'::jsonb -- e.g. [{ type: 'include', scope: 'global' }]
);

-- 2. Enable RLS
alter table templates enable row level security;

-- 3. RLS Policies for Templates
-- View
create policy "Users can view own templates." on templates for select using (
  exists ( select 1 from projects where id = templates.project_id and user_id = auth.uid() )
);

-- Insert
create policy "Users can insert own templates." on templates for insert with check (
  exists ( select 1 from projects where id = templates.project_id and user_id = auth.uid() )
);

-- Update
create policy "Users can update own templates." on templates for update using (
  exists ( select 1 from projects where id = templates.project_id and user_id = auth.uid() )
);

-- Delete
create policy "Users can delete own templates." on templates for delete using (
  exists ( select 1 from projects where id = templates.project_id and user_id = auth.uid() )
);

-- 4. Grants
grant all on table templates to postgres;
grant all on table templates to authenticated;
grant all on table templates to service_role;
