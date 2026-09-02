-- Adds a per-store operating mode: 'vitrine' (marketplace redirect links, no cart) or
-- 'loja' (real cart/checkout with Pix/Stripe). Previously this was implicitly derived from
-- whether Pix/Stripe were enabled, which made a product's form show both marketplace-link
-- fields and price/stock fields at once — confusing. Now it's an explicit per-store choice.

alter table store_settings add column if not exists store_mode text default 'vitrine';

-- Backfill: stores that already had Pix or Stripe enabled were clearly already operating as
-- a real store — leaving them on the 'vitrine' default would silently turn off their cart.
-- Stores that were never configured stay on the 'vitrine' default.
update store_settings
set store_mode = 'loja'
where store_mode = 'vitrine'
  and (
    (payment_providers->'pix'->>'enabled')::boolean = true
    or (payment_providers->'stripe'->>'enabled')::boolean = true
  );
