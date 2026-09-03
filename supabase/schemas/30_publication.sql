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
