begin;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if not (coalesce(new.raw_app_meta_data, '{}'::jsonb) ? 'role') then
      update auth.users
      set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"client"}'::jsonb
      where id = new.id;
    end if;

    insert into public.profiles (id, email, full_name, company_name, avatar_url)
    values (
      new.id,
      new.email,
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'company_name',
      new.raw_user_meta_data ->> 'avatar_url'
    );
  end if;

  if new.email_confirmed_at is not null and new.invited_at is null
    and exists (select 1 from auth.users where id = new.id and raw_app_meta_data ->> 'role' = 'client') then
    insert into public.projects (user_id, title)
    select new.id, 'O meu site'
    where not exists (select 1 from public.projects where user_id = new.id);
  end if;
  return new;
end;
$$;

create or replace trigger on_auth_user_email_confirmed
  after update of email_confirmed_at on auth.users
  for each row
  when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
  execute function private.handle_new_user();

-- Repair only confirmed public clients with no project. Invitations keep their own flow.
-- Serialize this one-off backfill with project creation to avoid concurrent duplicates.
lock table public.projects in share row exclusive mode;
insert into public.projects (user_id, title)
select u.id, 'O meu site'
from auth.users u
where u.email_confirmed_at is not null
  and u.invited_at is null
  and u.raw_app_meta_data ->> 'role' = 'client'
  and not exists (select 1 from public.projects p where p.user_id = u.id);

commit;
