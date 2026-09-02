-- Enable UUID extension if not enabled
create extension if not exists "uuid-ossp";

-- Table: Forms
create table if not exists public.forms (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null default 'Untitled Form',
  description text,
  schema jsonb default '[]'::jsonb, -- Array of field objects
  settings jsonb default '{}'::jsonb, -- Configuration like layout, redirect, etc.
  is_published boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Table: Submissions
create table if not exists public.submissions (
  id uuid default uuid_generate_v4() primary key,
  form_id uuid references public.forms(id) on delete cascade not null,
  data jsonb default '{}'::jsonb, -- Key-value pairs of answers
  viewed_at timestamp with time zone, -- Backend analytics: when admin viewed this
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS Policies for Forms
alter table public.forms enable row level security;

-- Policy: Users can only see/edit their own forms
create policy "Users can CRUD their own forms"
  on public.forms
  for all
  using (auth.uid() = user_id);

-- Policy: Public/Anyone can read PUBLISHED forms (needed for the widget renderer)
create policy "Anyone can read published forms"
  on public.forms
  for select
  using (is_published = true);

-- RLS Policies for Submissions
alter table public.submissions enable row level security;

-- Policy: Form Owners can view submissions for their forms
create policy "Owners can view submissions"
  on public.submissions
  for select
  using (
    exists (
      select 1 from public.forms
      where forms.id = submissions.form_id
      and forms.user_id = auth.uid()
    )
  );

-- Policy: Anyone can INSERT submission (Public Form Submission)
create policy "Anyone can insert submissions"
  on public.submissions
  for insert
  with check (true);

-- Indexes for performance
create index if not exists idx_forms_user_id on public.forms(user_id);
create index if not exists idx_submissions_form_id on public.submissions(form_id);
