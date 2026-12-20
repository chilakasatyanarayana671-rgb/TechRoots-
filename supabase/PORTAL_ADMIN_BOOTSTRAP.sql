-- Trusted SQL Editor only. Set a verified, email-confirmed Auth UUID and free slot (1–5).
-- The zero UUID and slot 0 are safe sentinels; this script never creates Auth users.
begin;
do $bootstrap_portal_admin$
declare
  target uuid := '00000000-0000-0000-0000-000000000000';
  chosen integer := 0;
  actual_slot_count bigint;
begin
  if target = '00000000-0000-0000-0000-000000000000'
    or chosen not between 1 and 5
  then
    raise exception 'Replace the zero UUID and slot 0 with a verified Auth UUID and a slot from 1 to 5.';
  end if;
  if to_regclass('public.portal_admin_slots') is null then
    raise exception 'Student Portal migration is missing; do not run this bootstrap.';
  end if;
  select count(*) into actual_slot_count from public.portal_admin_slots;
  if actual_slot_count <> 5
    or (select min(slot) from public.portal_admin_slots) <> 1
    or (select max(slot) from public.portal_admin_slots) <> 5
  then
    raise exception 'Expected exactly five Super Admin slots; inspect the database verifier.';
  end if;
  if not exists (
    select 1
    from auth.users
    where id = target and email_confirmed_at is not null
  ) then
    raise exception 'Verified email-confirmed Auth account required.';
  end if;
  if not exists (
    select 1 from public.roles where name = 'super_admin'
  ) then
    raise exception 'The super_admin role is missing; do not bypass database initialization.';
  end if;
  if exists (
    select 1 from public.portal_admin_slots
    where user_id = target and slot <> chosen
  ) then
    raise exception 'This Auth user is already assigned to another Super Admin slot.';
  end if;
  update public.portal_admin_slots
  set user_id = target
  where slot = chosen and (user_id is null or user_id = target);
  if not found then
    raise exception 'Slot unavailable or already assigned to another account.';
  end if;
  insert into public.user_roles(user_id, role_id, active)
  select target, id, true
  from public.roles
  where name = 'super_admin'
  on conflict (user_id, role_id) do update set active = true;
end;
$bootstrap_portal_admin$;
commit;
