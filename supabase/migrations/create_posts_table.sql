
-- Fix for "Could not find table public.posts" error
-- This script creates the missing 'posts' table and sets up necessary permissions.

-- 1. Create Posts Table
create table if not exists posts (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  project_id uuid references projects(id) on delete cascade not null,
  title text not null,
  slug text not null,
  excerpt text,
  thumbnail_url text,
  content jsonb default '[]'::jsonb,
  published_at timestamp with time zone,
  status text default 'draft' check (status in ('draft', 'published')),
  unique(project_id, slug)
);

-- 2. Enable RLS on Posts
alter table posts enable row level security;

-- 3. RLS Policies for Posts
-- Use DO block to avoid error if policy already exists (sanity check)
DO $$
BEGIN
    if not exists (select from pg_policies where policyname = 'Users can view own posts.' and tablename = 'posts') then
        create policy "Users can view own posts." on posts for select using (
          exists ( select 1 from projects where id = posts.project_id and user_id = auth.uid() )
        );
    end if;

    if not exists (select from pg_policies where policyname = 'Users can insert own posts.' and tablename = 'posts') then
        create policy "Users can insert own posts." on posts for insert with check (
          exists ( select 1 from projects where id = posts.project_id and user_id = auth.uid() )
        );
    end if;
    
    if not exists (select from pg_policies where policyname = 'Users can update own posts.' and tablename = 'posts') then
        create policy "Users can update own posts." on posts for update using (
          exists ( select 1 from projects where id = posts.project_id and user_id = auth.uid() )
        );
    end if;
    
    if not exists (select from pg_policies where policyname = 'Users can delete own posts.' and tablename = 'posts') then
        create policy "Users can delete own posts." on posts for delete using (
          exists ( select 1 from projects where id = posts.project_id and user_id = auth.uid() )
        );
    end if;
END
$$;

-- 4. Grants for Posts
grant all on table posts to postgres;
grant all on table posts to authenticated;
grant all on table posts to service_role;
