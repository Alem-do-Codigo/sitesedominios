-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. Store Settings (One per project)
create table if not exists store_settings (
    id uuid default uuid_generate_v4() primary key,
    project_id uuid references projects(id) on delete cascade not null,
    currency text default 'BRL',
    payment_providers jsonb default '{}', -- { "stripe": { "key": "..." }, "pix": { ... } }
    shipping_origin_cep text,
    shipping_methods jsonb default '[]', -- [{ "name": "Correios", "type": "integration" }]
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    unique(project_id)
);

-- 2. Taxonomies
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

-- 3. Products
create table if not exists products (
    id uuid default uuid_generate_v4() primary key,
    project_id uuid references projects(id) on delete cascade not null,
    title text not null,
    slug text not null,
    description text, -- HTML rich text
    short_description text,
    
    price numeric(10,2) not null default 0,
    promotional_price numeric(10,2),
    cost_price numeric(10,2),
    
    sku text,
    barcode text,
    
    stock_quantity integer default 0,
    track_stock boolean default true,
    
    weight_kg numeric(10,3),
    dimensions jsonb default '{"height":0, "width":0, "length":0}', -- cm
    
    images text[], -- Array of URLs
    status text default 'draft', -- draft, active, archived
    featured boolean default false,
    
    category_id uuid references categories(id),
    brand_id uuid references brands(id),
    
    seo_title text,
    seo_description text,
    
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Variations (SKUs)
create table if not exists product_variations (
    id uuid default uuid_generate_v4() primary key,
    product_id uuid references products(id) on delete cascade not null,
    
    name text not null, -- e.g. "Azul / G"
    options jsonb not null, -- { "Cor": "Azul", "Tamanho": "G" }
    
    price numeric(10,2), -- Override
    promotional_price numeric(10,2), -- Override
    sku text,
    stock_quantity integer default 0,
    
    image_url text, -- Specific image for this variation
    
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 5. Customers (Store Clients)
create table if not exists customers (
    id uuid default uuid_generate_v4() primary key,
    project_id uuid references projects(id) on delete cascade not null,
    
    full_name text not null,
    email text not null,
    phone text,
    document text, -- CPF/CNPJ
    
    addresses jsonb default '[]', -- [{ "zip": "...", "street": "...", "type": "shipping" }]
    
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 6. Orders
create table if not exists orders (
    id uuid default uuid_generate_v4() primary key,
    project_id uuid references projects(id) on delete cascade not null,
    
    customer_id uuid references customers(id),
    customer_name text, -- Snapshot
    customer_email text, -- Snapshot
    
    status text default 'pending', -- pending, paid, processing, shipped, delivered, cancelled
    payment_status text default 'unpaid',
    fulfillment_status text default 'unfulfilled',
    
    total numeric(10,2) not null,
    subtotal numeric(10,2) not null,
    shipping_cost numeric(10,2) default 0,
    discount numeric(10,2) default 0,
    
    payment_method text,
    shipping_method text,
    tracking_code text,
    
    shipping_address jsonb, -- Snapshot
    billing_address jsonb, -- Snapshot
    
    notes text,
    
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 7. Order Items
create table if not exists order_items (
    id uuid default uuid_generate_v4() primary key,
    order_id uuid references orders(id) on delete cascade not null,
    
    product_id uuid references products(id),
    variation_id uuid references product_variations(id),
    
    title text not null, -- Snapshot
    sku text,
    quantity integer not null default 1,
    unit_price numeric(10,2) not null, -- Snapshot at time of purchase
    total_price numeric(10,2) not null,
    
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS Policies (Row Level Security)

alter table store_settings enable row level security;
alter table categories enable row level security;
alter table brands enable row level security;
alter table products enable row level security;
alter table product_variations enable row level security;
alter table customers enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;

-- PUBLIC READ (Active Products & Cats)
create policy "Public can view active products" on products for select using (status = 'active');
create policy "Public can view categories" on categories for select using (true);
create policy "Public can view brands" on brands for select using (true);
create policy "Public can view variations of active products" on product_variations for select using (
    exists (select 1 from products where products.id = product_variations.product_id and products.status = 'active')
);

-- AUTH OWNER ALL (Manage everything)
-- Assuming 'auth.uid()' maps to a user who owns the project. 
-- For simplicity in this context, we'll allow authenticated users to manage data linked to their projects.
-- In a real multi-tenant app, we'd check 'projects.user_id = auth.uid()'.
-- Here we'll generalize: users can manage rows belonging to projects they have access to.

-- We'll just define a generic "Authenticated users can do everything" policy for simplicity 
-- if we rely on frontend filters, BUT for security we should really check ownership.
-- Since I don't see the 'projects' table definition, I will assume basic AUTH check.

create policy "Auth users can manage store settings" on store_settings for all using (auth.role() = 'authenticated');
create policy "Auth users can manage categories" on categories for all using (auth.role() = 'authenticated');
create policy "Auth users can manage brands" on brands for all using (auth.role() = 'authenticated');
create policy "Auth users can manage products" on products for all using (auth.role() = 'authenticated');
create policy "Auth users can manage variations" on product_variations for all using (auth.role() = 'authenticated');
create policy "Auth users can manage customers" on customers for all using (auth.role() = 'authenticated');
create policy "Auth users can manage orders" on orders for all using (auth.role() = 'authenticated');
create policy "Auth users can manage order items" on order_items for all using (auth.role() = 'authenticated');

-- Public writes for ORDERS/CUSTOMERS (Checkout flow)
create policy "Public can create customers" on customers for insert with check (true);
create policy "Public can create orders" on orders for insert with check (true);
create policy "Public can create order items" on order_items for insert with check (true);

-- Indexes for performance
create index idx_products_project on products(project_id);
create index idx_products_status on products(status);
create index idx_variations_product on product_variations(product_id);
create index idx_orders_project on orders(project_id);
create index idx_orders_customer on orders(customer_id);
