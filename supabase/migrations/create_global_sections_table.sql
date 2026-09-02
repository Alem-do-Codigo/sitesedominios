-- Seções Globais: uma seção salva do editor (SectionBuilder) que fica disponível
-- para ser adicionada em qualquer página do mesmo projeto. Guarda uma cópia
-- independente de "data"/"style" no momento em que foi salva — editar a seção
-- original ou uma cópia já inserida numa página não afeta este registro, nem o
-- contrário (mesmo comportamento de "Clonar", só que persistido entre páginas).
create table if not exists public.global_sections (
    id          uuid primary key default gen_random_uuid(),
    project_id  uuid not null references public.projects(id) on delete cascade,
    name        text not null,
    type        text not null,
    data        jsonb not null default '{}'::jsonb,
    style       jsonb not null default '{}'::jsonb,
    created_at  timestamptz not null default now(),
    updated_at  timestamptz not null default now()
);

create index if not exists global_sections_project_id_idx on public.global_sections(project_id);

create trigger global_sections_updated_at
    before update on public.global_sections
    for each row execute function public.set_updated_at();

-- RLS (Row Level Security)
alter table public.global_sections enable row level security;

grant all on table public.global_sections to postgres;
grant all on table public.global_sections to authenticated;
grant all on table public.global_sections to service_role;

create policy "Users can select own global sections" on public.global_sections
    for select using (
        exists (select 1 from public.projects where id = global_sections.project_id and user_id = auth.uid())
    );

create policy "Users can insert own global sections" on public.global_sections
    for insert with check (
        exists (select 1 from public.projects where id = global_sections.project_id and user_id = auth.uid())
    );

create policy "Users can update own global sections" on public.global_sections
    for update using (
        exists (select 1 from public.projects where id = global_sections.project_id and user_id = auth.uid())
    );

create policy "Users can delete own global sections" on public.global_sections
    for delete using (
        exists (select 1 from public.projects where id = global_sections.project_id and user_id = auth.uid())
    );
