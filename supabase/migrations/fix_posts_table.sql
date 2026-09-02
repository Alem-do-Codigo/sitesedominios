-- 1. Adiciona colunas faltantes na tabela posts
ALTER TABLE public.posts
    ADD COLUMN IF NOT EXISTS category_id  uuid REFERENCES public.categories(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS slug         text,
    ADD COLUMN IF NOT EXISTS excerpt      text,
    ADD COLUMN IF NOT EXISTS thumbnail_url text,
    ADD COLUMN IF NOT EXISTS content      text,
    ADD COLUMN IF NOT EXISTS status       text NOT NULL DEFAULT 'draft';

-- 2. RLS policy para posts
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage posts of their projects"
    ON public.posts
    FOR ALL
    USING (
        project_id IN (
            SELECT id FROM public.projects WHERE user_id = auth.uid()
        )
    )
    WITH CHECK (
        project_id IN (
            SELECT id FROM public.projects WHERE user_id = auth.uid()
        )
    );
