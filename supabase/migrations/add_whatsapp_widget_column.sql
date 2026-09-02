-- Botão flutuante de atendimento via WhatsApp
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS whatsapp_widget JSONB DEFAULT '{}'::jsonb;
