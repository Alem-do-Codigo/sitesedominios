begin;

create extension if not exists pgtap with schema extensions;
select plan(10);

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data)
values ('00000000-0000-0000-0000-000000000101', 'signup-project@example.test', '{"full_name":"Signup Test","role":"admin"}', '{}');

select is_empty(
  $$select id from public.projects where user_id = '00000000-0000-0000-0000-000000000101'$$,
  'public signup waits for email confirmation before creating a project'
);

update auth.users set email_confirmed_at = now() where id = '00000000-0000-0000-0000-000000000101';
select results_eq(
  $$select title from public.projects where user_id = '00000000-0000-0000-0000-000000000101'$$,
  array['O meu site'::text],
  'email confirmation creates the first project for its owner'
);
select results_eq(
  $$select full_name from public.profiles where id = '00000000-0000-0000-0000-000000000101'$$,
  array['Signup Test'::text],
  'confirmation preserves the profile created during signup'
);
update auth.users set email_confirmed_at = now() + interval '1 second' where id = '00000000-0000-0000-0000-000000000101';
select is(
  (select count(*) from public.projects where user_id = '00000000-0000-0000-0000-000000000101'),
  1::bigint,
  'repeated confirmation does not duplicate the initial project'
);

-- Auth records invited_at after inserting the user; admin-invite creates the named project.
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000102', 'invited-project@example.test');
update auth.users set invited_at = now() where id = '00000000-0000-0000-0000-000000000102';
select is_empty(
  $$select id from public.projects where user_id = '00000000-0000-0000-0000-000000000102'$$,
  'invitation does not create a project before the administrative flow'
);
insert into public.projects (user_id, title) values ('00000000-0000-0000-0000-000000000102', 'Invited site');
update auth.users set email_confirmed_at = now() where id = '00000000-0000-0000-0000-000000000102';
select results_eq(
  $$select title from public.projects where user_id = '00000000-0000-0000-0000-000000000102'$$,
  array['Invited site'::text],
  'confirming an invitation preserves its single named project'
);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000103', 'existing-project@example.test');
insert into public.projects (user_id, title) values ('00000000-0000-0000-0000-000000000103', 'Existing site');
update auth.users set email_confirmed_at = now() where id = '00000000-0000-0000-0000-000000000103';
select results_eq(
  $$select title from public.projects where user_id = '00000000-0000-0000-0000-000000000103'$$,
  array['Existing site'::text],
  'a public account with an existing project does not get a duplicate'
);

insert into auth.users (id, email, raw_app_meta_data, email_confirmed_at) values
  ('00000000-0000-0000-0000-000000000104', 'admin-project@example.test', '{"role":"admin"}', now()),
  ('00000000-0000-0000-0000-000000000105', 'protected-project@example.test', '{"role":"protected"}', now()),
  ('00000000-0000-0000-0000-000000000106', 'confirmed-project@example.test', '{}', now());
select is_empty(
  $$select id from public.projects where user_id in ('00000000-0000-0000-0000-000000000104', '00000000-0000-0000-0000-000000000105')$$,
  'administrators and protected accounts do not receive automatic projects'
);
select results_eq(
  $$select title from public.projects where user_id = '00000000-0000-0000-0000-000000000106'$$,
  array['O meu site'::text],
  'an already-confirmed client also receives exactly one initial project'
);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000101","role":"authenticated","app_metadata":{"role":"client"}}', true);
select results_eq(
  'select user_id from public.projects',
  array['00000000-0000-0000-0000-000000000101'::uuid],
  'the new client sees its initial project but no other accounts projects'
);

select * from finish();
rollback;
