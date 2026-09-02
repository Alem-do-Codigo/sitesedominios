-- Aviso de cookies (LGPD) + campos de texto legal (Política de Privacidade, Termos de Uso, Personalizável)
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS cookie_consent JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS privacy_policy_content TEXT;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS terms_of_use_content TEXT;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS custom_legal_title VARCHAR(255);
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS custom_legal_content TEXT;
