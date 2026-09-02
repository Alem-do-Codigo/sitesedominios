-- Adicionar campos do Stripe na tabela profiles
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT,
ADD COLUMN IF NOT EXISTS plan_status TEXT DEFAULT 'inactive',
ADD COLUMN IF NOT EXISTS plan_name TEXT DEFAULT 'Plano Inicial';

-- Atualizar perfis existentes para terem o status inativo
UPDATE public.profiles
SET plan_status = 'inactive'
WHERE plan_status IS NULL;
