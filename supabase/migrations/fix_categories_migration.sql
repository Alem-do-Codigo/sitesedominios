-- Migration to fix categories table (add parent_id)
alter table categories add column if not exists parent_id uuid references categories(id);

-- Also ensure brands has logo_url just in case
alter table brands add column if not exists logo_url text;
