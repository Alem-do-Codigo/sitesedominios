-- Consolidated, idempotent migration for the store module.
--
-- Why this exists instead of just re-running ecommerce.sql: checking the live project
-- showed only `products` and `categories` actually exist — `brands`, `customers`, `orders`,
-- `order_items`, `product_variations` and `store_settings` were never created (ecommerce.sql
-- appears to have stopped partway through, likely because its bare `create policy` statements
-- aren't idempotent and collided with policies already created for `categories` elsewhere).
-- This migration is safe to run standalone, any number of times: every `create table`/`create
-- index` uses `if not exists`, and every policy is `drop policy if exists` + recreate.
--
-- It also applies the ownership-scoped RLS pattern used everywhere else in this app
-- (`exists (select 1 from projects where id = X.project_id and user_id = auth.uid())`, see
-- fix_menu_rls.sql, blog_migration.sql) instead of ecommerce.sql's original
-- `auth.role() = 'authenticated'` policies, which let ANY logged-in user read/write ANY
-- project's store data — including, critically, Stripe secret keys once those are stored.

create extension if not exists "uuid-ossp";

create table if not exists store_settings (
    id uuid default uuid_generate_v4() primary key,
    project_id uuid references projects(id) on delete cascade not null,
    currency text default 'BRL',
    payment_providers jsonb default '{}',
    shipping_origin_cep text,
    shipping_methods jsonb default '[]',
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    unique(project_id)
);

create table if not exists categories (
    id uuid default uuid_generate_v4() primary key,
    project_id uuid references projects(id) on delete cascade not null,
    name text not null,
    slug text not null,
    parent_id uuid references categories(id),
    image_url text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists brands (
    id uuid default uuid_generate_v4() primary key,
    project_id uuid references projects(id) on delete cascade not null,
    name text not null,
    slug text not null,
    logo_url text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists products (
    id uuid default uuid_generate_v4() primary key,
    project_id uuid references projects(id) on delete cascade not null,
    title text not null,
    slug text not null,
    description text,
    short_description text,
    price numeric(10,2) not null default 0,
    promotional_price numeric(10,2),
    cost_price numeric(10,2),
    sku text,
    barcode text,
    stock_quantity integer default 0,
    track_stock boolean default true,
    weight_kg numeric(10,3),
    dimensions jsonb default '{"height":0, "width":0, "length":0}',
    images text[],
    status text default 'draft',
    featured boolean default false,
    category_id uuid references categories(id),
    brand_id uuid references brands(id),
    seo_title text,
    seo_description text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists product_variations (
    id uuid default uuid_generate_v4() primary key,
    product_id uuid references products(id) on delete cascade not null,
    name text not null,
    options jsonb not null,
    price numeric(10,2),
    promotional_price numeric(10,2),
    sku text,
    stock_quantity integer default 0,
    image_url text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists customers (
    id uuid default uuid_generate_v4() primary key,
    project_id uuid references projects(id) on delete cascade not null,
    full_name text not null,
    email text not null,
    phone text,
    document text,
    addresses jsonb default '[]',
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists orders (
    id uuid default uuid_generate_v4() primary key,
    project_id uuid references projects(id) on delete cascade not null,
    customer_id uuid references customers(id),
    customer_name text,
    customer_email text,
    status text default 'pending',
    payment_status text default 'unpaid',
    fulfillment_status text default 'unfulfilled',
    total numeric(10,2) not null,
    subtotal numeric(10,2) not null,
    shipping_cost numeric(10,2) default 0,
    discount numeric(10,2) default 0,
    payment_method text,
    shipping_method text,
    tracking_code text,
    shipping_address jsonb,
    billing_address jsonb,
    notes text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists order_items (
    id uuid default uuid_generate_v4() primary key,
    order_id uuid references orders(id) on delete cascade not null,
    product_id uuid references products(id),
    variation_id uuid references product_variations(id),
    title text not null,
    sku text,
    quantity integer not null default 1,
    unit_price numeric(10,2) not null,
    total_price numeric(10,2) not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Follow-up columns other product-related migrations expect but that a fresh `products`/
-- `categories` table (or one created by an earlier partial run) might be missing.
alter table products add column if not exists type text default 'physical';
alter table products add column if not exists barcode text;
alter table products add column if not exists price_on_request boolean default false;
-- The `products` table predates this migration (created by an older, more minimal schema)
-- and was missing most of ecommerce.sql's columns entirely — add every one of them here.
alter table products add column if not exists short_description text;
alter table products add column if not exists promotional_price numeric(10,2);
alter table products add column if not exists cost_price numeric(10,2);
alter table products add column if not exists sku text;
alter table products add column if not exists stock_quantity integer default 0;
alter table products add column if not exists track_stock boolean default true;
alter table products add column if not exists weight_kg numeric(10,3);
alter table products add column if not exists dimensions jsonb default '{"height":0, "width":0, "length":0}';
alter table products add column if not exists featured boolean default false;
alter table products add column if not exists brand_id uuid references brands(id);
alter table products add column if not exists seo_title text;
alter table products add column if not exists seo_description text;
alter table products add column if not exists updated_at timestamp with time zone default timezone('utc'::text, now()) not null;
alter table categories add column if not exists slug text;
alter table categories add column if not exists color text not null default '#3b82f6';

alter table store_settings enable row level security;
alter table categories enable row level security;
alter table brands enable row level security;
alter table products enable row level security;
alter table product_variations enable row level security;
alter table customers enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;

-- Drop every policy this migration (or the original ecommerce.sql) might have created, so
-- this file can be re-run safely from any partial state.
drop policy if exists "Public can view active products" on products;
drop policy if exists "Public can view categories" on categories;
drop policy if exists "Public can view brands" on brands;
drop policy if exists "Public can view variations of active products" on product_variations;
drop policy if exists "Public can create customers" on customers;
drop policy if exists "Public can create orders" on orders;
drop policy if exists "Public can create order items" on order_items;
drop policy if exists "Auth users can manage store settings" on store_settings;
drop policy if exists "Auth users can manage categories" on categories;
drop policy if exists "Auth users can manage brands" on brands;
drop policy if exists "Auth users can manage products" on products;
drop policy if exists "Auth users can manage variations" on product_variations;
drop policy if exists "Auth users can manage customers" on customers;
drop policy if exists "Auth users can manage orders" on orders;
drop policy if exists "Auth users can manage order items" on order_items;
drop policy if exists "Owner can select store settings" on store_settings;
drop policy if exists "Owner can insert store settings" on store_settings;
drop policy if exists "Owner can update store settings" on store_settings;
drop policy if exists "Owner can delete store settings" on store_settings;
drop policy if exists "Owner can insert categories" on categories;
drop policy if exists "Owner can update categories" on categories;
drop policy if exists "Owner can delete categories" on categories;
drop policy if exists "Owner can insert brands" on brands;
drop policy if exists "Owner can update brands" on brands;
drop policy if exists "Owner can delete brands" on brands;
drop policy if exists "Owner can select products" on products;
drop policy if exists "Owner can insert products" on products;
drop policy if exists "Owner can update products" on products;
drop policy if exists "Owner can delete products" on products;
drop policy if exists "Owner can select variations" on product_variations;
drop policy if exists "Owner can insert variations" on product_variations;
drop policy if exists "Owner can update variations" on product_variations;
drop policy if exists "Owner can delete variations" on product_variations;
drop policy if exists "Owner can select customers" on customers;
drop policy if exists "Owner can update customers" on customers;
drop policy if exists "Owner can delete customers" on customers;
drop policy if exists "Owner can select orders" on orders;
drop policy if exists "Owner can update orders" on orders;
drop policy if exists "Owner can delete orders" on orders;
drop policy if exists "Owner can select order items" on order_items;
drop policy if exists "Owner can update order items" on order_items;
drop policy if exists "Owner can delete order items" on order_items;

-- Public read (storefront)
create policy "Public can view active products" on products for select using (status = 'active');
create policy "Public can view categories" on categories for select using (true);
create policy "Public can view brands" on brands for select using (true);
create policy "Public can view variations of active products" on product_variations for select using (
    exists (select 1 from products where products.id = product_variations.product_id and products.status = 'active')
);

-- Public writes for guest checkout
create policy "Public can create customers" on customers for insert with check (true);
create policy "Public can create orders" on orders for insert with check (true);
create policy "Public can create order items" on order_items for insert with check (true);

-- store_settings: owner-only, no public policy (holds payment secrets)
create policy "Owner can select store settings" on store_settings for select using (
    exists (select 1 from projects where id = store_settings.project_id and user_id = auth.uid())
);
create policy "Owner can insert store settings" on store_settings for insert with check (
    exists (select 1 from projects where id = store_settings.project_id and user_id = auth.uid())
);
create policy "Owner can update store settings" on store_settings for update using (
    exists (select 1 from projects where id = store_settings.project_id and user_id = auth.uid())
);
create policy "Owner can delete store settings" on store_settings for delete using (
    exists (select 1 from projects where id = store_settings.project_id and user_id = auth.uid())
);

-- categories / brands: public read stays above, owner manages
create policy "Owner can insert categories" on categories for insert with check (
    exists (select 1 from projects where id = categories.project_id and user_id = auth.uid())
);
create policy "Owner can update categories" on categories for update using (
    exists (select 1 from projects where id = categories.project_id and user_id = auth.uid())
);
create policy "Owner can delete categories" on categories for delete using (
    exists (select 1 from projects where id = categories.project_id and user_id = auth.uid())
);
create policy "Owner can insert brands" on brands for insert with check (
    exists (select 1 from projects where id = brands.project_id and user_id = auth.uid())
);
create policy "Owner can update brands" on brands for update using (
    exists (select 1 from projects where id = brands.project_id and user_id = auth.uid())
);
create policy "Owner can delete brands" on brands for delete using (
    exists (select 1 from projects where id = brands.project_id and user_id = auth.uid())
);

-- products: public read of active items stays above, owner can also see/manage drafts & archived
create policy "Owner can select products" on products for select using (
    exists (select 1 from projects where id = products.project_id and user_id = auth.uid())
);
create policy "Owner can insert products" on products for insert with check (
    exists (select 1 from projects where id = products.project_id and user_id = auth.uid())
);
create policy "Owner can update products" on products for update using (
    exists (select 1 from projects where id = products.project_id and user_id = auth.uid())
);
create policy "Owner can delete products" on products for delete using (
    exists (select 1 from projects where id = products.project_id and user_id = auth.uid())
);

-- product_variations: public read of active-product variations stays above, owner manages all
create policy "Owner can select variations" on product_variations for select using (
    exists (
        select 1 from products join projects on projects.id = products.project_id
        where products.id = product_variations.product_id and projects.user_id = auth.uid()
    )
);
create policy "Owner can insert variations" on product_variations for insert with check (
    exists (
        select 1 from products join projects on projects.id = products.project_id
        where products.id = product_variations.product_id and projects.user_id = auth.uid()
    )
);
create policy "Owner can update variations" on product_variations for update using (
    exists (
        select 1 from products join projects on projects.id = products.project_id
        where products.id = product_variations.product_id and projects.user_id = auth.uid()
    )
);
create policy "Owner can delete variations" on product_variations for delete using (
    exists (
        select 1 from products join projects on projects.id = products.project_id
        where products.id = product_variations.product_id and projects.user_id = auth.uid()
    )
);

-- customers / orders: public insert stays above (guest checkout), owner manages
create policy "Owner can select customers" on customers for select using (
    exists (select 1 from projects where id = customers.project_id and user_id = auth.uid())
);
create policy "Owner can update customers" on customers for update using (
    exists (select 1 from projects where id = customers.project_id and user_id = auth.uid())
);
create policy "Owner can delete customers" on customers for delete using (
    exists (select 1 from projects where id = customers.project_id and user_id = auth.uid())
);
create policy "Owner can select orders" on orders for select using (
    exists (select 1 from projects where id = orders.project_id and user_id = auth.uid())
);
create policy "Owner can update orders" on orders for update using (
    exists (select 1 from projects where id = orders.project_id and user_id = auth.uid())
);
create policy "Owner can delete orders" on orders for delete using (
    exists (select 1 from projects where id = orders.project_id and user_id = auth.uid())
);

-- order_items: public insert stays above (guest checkout), owner manages via parent order's project
create policy "Owner can select order items" on order_items for select using (
    exists (
        select 1 from orders join projects on projects.id = orders.project_id
        where orders.id = order_items.order_id and projects.user_id = auth.uid()
    )
);
create policy "Owner can update order items" on order_items for update using (
    exists (
        select 1 from orders join projects on projects.id = orders.project_id
        where orders.id = order_items.order_id and projects.user_id = auth.uid()
    )
);
create policy "Owner can delete order items" on order_items for delete using (
    exists (
        select 1 from orders join projects on projects.id = orders.project_id
        where orders.id = order_items.order_id and projects.user_id = auth.uid()
    )
);

create index if not exists idx_products_project on products(project_id);
create index if not exists idx_products_status on products(status);
create index if not exists idx_variations_product on product_variations(product_id);
create index if not exists idx_orders_project on orders(project_id);
create index if not exists idx_orders_customer on orders(customer_id);
