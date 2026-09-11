begin;

create extension if not exists pgtap with schema extensions;

select plan(36);

select results_eq(
  $$select public, file_size_limit from storage.buckets where id = 'uploads'$$,
  $$values (false, 26214400::bigint)$$,
  'migrations provision the private uploads bucket with the 25 MiB limit'
);

select results_eq(
  $$select schedule, active from cron.job where jobname = 'publish-scheduled-every-minute'$$,
  $$values ('* * * * *'::text, true)$$,
  'migrations keep scheduled publication active every minute'
);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data)
values
  ('00000000-0000-0000-0000-000000000001', 'owner-a@example.test', '{}', '{}'),
  ('00000000-0000-0000-0000-000000000002', 'owner-b@example.test', '{}', '{}'),
  ('00000000-0000-0000-0000-000000000003', 'admin@example.test', '{}', '{"role":"admin"}'),
  ('00000000-0000-0000-0000-000000000004', 'self-signup@example.test', '{"role":"admin"}', '{}'),
  ('00000000-0000-0000-0000-000000000005', 'protected@example.test', '{}', '{"role":"protected"}');

select is(
  (select raw_app_meta_data ->> 'role' from auth.users where id = '00000000-0000-0000-0000-000000000004'),
  'client',
  'user-controlled metadata cannot promote a new account and the server assigns client'
);

select results_eq(
  $$select raw_app_meta_data ->> 'role' from auth.users where id in ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000005') order by id$$,
  array['admin'::text, 'protected'::text],
  'explicit server-controlled roles are preserved'
);

insert into public.projects (id, user_id, title)
values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'Project A'),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000002', 'Project B');

insert into public.pages (project_id, title, slug)
values
  ('10000000-0000-0000-0000-000000000001', 'Page A', 'index'),
  ('10000000-0000-0000-0000-000000000002', 'Page B', 'index');

insert into public.project_hosting (project_id, cloudflare_project_name)
values
  ('10000000-0000-0000-0000-000000000001', 'project-a'),
  ('10000000-0000-0000-0000-000000000002', 'project-b');

insert into public.forms (id, project_id, title, is_published)
values
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Contact A', true),
  ('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', 'Contact B', true);

insert into public.submissions (project_id, form_id, data)
values
  ('10000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', '{"source":"A"}'),
  ('10000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000002', '{"source":"B"}');

insert into public.deployments (project_id, content_hash, trigger, status)
values
  ('10000000-0000-0000-0000-000000000001', 'hash-a', 'manual', 'success'),
  ('10000000-0000-0000-0000-000000000002', 'hash-b', 'manual', 'success');

insert into public.media (id, project_id, user_id, name, file_path, mime_type, size)
values (
  '40000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000001',
  'owned.jpg',
  '10000000-0000-0000-0000-000000000001/site/owned.jpg',
  'image/jpeg',
  1
);

insert into storage.objects (bucket_id, name, metadata)
values (
  'uploads',
  '10000000-0000-0000-0000-000000000001/site/owned.jpg',
  '{"size":4321}'
);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated","app_metadata":{}}',
  true
);

select results_eq(
  'select title from public.projects order by title',
  array['Project A'::text],
  'a client sees only owned projects'
);

select results_eq(
  'select title from public.pages order by title',
  array['Page A'::text],
  'a client sees only content from owned projects'
);

select results_eq(
  $$select data ->> 'source' from public.submissions order by created_at$$,
  array['A'::text],
  'a client sees only submissions from owned projects'
);

select results_eq(
  'select content_hash from public.deployments order by content_hash',
  array['hash-a'::text],
  'a client sees only deployments from owned projects'
);

select results_eq(
  'select cloudflare_project_name from public.project_hosting',
  array['project-a'::text],
  'a client sees only owned hosting configuration'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated","user_metadata":{"role":"admin"},"app_metadata":{}}',
  true
);
select results_eq(
  'select title from public.projects order by title',
  array['Project A'::text],
  'user_metadata cannot promote a client to admin'
);

select results_eq(
  $$update public.profiles set full_name = 'Owner A' where id = '00000000-0000-0000-0000-000000000001' returning id$$,
  array['00000000-0000-0000-0000-000000000001'::uuid],
  'a client can update the owned profile'
);

select lives_ok(
  $$update public.pages set title = 'Owned page' where project_id = '10000000-0000-0000-0000-000000000001'$$,
  'a client can update owned content'
);

select is_empty(
  $$update public.pages set title = 'Stolen page' where project_id = '10000000-0000-0000-0000-000000000002' returning id$$,
  'a client cannot update another client content'
);

