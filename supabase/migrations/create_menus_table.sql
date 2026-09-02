-- Criação da tabela menus
create table if not exists public.menus (
    id          uuid primary key default gen_random_uuid(),
    project_id  uuid not null references public.projects(id) on delete cascade,
    title       text not null,
    structure   jsonb not null default '[]'::jsonb,
    locations   jsonb not null default '[]'::jsonb,
    created_at  timestamptz not null default now(),
    updated_at  timestamptz not null default now()
);

-- Índice para busca por projeto
create index if not exists menus_project_id_idx on public.menus(project_id);

-- Trigger para atualizar updated_at automaticamente
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

create trigger menus_updated_at
    before update on public.menus
    for each row execute function public.set_updated_at();

-- RLS (Row Level Security)
alter table public.menus enable row level security;

-- Política: usuário só acessa menus dos seus próprios projetos
create policy "Users can manage menus of their projects"
    on public.menus
    for all
    using (
        project_id in (
            select id from public.projects where user_id = auth.uid()
        )
    );
