-- Adiciona colunas faltantes na tabela categories

ALTER TABLE public.categories
    ADD COLUMN IF NOT EXISTS slug  text,
    ADD COLUMN IF NOT EXISTS color text NOT NULL DEFAULT '#3b82f6';
