begin;

create or replace function public.portal_register()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  metadata jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  school_id uuid;
  student_role_id uuid;
begin
  if metadata ->> 'portal_student' <> 'true' then
    return new;
  end;

  if coalesce(metadata ->> 'school_name', '') = ''
     or coalesce(metadata ->> 'student_name', '') = ''
     or coalesce(metadata ->> 'section', '') = ''
     or coalesce(metadata ->> 'class', '') not in ('8', '9', '10') then
    raise exception 'Invalid student registration metadata';
  end if;

  insert into public.portal_schools(name)
  values (btrim(metadata ->> 'school_name'))
  on conflict (name) do update set name = excluded.name
  returning id into school_id;

  insert into public.portal_students(
    user_id,
    school_id,
    student_name,
    class,
    section,
    email,
    status
  )
  values (
    new.id,
    school_id,
    btrim(metadata ->> 'student_name'),
    (metadata ->> 'class')::integer,
    btrim(metadata ->> 'section'),
    new.email,
    'pending'
  )
  on conflict (user_id) do update
    set school_id = excluded.school_id,
        student_name = excluded.student_name,
        class = excluded.class,
        section = excluded.section,
        email = excluded.email;

  insert into public.roles(name)
  values ('student')
  on conflict (name) do nothing;

  select id into student_role_id
  from public.roles
  where name = 'student';

  insert into public.user_roles(user_id, role_id, active)
  values (new.id, student_role_id, true)
  on conflict (user_id, role_id) do update set active = true;

  insert into public.profiles(id, full_name)
  values (
    new.id,
    nullif(btrim(metadata ->> 'student_name'), '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function public.portal_register()
  from public, anon, authenticated;

drop trigger if exists portal_registration on auth.users;
create trigger portal_registration
after insert on auth.users
for each row execute function public.portal_register();

insert into public.roles(name)
values ('student')
on conflict (name) do nothing;

do $$
declare
  account record;
  school_id uuid;
  student_role_id uuid;
begin
  select id into student_role_id
  from public.roles
  where name = 'student';

  for account in
    select u.id, u.email, u.raw_user_meta_data
    from auth.users u
    where coalesce(u.raw_user_meta_data ->> 'portal_student', 'false') = 'true'
  loop
    if coalesce(account.raw_user_meta_data ->> 'school_name', '') <> ''
       and coalesce(account.raw_user_meta_data ->> 'student_name', '') <> ''
       and coalesce(account.raw_user_meta_data ->> 'section', '') <> ''
       and coalesce(account.raw_user_meta_data ->> 'class', '') in ('8', '9', '10') then
      insert into public.portal_schools(name)
      values (btrim(account.raw_user_meta_data ->> 'school_name'))
      on conflict (name) do update set name = excluded.name
      returning id into school_id;

      insert into public.portal_students(
        user_id, school_id, student_name, class, section, email, status
      )
      values (
        account.id,
        school_id,
        btrim(account.raw_user_meta_data ->> 'student_name'),
        (account.raw_user_meta_data ->> 'class')::integer,
        btrim(account.raw_user_meta_data ->> 'section'),
        account.email,
        'pending'
      )
      on conflict (user_id) do update
        set email = excluded.email,
            student_name = excluded.student_name,
            class = excluded.class,
            section = excluded.section;

      insert into public.profiles(id, full_name)
      values (
        account.id,
        nullif(btrim(account.raw_user_meta_data ->> 'student_name'), '')
      )
      on conflict (id) do nothing;

      insert into public.user_roles(user_id, role_id, active)
      values (account.id, student_role_id, true)
      on conflict (user_id, role_id) do update set active = true;
    end if;
  end loop;
end;
$$;

commit;
