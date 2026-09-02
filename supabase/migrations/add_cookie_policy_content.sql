-- Conteúdo da Política de Cookies, editado em Configurações > Textos Legais
-- (mesmo padrão de privacy_policy_content / terms_of_use_content).
alter table projects add column if not exists cookie_policy_content text;
