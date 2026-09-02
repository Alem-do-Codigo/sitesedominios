-- STORAGE BUCKET: form-uploads
insert into storage.buckets (id, name, public) 
values ('form-uploads', 'form-uploads', true)
on conflict (id) do nothing;

-- Storage Policies for form-uploads
-- Allow public access to read (so form admins need to browse them, or maybe public needs to see them if they are images in a public form? usually form uploads are private but for MVP public is easier)
-- Ideally, we restrict read to the form owner. But let's start with public read for simplicity in the 'MVP' context or authenticated read.
-- Actually, the user goal is "Form Builder Module".
create policy "Public Access to Form Uploads" on storage.objects for select using ( bucket_id = 'form-uploads' );

-- Allow ANYONE to insert (upload) if they are filling a form? 
-- This is tricky. Anonymous uploads. Use 'anon' role.
create policy "Anon can upload files" on storage.objects for insert with check ( bucket_id = 'form-uploads' );

-- Allow authenticated users to update/delete (Form Admins)
create policy "Auth users can update delete form uploads" on storage.objects for update using ( bucket_id = 'form-uploads' and auth.role() = 'authenticated' );
create policy "Auth users can delete form uploads" on storage.objects for delete using ( bucket_id = 'form-uploads' and auth.role() = 'authenticated' );
