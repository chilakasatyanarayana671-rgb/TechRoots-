-- One-time, owner-only provisioning for an existing, email-confirmed Auth user.
-- Replace all three values; this script never creates Auth users or passwords.
begin;
set local search_path = pg_catalog, public;
select pg_catalog.pg_advisory_xact_lock(731904221);

do $configure_super_admin$
declare
  verified_auth_user_id uuid := '00000000-0000-0000-0000-000000000000';
  verified_email text := 'REPLACE_WITH_CONFIRMED_AUTH_EMAIL';
  verified_full_name text := 'REPLACE_WITH_ACCOUNT_HOLDER_NAME';
  actual_email text;
  email_confirmed_at timestamptz;
  user_roles_owner name;
  super_admin_role_id uuid;
begin
  if verified_auth_user_id = '00000000-0000-0000-0000-000000000000'
    or verified_email = 'REPLACE_WITH_CONFIRMED_AUTH_EMAIL'
    or nullif(pg_catalog.btrim(verified_full_name), '') is null
    or verified_full_name = 'REPLACE_WITH_ACCOUNT_HOLDER_NAME'
  then
    raise exception 'Replace the Auth UUID, confirmed email, and account-holder name before running this script.';
  end if;

  select pg_catalog.pg_get_userbyid(c.relowner)
    into user_roles_owner
  from pg_catalog.pg_class c
  where c.oid = 'public.user_roles'::regclass;

  if current_user <> user_roles_owner
    and not pg_catalog.pg_has_role(current_user, user_roles_owner, 'MEMBER')
  then
    raise exception 'Run this one-time provisioning script as the database owner in SQL Editor.';
  end if;

  select u.email, u.email_confirmed_at
    into actual_email, email_confirmed_at
  from auth.users u
  where u.id = verified_auth_user_id;

  if not found then
    raise exception 'The supplied Auth UUID does not exist.';
  end if;
  if email_confirmed_at is null then
    raise exception 'The Auth account email is not confirmed; confirm it before provisioning.';
  end if;
  if actual_email is null
    or pg_catalog.lower(pg_catalog.btrim(actual_email))
      <> pg_catalog.lower(pg_catalog.btrim(verified_email))
  then
    raise exception 'The supplied email does not match the confirmed email for this Auth UUID.';
  end if;

  select r.id
    into super_admin_role_id
  from public.roles r
  where r.name = 'super_admin';

  if super_admin_role_id is null then
    raise exception 'The super_admin role is missing; do not bypass database initialization.';
  end if;

  if exists (
    select 1
    from (values
      ('view_dashboard'), ('manage_users'), ('manage_roles'),
      ('approve_members'), ('manage_permissions'), ('manage_schools'),
      ('manage_workshops'), ('manage_attendance'), ('create_experiments'),
      ('edit_experiments'), ('publish_experiments'), ('manage_virtual_lab'),
      ('upload_gallery_images'), ('approve_gallery_images'),
      ('manage_learning_resources'), ('view_reports'), ('export_reports'),
      ('manage_website_settings'), ('view_audit_logs')
    ) as expected(permission_code)
    where not exists (
      select 1
      from public.permissions p
      join public.role_permissions rp
        on rp.permission_code = p.code
      where p.code = expected.permission_code
        and rp.role_id = super_admin_role_id
    )
  ) then
    raise exception 'One or more default Super Admin permissions are missing; run the read-only verifier.';
  end if;

  if exists (
    select 1
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where r.name = 'super_admin'
      and ur.active
      and ur.user_id <> verified_auth_user_id
  ) then
    raise exception 'A different active Super Admin already exists; use that account to authorize another administrator.';
  end if;

  insert into public.profiles(id, full_name)
  values (verified_auth_user_id, pg_catalog.btrim(verified_full_name))
  on conflict (id) do nothing;

  insert into public.user_roles(user_id, role_id, active, created_at, updated_at)
  values (verified_auth_user_id, super_admin_role_id, true, pg_catalog.now(), pg_catalog.now())
  on conflict (user_id, role_id)
  do update set active = true, updated_at = pg_catalog.now();

  insert into public.audit_logs(actor_id, action, target_type, target_id, details)
  select
    null,
    'bootstrap.first_super_admin',
    'user',
    verified_auth_user_id,
    pg_catalog.jsonb_build_object(
      'profile_linked', true,
      'role', 'super_admin',
      'email_confirmed', true
    )
  where not exists (
    select 1
    from public.audit_logs a
    where a.action = 'bootstrap.first_super_admin'
      and a.target_type = 'user'
      and a.target_id = verified_auth_user_id
  );
end;
$configure_super_admin$;

commit;
