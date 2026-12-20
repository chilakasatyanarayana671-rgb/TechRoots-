-- Additive hardening for an already-installed TechRoots database.
-- Does not delete or rewrite application records.
begin;
set local search_path = pg_catalog, public;

-- Public school reads go through a safe projection; authenticated managers
-- retain full-table access under the existing permission-based RLS policy.
alter policy "Published schools are public"
  on public.schools
  to anon;

revoke select on table public.schools from public, anon, authenticated;
grant select on table public.schools to authenticated;

create or replace view public.public_schools
with (security_barrier = true)
as
select
  id,
  name,
  district,
  mandal,
  village,
  description,
  participating_classes
from public.schools
where publication_status = 'published'
  and deleted_at is null;

revoke all on public.public_schools from public;
grant select on public.public_schools to anon, authenticated;

-- Public submissions cannot be inserted already approved or pre-reviewed.
alter policy "Public submit school requests"
  on public.school_requests
  with check (status = 'new');

alter policy "Public submit volunteer applications"
  on public.volunteer_applications
  with check (status = 'new');

alter policy "Public submit enquiries"
  on public.enquiries
  with check (status = 'new');

-- Uploaders can only create pending, unapproved, non-deleted media.
alter policy "Authorized users upload gallery media"
  on public.gallery_media
  with check (
    public.has_permission('approve_gallery_images')
    or (
      public.has_permission('upload_gallery_images')
      and approval_status = 'pending'
      and authorization_recorded = false
      and deleted_at is null
    )
  );

create or replace function public.guard_gallery_media_review_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  table_owner name;
begin
  if auth.uid() is null then
    select pg_catalog.pg_get_userbyid(c.relowner)
      into table_owner
    from pg_catalog.pg_class c
    where c.oid = 'public.gallery_media'::regclass;

    if session_user = table_owner
      or pg_catalog.pg_has_role(session_user, table_owner, 'MEMBER')
    then
      return new;
    end if;
  end if;

  if tg_op = 'INSERT' then
    if (
      new.approval_status <> 'pending'
      or new.authorization_recorded
      or new.deleted_at is not null
    ) and not public.has_permission('approve_gallery_images') then
      raise exception 'Pre-approving or publishing gallery media requires approve_gallery_images permission.'
        using errcode = '42501';
    end if;
    return new;
  end if;

  if (
    new.approval_status is distinct from old.approval_status
    or new.authorization_recorded is distinct from old.authorization_recorded
    or new.deleted_at is distinct from old.deleted_at
  ) and not public.has_permission('approve_gallery_images') then
    raise exception 'Changing gallery review or publication fields requires approve_gallery_images permission.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.guard_gallery_media_review_fields()
  from public, anon, authenticated;

create trigger gallery_media_guard_insert_fields
before insert on public.gallery_media
for each row execute function public.guard_gallery_media_review_fields();

-- Reviewers may change only review fields; request identity, payload, and
-- assignment cannot be rewritten through the approval update policy.
create or replace function public.guard_approval_request_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null
    or not public.can_review_approval_request(old.request_type)
  then
    raise exception 'Not authorized to review this approval request.'
      using errcode = '42501';
  end if;

  if new.id is distinct from old.id
    or new.request_type is distinct from old.request_type
    or new.requested_by is distinct from old.requested_by
    or new.details is distinct from old.details
    or new.created_at is distinct from old.created_at
  then
    raise exception 'Approval request identity and submitted details are immutable.'
      using errcode = '42501';
  end if;

  if new.assigned_reviewer is distinct from old.assigned_reviewer
    and not public.has_role('super_admin')
  then
    raise exception 'Only a Super Admin can change an approval reviewer assignment.'
      using errcode = '42501';
  end if;

  if old.assigned_reviewer is not null
    and old.assigned_reviewer <> auth.uid()
    and not public.has_role('super_admin')
  then
    raise exception 'This approval request is assigned to another reviewer.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.guard_approval_request_update()
  from public, anon, authenticated;

create trigger approval_requests_guard_update
before update on public.approval_requests
for each row execute function public.guard_approval_request_update();

alter policy "Authorized users review approval requests"
  on public.approval_requests
  using (
    public.can_review_approval_request(request_type)
    and (
      public.has_role('super_admin')
      or assigned_reviewer is null
      or assigned_reviewer = auth.uid()
    )
  )
  with check (
    public.can_review_approval_request(request_type)
    and (
      public.has_role('super_admin')
      or assigned_reviewer is null
      or assigned_reviewer = auth.uid()
    )
  );

alter policy "Users submit own approval requests"
  on public.approval_requests
  with check (
    requested_by = auth.uid()
    and status = 'pending'
    and assigned_reviewer is null
    and review_reason is null
    and reviewed_by is null
    and reviewed_at is null
  );

-- Create a private profile row for new Auth accounts without assigning roles.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles(id, full_name)
  values (
    new.id,
    nullif(pg_catalog.btrim(new.raw_user_meta_data ->> 'full_name'), '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_auth_user()
  from public, anon, authenticated;

create trigger techroots_handle_new_auth_user
after insert on auth.users
for each row execute function public.handle_new_auth_user();

-- Return aggregate-only dashboard data to roles that hold view_dashboard.
create or replace function public.admin_get_dashboard_summary()
returns table (
  target_schools bigint,
  completed_workshops bigint,
  students_reached bigint,
  teaching_hours numeric
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.has_permission('view_dashboard') then
    raise exception 'Not authorized to view the dashboard.'
      using errcode = '42501';
  end if;

  return query
  select
    (select count(*) from public.schools s where s.deleted_at is null),
    (select count(*) from public.workshops w
     where w.status = 'Completed' and w.deleted_at is null),
    coalesce((select sum(a.actual_count)::bigint
              from public.attendance a
              where a.actual_count is not null), 0::bigint),
    coalesce((select pg_catalog.round(
                pg_catalog.sum(extract(epoch from (w.end_at - w.start_at)) / 3600.0)::numeric,
                1
              )
              from public.workshops w
              where w.status = 'Completed' and w.deleted_at is null), 0::numeric);
end;
$$;

revoke all on function public.admin_get_dashboard_summary()
  from public, anon;
grant execute on function public.admin_get_dashboard_summary()
  to authenticated;

commit;
