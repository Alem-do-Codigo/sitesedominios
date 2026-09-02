-- Adds password-based accounts for storefront customers (shoppers), separate from the
-- platform's own auth.users/profiles (which represents store OWNERS — see fix_store_rls.sql's
-- policies, where auth.uid() means "the merchant", not "the shopper"). Login/register/session
-- go through new server endpoints (server/index.js) using the service-role client, so the
-- browser never reads or writes password_hash directly — no RLS change needed here.

alter table customers add column if not exists password_hash text;

-- Case-insensitive: prevents "a@b.com" and "A@B.com" from registering as two accounts.
create unique index if not exists idx_customers_project_email on customers(project_id, lower(email));
