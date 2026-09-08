alter table public.projects
  add column site_settings jsonb not null default '{}'::jsonb
    check (jsonb_typeof(site_settings) = 'object' and pg_column_size(site_settings) <= 524288);

grant update (site_settings) on public.projects to authenticated;
