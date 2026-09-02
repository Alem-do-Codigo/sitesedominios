-- Lets a store restrict delivery to one or more CEP (postal code) ranges — checked
-- live from the published site's header (see SettingsPanel.jsx / componentRenderers.js),
-- not baked in at publish time, so editing the ranges doesn't require republishing.
alter table store_settings add column if not exists delivery_cep_ranges jsonb default '[]'::jsonb;
