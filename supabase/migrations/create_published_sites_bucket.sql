-- STORAGE BUCKET: published-sites
-- Persistent mirror of the static files written to public_html/clientes/<domain>
-- on the Hostinger server. Survives redeploys/reinstalls of the blokix.com.br app,
-- since that server filesystem is not backed by anything durable.
insert into storage.buckets (id, name, public)
values ('published-sites', 'published-sites', true)
on conflict (id) do nothing;

create policy "Public read access to published sites" on storage.objects
  for select using ( bucket_id = 'published-sites' );

create policy "Authenticated users can upload published sites" on storage.objects
  for insert with check ( bucket_id = 'published-sites' and auth.role() = 'authenticated' );

create policy "Authenticated users can update published sites" on storage.objects
  for update using ( bucket_id = 'published-sites' and auth.role() = 'authenticated' );

create policy "Authenticated users can delete published sites" on storage.objects
  for delete using ( bucket_id = 'published-sites' and auth.role() = 'authenticated' );
