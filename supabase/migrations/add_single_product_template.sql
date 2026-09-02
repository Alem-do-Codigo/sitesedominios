-- Allows creating a "single_product" template (Modelo de Produto), the product-page
-- equivalent of the existing "single_post" blog template — see TemplateManager.jsx.
-- Recreated with every known type currently in use (including 'popup', which was
-- added directly in Supabase outside of any tracked migration) so this stays accurate.
alter table templates drop constraint if exists templates_type_check;
alter table templates add constraint templates_type_check
  check (type in ('header', 'footer', 'section', 'single_post', 'popup', 'single_product'));
