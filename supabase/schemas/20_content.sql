create table public.menus (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  type text not null default 'header',
  structure jsonb not null default '[]'::jsonb,
  locations jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.templates (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  type text not null check (type in ('header', 'footer', 'section', 'popup', 'single_post')),
  content jsonb not null default '[]'::jsonb,
  conditions jsonb not null default '[]'::jsonb,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  slug text not null,
  color text not null default '#3b82f6',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, project_id),
  unique (project_id, slug)
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  category_id uuid,
  title text not null,
  slug text not null,
  excerpt text,
  thumbnail_url text,
  content jsonb not null default '[]'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'published', 'scheduled')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, slug),
  foreign key (category_id, project_id)
    references public.categories(id, project_id) on delete set null (category_id)
);

create table public.forms (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null default 'Untitled Form',
  description text,
  schema jsonb not null default '[]'::jsonb,
  settings jsonb not null default '{}'::jsonb,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, project_id)
);

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  form_id uuid not null,
  data jsonb not null default '{}'::jsonb,
  origin text,
  ip_hash text,
  viewed_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (form_id, project_id)
    references public.forms(id, project_id) on delete cascade
);

create table public.global_sections (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  type text not null,
  data jsonb not null default '{}'::jsonb,
  style jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.media (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  file_path text not null unique,
  url text,
  mime_type text,
  size bigint not null check (size >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint media_file_path_project_check check (
    split_part(file_path, '/', 1) = project_id::text
    and file_path !~ '(^|/)\.\.(/|$)'
  )
);

create table public.intermediario_credito_data (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  numero_registo text,
  categoria_atividade text check (categoria_atividade in ('Vinculado', 'Não vinculado')),
  mutuantes_vinculacao text[] not null default '{}',
  regime_exclusividade text check (regime_exclusividade in ('Sim', 'Não')),
  contratos_abrangidos text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index menus_project_id_idx on public.menus(project_id);
create index templates_project_id_idx on public.templates(project_id);
create index categories_project_id_idx on public.categories(project_id);
create index posts_project_id_idx on public.posts(project_id);
create index forms_project_id_idx on public.forms(project_id);
create index submissions_project_id_idx on public.submissions(project_id);
create index submissions_form_id_idx on public.submissions(form_id);
create index global_sections_project_id_idx on public.global_sections(project_id);
create index media_project_id_idx on public.media(project_id);
