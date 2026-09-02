-- Adiciona a foreign key entre posts.category_id e categories.id
-- Necessário para que o Supabase reconheça o relacionamento no schema cache

ALTER TABLE public.posts
    ADD CONSTRAINT IF NOT EXISTS posts_category_id_fkey
    FOREIGN KEY (category_id)
    REFERENCES public.categories(id)
    ON DELETE SET NULL;
