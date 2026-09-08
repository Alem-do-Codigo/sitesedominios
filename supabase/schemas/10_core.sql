create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  company_name text,
  phone text,
  avatar_url text,
  language_preference text not null default 'pt-PT',
  active_modules text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  site_settings jsonb not null default '{}'::jsonb
    check (jsonb_typeof(site_settings) = 'object' and pg_column_size(site_settings) <= 524288),
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index projects_user_id_idx on public.projects(user_id);

create table public.pages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  slug text not null,
  content jsonb not null default '{"sections":[]}'::jsonb,
  seo_settings jsonb not null default '{}'::jsonb,
  brand_color text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, slug)
);

create index pages_project_id_idx on public.pages(project_id);

create table public.project_hosting (
  project_id uuid primary key references public.projects(id) on delete cascade,
  cloudflare_project_name text not null unique,
  domain text unique,
  zone_id text,
  pages_url text,
  status text not null default 'pending_dns'
    check (status in ('pending_dns', 'active', 'error')),
  nameservers text[] not null default '{}',
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
