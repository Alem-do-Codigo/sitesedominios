-- Adiciona a coluna plan_status na tabela profiles para gerenciar a liberação de acesso
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS plan_status TEXT DEFAULT 'inactive';

-- (Opcional) Caso queira liberar automaticamente todos os usuários existentes:
-- UPDATE public.profiles SET plan_status = 'active';
