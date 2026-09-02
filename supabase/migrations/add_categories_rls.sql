-- RLS policy para tabela categories
-- Permite que usuários gerenciem categorias dos seus próprios projetos

alter table public.categories enable row level security;

create policy "Users can manage categories of their projects"
    on public.categories
    for all
    using (
        project_id in (
            select id from public.projects where user_id = auth.uid()
        )
    )
    with check (
        project_id in (
            select id from public.projects where user_id = auth.uid()
        )
    );