select throws_ok(
  $$insert into public.projects (user_id, title) values ('00000000-0000-0000-0000-000000000001', 'Forbidden')$$,
  '42501',
  null,
  'a client cannot create projects'
);

select throws_ok(
  $$update public.projects set user_id = '00000000-0000-0000-0000-000000000002' where id = '10000000-0000-0000-0000-000000000001'$$,
  '42501',
  null,
  'a client cannot transfer project ownership'
);

select throws_ok(
  $$update public.projects set is_published = true where id = '10000000-0000-0000-0000-000000000001'$$,
  '42501',
  null,
  'a client cannot forge publication state'
);

select throws_ok(
  $$update public.submissions set data = '{"changed":true}' where project_id = '10000000-0000-0000-0000-000000000001'$$,
  '42501',
  null,
  'a client cannot alter submission payloads'
);

select is_empty(
  $$delete from public.projects where id = '10000000-0000-0000-0000-000000000001' returning id$$,
  'a client cannot delete projects'
);

select throws_ok(
  $$update public.project_hosting set status = 'active'$$,
  '42501',
  null,
  'hosting configuration is immutable to clients'
);

select throws_ok(
  $$select public.acquire_publication_lock('10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 60)$$,
  '42501',
  null,
  'publication lock RPC is not executable by clients'
);

select throws_ok(
  $$select * from public.publication_media_manifest('10000000-0000-0000-0000-000000000001')$$,
  '42501',
  null,
  'publication media manifest RPC is not executable by clients'
);

select lives_ok(
  $$insert into storage.objects (bucket_id, name) values ('uploads', '10000000-0000-0000-0000-000000000001/site/file.txt')$$,
  'a client can upload inside an owned project prefix'
);

select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('uploads', '10000000-0000-0000-0000-000000000002/site/file.txt')$$,
  '42501',
  null,
  'a client cannot upload inside another project prefix'
);

select throws_ok(
  $$insert into public.media (project_id, name, file_path, size) values ('10000000-0000-0000-0000-000000000001', 'foreign.jpg', '10000000-0000-0000-0000-000000000002/site/foreign.jpg', 1)$$,
  '23514',
  null,
  'media metadata cannot reference another project prefix'
);

select throws_ok(
  $$update public.media set file_path = '10000000-0000-0000-0000-000000000002/site/foreign.jpg' where id = '40000000-0000-0000-0000-000000000001'$$,
  '23514',
  null,
  'media metadata cannot be moved to another project prefix'
);

select throws_ok(
  $$update public.media set file_path = '10000000-0000-0000-0000-000000000001/site/../foreign.jpg' where id = '40000000-0000-0000-0000-000000000001'$$,
  '23514',
  null,
  'media metadata rejects parent path segments'
);

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select throws_ok(
  $$insert into public.submissions (project_id, form_id, data) values ('10000000-0000-0000-0000-000000000001', gen_random_uuid(), '{}')$$,
  '42501',
  null,
  'anonymous users cannot write submissions directly'
);

select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('uploads', '10000000-0000-0000-0000-000000000001/file.txt')$$,
  '42501',
  null,
  'anonymous users cannot upload directly'
);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-000000000003","role":"authenticated","app_metadata":{"role":"admin"}}',
  true
);

select results_eq(
  'select title from public.projects order by title',
  array['Project A'::text, 'Project B'::text],
  'admin access comes from app_metadata.role'
);

select is_empty(
  $$update public.profiles set full_name = 'Forbidden direct edit' where id = '00000000-0000-0000-0000-000000000001' returning id$$,
  'an admin cannot update another profile directly with a stale JWT role'
);

set local role service_role;
select results_eq(
  $$select size from public.publication_media_manifest('10000000-0000-0000-0000-000000000001')$$,
  array[4321::bigint],
  'publication media manifest trusts the stored object size'
);
select ok(
  public.acquire_publication_lock(
    '10000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000001',
    60
  ),
  'backend acquires a publication lock atomically'
);
select is(
  public.acquire_publication_lock(
    '10000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000002',
    60
  ),
  false,
  'a competing publication lock is rejected'
);
select ok(
  public.release_publication_lock(
    '10000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000001'
  ),
  'only the matching publication lock is released'
);
select ok(
  public.consume_form_rate_limit(
    '30000000-0000-0000-0000-000000000001',
    'origin-hash',
    1,
    60
  ),
  'the first request inside a rate-limit window is accepted'
);
select is(
  public.consume_form_rate_limit(
    '30000000-0000-0000-0000-000000000001',
    'origin-hash',
    1,
    60
  ),
  false,
  'requests over the rate limit are rejected'
);

select * from finish();
rollback;
