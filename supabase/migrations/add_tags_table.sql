-- Tags para produtos (relação N:M, um produto pode ter mais de uma tag)

create table if not exists tags (
    id uuid default uuid_generate_v4() primary key,
    project_id uuid references projects(id) on delete cascade not null,
    name text not null,
    slug text not null,
    color text default '#0f172a',
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists product_tags (
    product_id uuid references products(id) on delete cascade not null,
    tag_id uuid references tags(id) on delete cascade not null,
    primary key (product_id, tag_id)
);

alter table tags enable row level security;
alter table product_tags enable row level security;

create policy "Public can view tags" on tags for select using (true);
create policy "Public can view product_tags" on product_tags for select using (true);

create policy "Auth users can manage tags" on tags for all using (auth.role() = 'authenticated');
create policy "Auth users can manage product_tags" on product_tags for all using (auth.role() = 'authenticated');

create index if not exists idx_tags_project on tags(project_id);
create index if not exists idx_product_tags_product on product_tags(product_id);
create index if not exists idx_product_tags_tag on product_tags(tag_id);
