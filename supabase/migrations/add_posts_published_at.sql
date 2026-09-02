-- Adiciona coluna de data de publicação na tabela posts
ALTER TABLE public.posts
    ADD COLUMN IF NOT EXISTS published_at timestamptz;
