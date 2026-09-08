-- Generated baseline; keep in sync with supabase/schemas/*.sql.
create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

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

create table public.deployments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  content_hash text not null,
  trigger text not null check (trigger in ('manual', 'scheduled', 'rollback')),
  status text not null default 'pending'
    check (status in ('pending', 'publishing', 'success', 'failed')),
  cloudflare_deployment_id text,
  deployment_url text,
  error_code text,
  error_message text,
  actor_id uuid references auth.users(id) on delete set null,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now()
);

create index deployments_project_created_at_idx
  on public.deployments(project_id, created_at desc);
create index deployments_success_hash_idx
  on public.deployments(project_id, content_hash, created_at desc)
  where status = 'success';

create table public.publication_locks (
  project_id uuid primary key references public.projects(id) on delete cascade,
  lock_id uuid not null,
  acquired_at timestamptz not null default now(),
  expires_at timestamptz not null,
  check (expires_at > acquired_at)
);

create table public.form_rate_limits (
  form_id uuid not null references public.forms(id) on delete cascade,
  origin_hash text not null,
  window_started_at timestamptz not null,
  request_count integer not null check (request_count > 0),
  primary key (form_id, origin_hash)
);

create function public.is_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false)
$$;

create function public.can_access_project(p_project_id uuid)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select public.is_admin() or exists (
    select 1
    from public.projects
    where id = p_project_id
      and user_id = (select auth.uid())
  )
$$;

create function public.can_access_project_path(p_project_id text)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select public.is_admin() or exists (
    select 1
    from public.projects
    where id::text = p_project_id
      and user_id = (select auth.uid())
  )
$$;

create function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create schema if not exists private;
revoke all on schema private from public;

create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if not (coalesce(new.raw_app_meta_data, '{}'::jsonb) ? 'role') then
      update auth.users
      set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"client"}'::jsonb
      where id = new.id;
    end if;

    insert into public.profiles (id, email, full_name, company_name, avatar_url)
    values (
      new.id,
      new.email,
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'company_name',
      new.raw_user_meta_data ->> 'avatar_url'
    );
  end if;

  if new.email_confirmed_at is not null and new.invited_at is null
    and exists (select 1 from auth.users where id = new.id and raw_app_meta_data ->> 'role' = 'client') then
    insert into public.projects (user_id, title)
    select new.id, 'O meu site'
    where not exists (select 1 from public.projects where user_id = new.id);
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create trigger on_auth_user_email_confirmed
  after update of email_confirmed_at on auth.users
  for each row
  when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
  execute function private.handle_new_user();

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger projects_set_updated_at before update on public.projects
  for each row execute function public.set_updated_at();
create trigger pages_set_updated_at before update on public.pages
  for each row execute function public.set_updated_at();
create trigger project_hosting_set_updated_at before update on public.project_hosting
  for each row execute function public.set_updated_at();
create trigger menus_set_updated_at before update on public.menus
  for each row execute function public.set_updated_at();
create trigger templates_set_updated_at before update on public.templates
  for each row execute function public.set_updated_at();
create trigger categories_set_updated_at before update on public.categories
  for each row execute function public.set_updated_at();
create trigger posts_set_updated_at before update on public.posts
  for each row execute function public.set_updated_at();
create trigger forms_set_updated_at before update on public.forms
  for each row execute function public.set_updated_at();
create trigger global_sections_set_updated_at before update on public.global_sections
  for each row execute function public.set_updated_at();
create trigger media_set_updated_at before update on public.media
  for each row execute function public.set_updated_at();
create trigger intermediario_credito_data_set_updated_at
  before update on public.intermediario_credito_data
  for each row execute function public.set_updated_at();

create function public.publication_media_manifest(p_project_id uuid)
returns table (
  id uuid,
  project_id uuid,
  user_id uuid,
  name text,
  file_path text,
  url text,
  mime_type text,
  size bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select m.id, m.project_id, m.user_id, m.name, m.file_path, m.url, m.mime_type,
    case
      when o.metadata ->> 'size' ~ '^[0-9]+$' then
        case
          when (o.metadata ->> 'size')::numeric <= 9223372036854775807
            then (o.metadata ->> 'size')::bigint
        end
    end
  from public.media m
  left join storage.objects o
    on o.bucket_id = 'uploads' and o.name = m.file_path
  where m.project_id = p_project_id
$$;

create function public.acquire_publication_lock(
  p_project_id uuid,
  p_lock_id uuid,
  p_ttl_seconds integer default 300
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_acquired boolean;
  v_now timestamptz := clock_timestamp();
begin
  if p_project_id is null or p_lock_id is null then
    raise exception 'project_id and lock_id are required' using errcode = '22023';
  end if;
  if p_ttl_seconds not between 1 and 900 then
    raise exception 'ttl must be between 1 and 900 seconds' using errcode = '22023';
  end if;

  insert into public.publication_locks (project_id, lock_id, acquired_at, expires_at)
  values (p_project_id, p_lock_id, v_now, v_now + make_interval(secs => p_ttl_seconds))
  on conflict (project_id) do update
    set lock_id = excluded.lock_id,
        acquired_at = excluded.acquired_at,
        expires_at = excluded.expires_at
    where public.publication_locks.expires_at <= v_now
       or public.publication_locks.lock_id = excluded.lock_id
  returning true into v_acquired;

  return coalesce(v_acquired, false);
end;
$$;

create function public.release_publication_lock(p_project_id uuid, p_lock_id uuid)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_released boolean;
begin
  if p_project_id is null or p_lock_id is null then
    raise exception 'project_id and lock_id are required' using errcode = '22023';
  end if;

  delete from public.publication_locks
  where project_id = p_project_id and lock_id = p_lock_id
  returning true into v_released;

  return coalesce(v_released, false);
end;
$$;

create function public.consume_form_rate_limit(
  p_form_id uuid,
  p_origin_hash text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_allowed boolean;
  v_now timestamptz := clock_timestamp();
begin
  if p_form_id is null or p_origin_hash is null or length(p_origin_hash) not between 1 and 256 then
    raise exception 'form_id and a valid origin_hash are required' using errcode = '22023';
  end if;
  if p_limit not between 1 and 1000 or p_window_seconds not between 1 and 86400 then
    raise exception 'invalid rate limit window' using errcode = '22023';
  end if;

  insert into public.form_rate_limits (form_id, origin_hash, window_started_at, request_count)
  values (p_form_id, p_origin_hash, v_now, 1)
  on conflict (form_id, origin_hash) do update
    set window_started_at = case
          when public.form_rate_limits.window_started_at <= v_now - make_interval(secs => p_window_seconds)
            then v_now
          else public.form_rate_limits.window_started_at
        end,
        request_count = case
          when public.form_rate_limits.window_started_at <= v_now - make_interval(secs => p_window_seconds)
            then 1
          else public.form_rate_limits.request_count + 1
        end
    where public.form_rate_limits.window_started_at <= v_now - make_interval(secs => p_window_seconds)
       or public.form_rate_limits.request_count < p_limit
  returning true into v_allowed;

  return coalesce(v_allowed, false);
end;
$$;

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.pages enable row level security;
alter table public.project_hosting enable row level security;
alter table public.menus enable row level security;
alter table public.templates enable row level security;
alter table public.categories enable row level security;
alter table public.posts enable row level security;
alter table public.forms enable row level security;
alter table public.submissions enable row level security;
alter table public.global_sections enable row level security;
alter table public.media enable row level security;
alter table public.intermediario_credito_data enable row level security;
alter table public.deployments enable row level security;
alter table public.publication_locks enable row level security;
alter table public.form_rate_limits enable row level security;

create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_admin());
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy projects_select on public.projects for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
create policy projects_insert_admin on public.projects for insert to authenticated
  with check (public.is_admin());
create policy projects_update on public.projects for update to authenticated
  using (user_id = (select auth.uid()) or public.is_admin())
  with check (user_id = (select auth.uid()) or public.is_admin());
create policy projects_delete_admin on public.projects for delete to authenticated
  using (public.is_admin());

create policy project_hosting_select on public.project_hosting for select to authenticated
  using (public.can_access_project(project_id));

create policy pages_all on public.pages for all to authenticated
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));
create policy menus_all on public.menus for all to authenticated
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));
create policy templates_all on public.templates for all to authenticated
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));
create policy categories_all on public.categories for all to authenticated
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));
create policy posts_all on public.posts for all to authenticated
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));
create policy forms_all on public.forms for all to authenticated
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));
create policy submissions_select on public.submissions for select to authenticated
  using (public.can_access_project(project_id));
create policy submissions_update on public.submissions for update to authenticated
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));
create policy global_sections_all on public.global_sections for all to authenticated
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));
create policy media_all on public.media for all to authenticated
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));
create policy intermediario_credito_data_all on public.intermediario_credito_data
  for all to authenticated
  using (user_id = (select auth.uid()) or public.is_admin())
  with check (user_id = (select auth.uid()) or public.is_admin());
create policy deployments_select on public.deployments for select to authenticated
  using (public.can_access_project(project_id));

insert into storage.buckets (id, name, public, file_size_limit)
values ('uploads', 'uploads', false, 5242880)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit;

create policy uploads_select on storage.objects for select to authenticated
  using (
    bucket_id = 'uploads'
    and public.can_access_project_path((storage.foldername(name))[1])
  );
create policy uploads_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'uploads'
    and public.can_access_project_path((storage.foldername(name))[1])
  );
create policy uploads_update on storage.objects for update to authenticated
  using (
    bucket_id = 'uploads'
    and public.can_access_project_path((storage.foldername(name))[1])
  )
  with check (
    bucket_id = 'uploads'
    and public.can_access_project_path((storage.foldername(name))[1])
  );
create policy uploads_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'uploads'
    and public.can_access_project_path((storage.foldername(name))[1])
  );

revoke all on all tables in schema public from anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;

grant select on public.profiles to authenticated;
grant update (full_name, company_name, phone, avatar_url, language_preference)
  on public.profiles to authenticated;
grant select, insert, delete on public.projects to authenticated;
grant update (title, description) on public.projects to authenticated;
grant select, insert, update, delete
  on public.pages, public.menus, public.templates, public.categories, public.posts,
     public.forms, public.global_sections, public.media,
     public.intermediario_credito_data
  to authenticated;
grant select on public.submissions to authenticated;
grant update (viewed_at) on public.submissions to authenticated;
grant select on public.project_hosting, public.deployments to authenticated;
grant select, insert, update, delete on storage.objects to authenticated;

grant all on all tables in schema public to service_role;

revoke all on function public.is_admin() from public;
revoke all on function public.can_access_project(uuid) from public;
revoke all on function public.can_access_project_path(text) from public;
revoke all on function public.set_updated_at() from public;
revoke all on function private.handle_new_user() from public;
revoke all on function public.publication_media_manifest(uuid) from public, anon, authenticated;
revoke all on function public.acquire_publication_lock(uuid, uuid, integer) from public;
revoke all on function public.release_publication_lock(uuid, uuid) from public;
revoke all on function public.consume_form_rate_limit(uuid, text, integer, integer) from public;

grant execute on function public.is_admin(), public.can_access_project(uuid),
  public.can_access_project_path(text)
  to authenticated, service_role;
grant execute on function public.acquire_publication_lock(uuid, uuid, integer),
  public.release_publication_lock(uuid, uuid),
  public.consume_form_rate_limit(uuid, text, integer, integer),
  public.publication_media_manifest(uuid)
  to service_role;
