
-- Migration: Add Categories and Link to Posts

-- 1. Create Categories Table
create table if not exists categories (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  project_id uuid references projects(id) on delete cascade not null,
  name text not null,
  slug text not null,
  color text default 'var(--primary-color)', -- Default blue
  unique(project_id, slug)
);

-- 2. Add category_id to Posts
alter table posts add column if not exists category_id uuid references categories(id) on delete set null;

-- 3. Enable RLS
alter table categories enable row level security;

-- 4. RLS Policies
-- Use DO block to safely create policies
DO $$
BEGIN
    if not exists (select from pg_policies where policyname = 'Users can view own categories.' and tablename = 'categories') then
        create policy "Users can view own categories." on categories for select using (
          exists ( select 1 from projects where id = categories.project_id and user_id = auth.uid() )
        );
    end if;

    if not exists (select from pg_policies where policyname = 'Users can insert own categories.' and tablename = 'categories') then
        create policy "Users can insert own categories." on categories for insert with check (
          exists ( select 1 from projects where id = categories.project_id and user_id = auth.uid() )
        );
    end if;
    
    if not exists (select from pg_policies where policyname = 'Users can update own categories.' and tablename = 'categories') then
        create policy "Users can update own categories." on categories for update using (
          exists ( select 1 from projects where id = categories.project_id and user_id = auth.uid() )
        );
    end if;
    
    if not exists (select from pg_policies where policyname = 'Users can delete own categories.' and tablename = 'categories') then
        create policy "Users can delete own categories." on categories for delete using (
          exists ( select 1 from projects where id = categories.project_id and user_id = auth.uid() )
        );
    end if;
END
$$;

-- 5. Grant permissions
grant all on table categories to postgres;
grant all on table categories to authenticated;
grant all on table categories to service_role;
