begin;

create extension if not exists pgtap with schema extensions;

select plan(10);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data)
values
  ('00000000-0000-0000-0000-000000000201', 'settings-a@example.test', '{}', '{}'),
  ('00000000-0000-0000-0000-000000000202', 'settings-b@example.test', '{}', '{}'),
  ('00000000-0000-0000-0000-000000000203', 'settings-admin@example.test', '{}', '{"role":"admin"}');

insert into public.projects (id, user_id, title)
values
  ('10000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000201', 'Settings A'),
  ('10000000-0000-0000-0000-000000000202', '00000000-0000-0000-0000-000000000202', 'Settings B');

select is(
  (select site_settings from public.projects where id = '10000000-0000-0000-0000-000000000201'),
  '{}'::jsonb,
  'new projects have empty object settings'
);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-000000000201","role":"authenticated","app_metadata":{}}',
  true
);

select results_eq(
  $$update public.projects set site_settings = '{"primaryFont":"Roboto"}' where id = '10000000-0000-0000-0000-000000000201' returning site_settings ->> 'primaryFont'$$,
  array['Roboto'::text],
  'an owner can update settings on the owned project'
);

select is_empty(
  $$update public.projects set site_settings = '{"primaryFont":"Inter"}' where id = '10000000-0000-0000-0000-000000000202' returning id$$,
  'an owner cannot update another project settings'
);

select is_empty(
  $$update public.projects set site_settings = '{"primaryFont":"Inter"}' where id = '10000000-0000-0000-0000-000000000201' and updated_at = '2000-01-01T00:00:00Z' returning id$$,
  'a stale settings version cannot overwrite the owned project'
);

select throws_ok(
  $$update public.projects set site_settings = '[]' where id = '10000000-0000-0000-0000-000000000201'$$,
  '23514',
  null,
  'settings must be a JSON object'
);

select throws_ok(
  $$update public.projects set user_id = '00000000-0000-0000-0000-000000000202' where id = '10000000-0000-0000-0000-000000000201'$$,
  '42501',
  null,
  'settings access does not allow ownership forgery'
);

select throws_ok(
  $$update public.projects set is_published = true where id = '10000000-0000-0000-0000-000000000201'$$,
  '42501',
  null,
  'settings access does not allow publication forgery'
);

select throws_ok(
  $$update public.projects set updated_at = now() where id = '10000000-0000-0000-0000-000000000201'$$,
  '42501',
  null,
  'clients cannot forge the settings version'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-000000000203","role":"authenticated","app_metadata":{"role":"admin"}}',
  true
);

select results_eq(
  $$update public.projects set site_settings = '{"primaryFont":"Lora"}' where id = '10000000-0000-0000-0000-000000000202' returning site_settings ->> 'primaryFont'$$,
  array['Lora'::text],
  'an admin can update project settings'
);

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select throws_ok(
  $$update public.projects set site_settings = '{}' where id = '10000000-0000-0000-0000-000000000201'$$,
  '42501',
  null,
  'anonymous users cannot update project settings'
);

select * from finish();
rollback;
