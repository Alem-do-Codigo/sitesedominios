-- Cor dos links usada nos Textos Legais (Política de Privacidade / Termos de
-- Uso / Texto Personalizável), aplicada onde esses textos são exibidos no
-- site publicado (ex: popup de Política/Termos do Formulário de Contato).
alter table projects add column if not exists legal_link_color text;
