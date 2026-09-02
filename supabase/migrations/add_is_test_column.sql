-- Adiciona a coluna is_test na tabela projects para marcar projetos de teste
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS is_test BOOLEAN DEFAULT false;
