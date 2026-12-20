begin;

alter table public.roles drop constraint if exists roles_name_check;
alter table public.roles
  add constraint roles_name_check
  check (name in (
    'super_admin',
    'administrator',
    'team_lead',
    'trainer',
    'volunteer',
    'student',
    'program_coordinator',
    'content_manager'
  ));

insert into public.roles(name)
values
  ('administrator'),
  ('team_lead'),
  ('volunteer'),
  ('student')
on conflict (name) do nothing;

alter table public.profiles
  add column if not exists phone_number text,
  add column if not exists avatar_path text,
  add column if not exists qualification text,
  add column if not exists technical_skills text[] not null default '{}',
  add column if not exists biography text;

alter table public.user_roles
  add column if not exists active boolean not null default true,
  add column if not exists assigned_by uuid references auth.users(id) on delete set null,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.permissions (
  code text primary key check (code ~ '^[a-z][a-z0-9_]*$'),
  label text not null,
  description text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.role_permissions (
  role_id uuid not null references public.roles(id) on delete cascade,
  permission_code text not null references public.permissions(code) on delete cascade,
  granted_at timestamptz not null default now(),
  primary key (role_id, permission_code)
);

create table if not exists public.user_permissions (
  user_id uuid not null references auth.users(id) on delete cascade,
  permission_code text not null references public.permissions(code) on delete cascade,
  granted boolean not null,
  granted_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (user_id, permission_code)
);

create table if not exists public.team_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  full_name text not null check (length(trim(full_name)) between 2 and 160),
  email text not null check (length(trim(email)) between 3 and 320),
  phone_number text,
  qualification text,
  technical_skills text[] not null default '{}',
  biography text,
  requested_designation text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  review_reason text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (status in ('pending', 'cancelled') and reviewed_by is null and reviewed_at is null)
    or (
      status in ('approved', 'rejected')
      and reviewed_by is not null
      and reviewed_at is not null
      and (status <> 'rejected' or nullif(trim(review_reason), '') is not null)
    )
  )
);

create table if not exists public.approval_requests (
  id uuid primary key default gen_random_uuid(),
  request_type text not null check (request_type in (
    'team_member',
    'volunteer',
    'role',
    'permission',
    'school',
    'experiment',
    'gallery_image',
    'learning_resource',
    'website_content'
  )),
  requested_by uuid references auth.users(id) on delete set null,
  details jsonb not null default '{}'::jsonb
    check (jsonb_typeof(details) = 'object'),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  assigned_reviewer uuid references auth.users(id) on delete set null,
  review_reason text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (status in ('pending', 'cancelled') and reviewed_by is null and reviewed_at is null)
    or (
      status in ('approved', 'rejected')
      and reviewed_by is not null
      and reviewed_at is not null
      and (status <> 'rejected' or nullif(trim(review_reason), '') is not null)
    )
  )
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_type text,
  target_id uuid,
  details jsonb not null default '{}'::jsonb
    check (jsonb_typeof(details) = 'object'),
  created_at timestamptz not null default now()
);

create index if not exists user_roles_active_user_idx
  on public.user_roles(user_id, active);
create index if not exists user_permissions_user_idx
  on public.user_permissions(user_id, permission_code);
create index if not exists team_applications_status_created_idx
  on public.team_applications(status, created_at desc);
create index if not exists approval_requests_status_type_created_idx
  on public.approval_requests(status, request_type, created_at desc);
create index if not exists audit_logs_actor_created_idx
  on public.audit_logs(actor_id, created_at desc);
create index if not exists audit_logs_created_idx
  on public.audit_logs(created_at desc);

insert into public.permissions(code, label, description)
values
  ('view_dashboard', 'View dashboard', 'View operational dashboard data.'),
  ('manage_users', 'Manage users', 'Manage team accounts and user profiles.'),
  ('manage_roles', 'Manage roles', 'Assign and revoke user roles.'),
  ('approve_members', 'Approve members', 'Review team and volunteer applications.'),
  ('manage_permissions', 'Manage permissions', 'Grant or revoke individual user permissions.'),
  ('manage_schools', 'Manage schools', 'Manage school records and participation requests.'),
  ('manage_workshops', 'Manage workshops', 'Schedule and manage workshops.'),
  ('manage_attendance', 'Manage attendance', 'Record aggregate attendance and feedback.'),
  ('create_experiments', 'Create experiments', 'Create experiment drafts.'),
  ('edit_experiments', 'Edit experiments', 'Edit experiment content.'),
  ('publish_experiments', 'Publish experiments', 'Publish and archive experiments.'),
  ('manage_virtual_lab', 'Manage virtual lab', 'Manage virtual laboratory content and settings.'),
  ('upload_gallery_images', 'Upload gallery images', 'Upload media for private review.'),
  ('approve_gallery_images', 'Approve gallery images', 'Approve authorized media for publication.'),
  ('manage_learning_resources', 'Manage learning resources', 'Manage learning resources and attribution.'),
  ('view_reports', 'View reports', 'View aggregate operational reports.'),
  ('export_reports', 'Export reports', 'Export permitted aggregate reports.'),
  ('manage_website_settings', 'Manage website settings', 'Manage public website settings and content.'),
  ('view_audit_logs', 'View audit logs', 'View administrative audit history.')
on conflict (code) do nothing;

insert into public.role_permissions(role_id, permission_code)
select r.id, p.code
from public.roles r
cross join public.permissions p
where r.name = 'super_admin'
on conflict do nothing;

insert into public.role_permissions(role_id, permission_code)
select r.id, p.code
from public.roles r
cross join public.permissions p
where r.name = 'administrator'
  and p.code not in ('manage_roles', 'manage_permissions')
on conflict do nothing;

insert into public.role_permissions(role_id, permission_code)
select r.id, mapping.permission_code
from (values
  ('team_lead', 'view_dashboard'),
  ('team_lead', 'approve_members'),
  ('team_lead', 'manage_schools'),
  ('team_lead', 'manage_workshops'),
  ('team_lead', 'manage_attendance'),
  ('team_lead', 'view_reports'),
  ('program_coordinator', 'view_dashboard'),
  ('program_coordinator', 'approve_members'),
  ('program_coordinator', 'manage_schools'),
  ('program_coordinator', 'manage_workshops'),
  ('program_coordinator', 'manage_attendance'),
  ('program_coordinator', 'view_reports'),
  ('trainer', 'view_dashboard'),
  ('trainer', 'manage_workshops'),
  ('trainer', 'manage_attendance'),
  ('content_manager', 'view_dashboard'),
  ('content_manager', 'create_experiments'),
  ('content_manager', 'edit_experiments'),
  ('content_manager', 'publish_experiments'),
  ('content_manager', 'manage_virtual_lab'),
  ('content_manager', 'upload_gallery_images'),
  ('content_manager', 'approve_gallery_images'),
  ('content_manager', 'manage_learning_resources')
) as mapping(role_name, permission_code)
join public.roles r on r.name = mapping.role_name
on conflict do nothing;

create or replace function public.has_role(role_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = auth.uid()
      and ur.active
      and r.name = role_name
  );
$$;

create or replace function public.has_permission(requested_permission text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when auth.uid() is null then false
    when public.has_role('super_admin') then true
    when exists (
      select 1
      from public.user_permissions up
      where up.user_id = auth.uid()
        and up.permission_code = requested_permission
    ) then (
      select up.granted
      from public.user_permissions up
      where up.user_id = auth.uid()
        and up.permission_code = requested_permission
    )
    else exists (
      select 1
      from public.user_roles ur
      join public.role_permissions rp on rp.role_id = ur.role_id
      where ur.user_id = auth.uid()
        and ur.active
        and rp.permission_code = requested_permission
    )
  end;
$$;

create or replace function public.can_review_approval_request(request_type text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case request_type
    when 'team_member' then public.has_permission('approve_members')
    when 'volunteer' then public.has_permission('approve_members')
    when 'role' then public.has_permission('manage_roles')
    when 'permission' then public.has_permission('manage_permissions')
    when 'school' then public.has_permission('manage_schools')
    when 'experiment' then public.has_permission('publish_experiments')
    when 'gallery_image' then public.has_permission('approve_gallery_images')
    when 'learning_resource' then public.has_permission('manage_learning_resources')
    when 'website_content' then public.has_permission('manage_website_settings')
    else false
  end;
$$;

create or replace function public.set_review_metadata()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    if new.status in ('approved', 'rejected') then
      new.reviewed_by := auth.uid();
      new.reviewed_at := now();
    else
      new.reviewed_by := null;
      new.reviewed_at := null;
    end if;
  else
    new.reviewed_by := old.reviewed_by;
    new.reviewed_at := old.reviewed_at;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists team_applications_set_review_metadata on public.team_applications;
create trigger team_applications_set_review_metadata
before update on public.team_applications
for each row execute function public.set_review_metadata();

drop trigger if exists approval_requests_set_review_metadata on public.approval_requests;
create trigger approval_requests_set_review_metadata
before update on public.approval_requests
for each row execute function public.set_review_metadata();

create or replace function public.guard_lab_experiment_permissions()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  table_owner name;
begin
  -- Allow owner-run SQL Editor seed statements without an Auth user context.
  select pg_get_userbyid(c.relowner)
    into table_owner
  from pg_class c
  where c.oid = 'public.lab_experiments'::regclass;

  if auth.uid() is null
    and (
      session_user = table_owner
      or pg_has_role(session_user, table_owner, 'MEMBER')
    )
  then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.publication_status <> 'draft'
      and not public.has_permission('publish_experiments')
    then
      raise exception 'Publishing experiments requires publish_experiments permission.'
        using errcode = '42501';
    end if;
    return new;
  end if;

  if new.publication_status is distinct from old.publication_status
    and not public.has_permission('publish_experiments')
  then
    raise exception 'Changing experiment publication status requires publish_experiments permission.'
      using errcode = '42501';
  end if;

  if not public.has_permission('edit_experiments')
    and (to_jsonb(new) - 'publication_status' - 'updated_at')
      is distinct from (to_jsonb(old) - 'publication_status' - 'updated_at')
  then
    raise exception 'Editing experiment content requires edit_experiments permission.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists lab_experiments_guard_permissions on public.lab_experiments;
create trigger lab_experiments_guard_permissions
before insert or update on public.lab_experiments
for each row execute function public.guard_lab_experiment_permissions();

create or replace function public.guard_gallery_media_review_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  table_owner name;
begin
  -- Allow owner-run SQL Editor seed statements without an Auth user context.
  if auth.uid() is null then
    select pg_get_userbyid(c.relowner)
      into table_owner
    from pg_class c
    where c.oid = 'public.gallery_media'::regclass;

    if session_user = table_owner
      or pg_has_role(session_user, table_owner, 'MEMBER')
    then
      return new;
    end if;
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

drop trigger if exists gallery_media_guard_review_fields on public.gallery_media;
create trigger gallery_media_guard_review_fields
before update on public.gallery_media
for each row execute function public.guard_gallery_media_review_fields();

create or replace function public.guard_last_active_super_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  is_deactivation boolean;
  remaining_admins integer;
begin
  if tg_op = 'DELETE' then
    is_deactivation := true;
  else
    is_deactivation := not new.active;
  end if;

  if old.active
    and is_deactivation
    and exists (
      select 1
      from public.roles r
      where r.id = old.role_id and r.name = 'super_admin'
    )
  then
    perform pg_advisory_xact_lock(731904221);
    select count(*) into remaining_admins
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where r.name = 'super_admin'
      and ur.active
      and ur.user_id <> old.user_id;

    if remaining_admins = 0 then
      raise exception 'The last active Super Admin cannot be deactivated or removed.'
        using errcode = '23514';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists user_roles_guard_last_super_admin on public.user_roles;
create trigger user_roles_guard_last_super_admin
before update of active or delete on public.user_roles
for each row execute function public.guard_last_active_super_admin();

create or replace function public.admin_set_user_role(
  target_user_id uuid,
  target_role_name text,
  make_active boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_role_id uuid;
begin
  if not public.has_permission('manage_roles') then
    raise exception 'Not authorized to manage user roles.' using errcode = '42501';
  end if;

  if target_role_name = 'super_admin'
    and not public.has_role('super_admin')
  then
    raise exception 'Only an existing Super Admin can assign the Super Admin role.'
      using errcode = '42501';
  end if;

  select r.id into target_role_id
  from public.roles r
  where r.name = target_role_name;
  if target_role_id is null then
    raise exception 'Unknown role: %', target_role_name using errcode = '22023';
  end if;

  if make_active then
    insert into public.user_roles(user_id, role_id, active, assigned_by, updated_at)
    values (target_user_id, target_role_id, true, auth.uid(), now())
    on conflict (user_id, role_id)
    do update set active = true, assigned_by = auth.uid(), updated_at = now();
  else
    update public.user_roles
    set active = false, assigned_by = auth.uid(), updated_at = now()
    where user_id = target_user_id and role_id = target_role_id;
  end if;

  insert into public.audit_logs(actor_id, action, target_type, target_id, details)
  values (
    auth.uid(),
    case when make_active then 'user_role.activated' else 'user_role.deactivated' end,
    'user',
    target_user_id,
    jsonb_build_object('role', target_role_name)
  );
end;
$$;

create or replace function public.admin_set_user_permission(
  target_user_id uuid,
  target_permission_code text,
  is_granted boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.has_role('super_admin') then
    raise exception 'Only a Super Admin can configure individual user permissions.'
      using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.permissions p where p.code = target_permission_code
  ) then
    raise exception 'Unknown permission: %', target_permission_code using errcode = '22023';
  end if;

  insert into public.user_permissions(user_id, permission_code, granted, granted_by, updated_at)
  values (target_user_id, target_permission_code, is_granted, auth.uid(), now())
  on conflict (user_id, permission_code)
  do update set granted = excluded.granted, granted_by = auth.uid(), updated_at = now();

  insert into public.audit_logs(actor_id, action, target_type, target_id, details)
  values (
    auth.uid(),
    case when is_granted then 'user_permission.granted' else 'user_permission.revoked' end,
    'user',
    target_user_id,
    jsonb_build_object('permission', target_permission_code)
  );
end;
$$;

create or replace function public.admin_set_role_permission(
  target_role_name text,
  target_permission_code text,
  is_granted boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_role_id uuid;
begin
  if not public.has_role('super_admin') then
    raise exception 'Only a Super Admin can configure role permissions.'
      using errcode = '42501';
  end if;

  select r.id into target_role_id
  from public.roles r
  where r.name = target_role_name;
  if target_role_id is null then
    raise exception 'Unknown role: %', target_role_name using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.permissions p where p.code = target_permission_code
  ) then
    raise exception 'Unknown permission: %', target_permission_code using errcode = '22023';
  end if;

  if is_granted then
    insert into public.role_permissions(role_id, permission_code)
    values (target_role_id, target_permission_code)
    on conflict do nothing;
  else
    -- Runtime-only: reached after the caller passes the manage_permissions check.
    delete from public.role_permissions
    where role_id = target_role_id and permission_code = target_permission_code;
  end if;

  insert into public.audit_logs(actor_id, action, target_type, target_id, details)
  values (
    auth.uid(),
    case when is_granted then 'role_permission.granted' else 'role_permission.revoked' end,
    'role',
    target_role_id,
    jsonb_build_object('role', target_role_name, 'permission', target_permission_code)
  );
end;
$$;

revoke all on function public.has_role(text) from public;
revoke all on function public.has_permission(text) from public;
revoke all on function public.can_review_approval_request(text) from public, anon;
grant execute on function public.has_role(text) to anon, authenticated;
grant execute on function public.has_permission(text) to anon, authenticated;
grant execute on function public.can_review_approval_request(text) to authenticated;

revoke all on function public.guard_last_active_super_admin() from public, anon, authenticated;
revoke all on function public.set_review_metadata() from public, anon, authenticated;
revoke all on function public.guard_lab_experiment_permissions() from public, anon, authenticated;
revoke all on function public.guard_gallery_media_review_fields() from public, anon, authenticated;
revoke all on function public.admin_set_user_role(uuid, text, boolean) from public, anon;
revoke all on function public.admin_set_user_permission(uuid, text, boolean) from public, anon;
revoke all on function public.admin_set_role_permission(text, text, boolean) from public, anon;
grant execute on function public.admin_set_user_role(uuid, text, boolean) to authenticated;
grant execute on function public.admin_set_user_permission(uuid, text, boolean) to authenticated;
grant execute on function public.admin_set_role_permission(text, text, boolean) to authenticated;

alter table public.profiles enable row level security;
alter table public.roles enable row level security;
alter table public.user_roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_permissions enable row level security;
alter table public.workshops enable row level security;
alter table public.team_members enable row level security;
alter table public.projects enable row level security;
alter table public.gallery_albums enable row level security;
alter table public.gallery_media enable row level security;
alter table public.resources enable row level security;
alter table public.attendance enable row level security;
alter table public.feedback enable row level security;
alter table public.school_requests enable row level security;
alter table public.volunteer_applications enable row level security;
alter table public.enquiries enable row level security;
alter table public.certificates enable row level security;
alter table public.site_settings enable row level security;
alter table public.page_content enable row level security;
alter table public.activity_logs enable row level security;
alter table public.audit_logs enable row level security;
alter table public.curriculum_sessions enable row level security;
alter table public.team_applications enable row level security;
alter table public.approval_requests enable row level security;

revoke delete, truncate, references, trigger on table
  public.profiles,
  public.schools,
  public.workshops,
  public.curriculum_sessions,
  public.team_members,
  public.projects,
  public.gallery_albums,
  public.gallery_media,
  public.resources,
  public.attendance,
  public.feedback,
  public.school_requests,
  public.volunteer_applications,
  public.enquiries,
  public.certificates,
  public.site_settings,
  public.page_content,
  public.activity_logs,
  public.team_applications,
  public.approval_requests,
  public.lab_categories,
  public.lab_experiments,
  public.lab_components,
  public.lab_templates,
  public.lab_challenges,
  public.lab_questions,
  public.lab_translations,
  public.lab_settings
from public, anon, authenticated;

revoke all on public.roles, public.user_roles, public.permissions,
  public.role_permissions, public.user_permissions from public, anon, authenticated;
grant select on public.roles, public.user_roles, public.permissions,
  public.role_permissions, public.user_permissions to authenticated;

revoke all on public.audit_logs from public, anon, authenticated;
grant select on public.audit_logs to authenticated;

drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles
for select to authenticated
using (id = auth.uid() or public.has_permission('manage_users'));
drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles
for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

drop policy if exists "Roles readable by role managers" on public.roles;
create policy "Roles readable by role managers" on public.roles
for select to authenticated
using (public.has_permission('manage_roles'));
drop policy if exists "Users read own role assignments" on public.user_roles;
create policy "Users read own role assignments" on public.user_roles
for select to authenticated
using (user_id = auth.uid() or public.has_permission('manage_roles'));
drop policy if exists "Permissions readable by managers" on public.permissions;
create policy "Permissions readable by managers" on public.permissions
for select to authenticated
using (public.has_permission('manage_permissions'));
drop policy if exists "Role permissions readable by managers" on public.role_permissions;
create policy "Role permissions readable by managers" on public.role_permissions
for select to authenticated
using (public.has_permission('manage_permissions'));
drop policy if exists "Users read own permissions" on public.user_permissions;
create policy "Users read own permissions" on public.user_permissions
for select to authenticated
using (user_id = auth.uid() or public.has_role('super_admin'));

drop policy if exists "Public reads published schools" on public.schools;
drop policy if exists "Published schools are public" on public.schools;
create policy "Published schools are public" on public.schools
for select
using (publication_status = 'published' and deleted_at is null);
drop policy if exists "Administrators manage schools" on public.schools;
create policy "Authorized users manage schools" on public.schools
for all to authenticated
using (public.has_permission('manage_schools'))
with check (public.has_permission('manage_schools'));

drop policy if exists "Published team is public" on public.team_members;
create policy "Published team is public" on public.team_members
for select
using (publication_status = 'published' and deleted_at is null);
create policy "Authorized users manage team" on public.team_members
for all to authenticated
using (public.has_permission('manage_users'))
with check (public.has_permission('manage_users'));

drop policy if exists "Published projects are public" on public.projects;
create policy "Published projects are public" on public.projects
for select
using (publication_status = 'published' and deleted_at is null);
drop policy if exists "Administrators manage projects" on public.projects;
create policy "Authorized users manage projects" on public.projects
for all to authenticated
using (public.has_permission('manage_website_settings'))
with check (public.has_permission('manage_website_settings'));

drop policy if exists "Public reads published resources" on public.resources;
drop policy if exists "Published resources are public" on public.resources;
create policy "Published resources are public" on public.resources
for select
using (publication_status = 'published' and deleted_at is null);
create policy "Authorized users manage resources" on public.resources
for all to authenticated
using (public.has_permission('manage_learning_resources'))
with check (public.has_permission('manage_learning_resources'));

drop policy if exists "Approved media is public" on public.gallery_media;
create policy "Approved media is public" on public.gallery_media
for select
using (
  approval_status = 'approved'
  and authorization_recorded
  and deleted_at is null
  and exists (
    select 1
    from public.gallery_albums album
    where album.id = gallery_media.album_id
      and album.publication_status = 'published'
      and album.deleted_at is null
  )
);
create policy "Published gallery albums are public" on public.gallery_albums
for select
using (publication_status = 'published' and deleted_at is null);
create policy "Authorized users manage gallery albums" on public.gallery_albums
for all to authenticated
using (public.has_permission('approve_gallery_images'))
with check (public.has_permission('approve_gallery_images'));
create policy "Authorized users upload gallery media" on public.gallery_media
for insert to authenticated
with check (
  public.has_permission('upload_gallery_images')
  or public.has_permission('approve_gallery_images')
);
create policy "Authorized users review gallery media" on public.gallery_media
for update to authenticated
using (public.has_permission('approve_gallery_images'))
with check (public.has_permission('approve_gallery_images'));

drop policy if exists "Staff read private applications" on public.school_requests;
create policy "Authorized users manage school requests" on public.school_requests
for all to authenticated
using (public.has_permission('manage_schools'))
with check (public.has_permission('manage_schools'));
drop policy if exists "Staff read volunteers" on public.volunteer_applications;
create policy "Authorized users manage volunteer applications" on public.volunteer_applications
for all to authenticated
using (public.has_permission('approve_members'))
with check (public.has_permission('approve_members'));

create policy "Authorized users manage workshops" on public.workshops
for all to authenticated
using (public.has_permission('manage_workshops'))
with check (public.has_permission('manage_workshops'));
drop policy if exists "Published curriculum is public" on public.curriculum_sessions;
create policy "Published curriculum is public" on public.curriculum_sessions
for select
using (publication_status = 'published' and deleted_at is null);
create policy "Authorized users manage curriculum" on public.curriculum_sessions
for all to authenticated
using (public.has_permission('manage_workshops'))
with check (public.has_permission('manage_workshops'));
create policy "Authorized users manage attendance" on public.attendance
for all to authenticated
using (public.has_permission('manage_attendance'))
with check (public.has_permission('manage_attendance'));
create policy "Authorized users manage feedback" on public.feedback
for all to authenticated
using (public.has_permission('manage_attendance'))
with check (public.has_permission('manage_attendance'));
create policy "Authorized users manage certificates" on public.certificates
for all to authenticated
using (public.has_permission('manage_workshops'))
with check (public.has_permission('manage_workshops'));
create policy "Authorized users manage enquiries" on public.enquiries
for all to authenticated
using (public.has_permission('manage_users'))
with check (public.has_permission('manage_users'));
create policy "Public submit enquiries" on public.enquiries
for insert to anon
with check (true);

drop policy if exists "Published page content is public" on public.page_content;
create policy "Published page content is public" on public.page_content
for select
using (publication_status = 'published');
create policy "Authorized users manage page content" on public.page_content
for all to authenticated
using (public.has_permission('manage_website_settings'))
with check (public.has_permission('manage_website_settings'));
create policy "Authorized users manage site settings" on public.site_settings
for all to authenticated
using (public.has_permission('manage_website_settings'))
with check (public.has_permission('manage_website_settings'));
create policy "Authorized users read activity logs" on public.activity_logs
for select to authenticated
using (public.has_permission('view_audit_logs'));
create policy "Authorized users read audit logs" on public.audit_logs
for select to authenticated
using (public.has_permission('view_audit_logs'));

drop policy if exists "Lab editors manage categories" on public.lab_categories;
create policy "Lab editors manage categories" on public.lab_categories
for all to authenticated
using (public.has_permission('manage_virtual_lab'))
with check (public.has_permission('manage_virtual_lab'));
drop policy if exists "Lab editors manage experiments" on public.lab_experiments;
create policy "Lab editors read experiments" on public.lab_experiments
for select to authenticated
using (
  public.has_permission('create_experiments')
  or public.has_permission('edit_experiments')
  or public.has_permission('publish_experiments')
);
create policy "Lab editors create draft experiments" on public.lab_experiments
for insert to authenticated
with check (
  public.has_permission('create_experiments')
  and publication_status = 'draft'
);
create policy "Lab editors update experiments" on public.lab_experiments
for update to authenticated
using (
  public.has_permission('edit_experiments')
  or public.has_permission('publish_experiments')
)
with check (
  public.has_permission('edit_experiments')
  or public.has_permission('publish_experiments')
);
drop policy if exists "Lab editors manage components" on public.lab_components;
create policy "Lab editors manage components" on public.lab_components
for all to authenticated
using (public.has_permission('manage_virtual_lab'))
with check (public.has_permission('manage_virtual_lab'));
drop policy if exists "Lab editors manage templates" on public.lab_templates;
create policy "Lab editors manage templates" on public.lab_templates
for all to authenticated
using (public.has_permission('manage_virtual_lab'))
with check (public.has_permission('manage_virtual_lab'));
drop policy if exists "Lab editors manage challenges" on public.lab_challenges;
create policy "Lab editors manage challenges" on public.lab_challenges
for all to authenticated
using (public.has_permission('manage_virtual_lab'))
with check (public.has_permission('manage_virtual_lab'));
drop policy if exists "Lab editors manage questions" on public.lab_questions;
create policy "Lab editors manage questions" on public.lab_questions
for all to authenticated
using (public.has_permission('manage_virtual_lab'))
with check (public.has_permission('manage_virtual_lab'));
drop policy if exists "Lab editors manage translations" on public.lab_translations;
create policy "Lab editors manage translations" on public.lab_translations
for all to authenticated
using (public.has_permission('manage_virtual_lab'))
with check (public.has_permission('manage_virtual_lab'));
drop policy if exists "Lab admins manage settings" on public.lab_settings;
create policy "Lab admins manage settings" on public.lab_settings
for all to authenticated
using (public.has_permission('manage_website_settings'))
with check (public.has_permission('manage_website_settings'));

grant insert on public.team_applications to anon, authenticated;
grant select, update on public.team_applications to authenticated;
create policy "Public submit team applications" on public.team_applications
for insert to anon, authenticated
with check (
  status = 'pending'
  and ((auth.uid() is null and user_id is null) or user_id = auth.uid())
  and reviewed_by is null
  and reviewed_at is null
  and review_reason is null
);
create policy "Authorized users read team applications" on public.team_applications
for select to authenticated
using (public.has_permission('approve_members'));
create policy "Authorized users review team applications" on public.team_applications
for update to authenticated
using (public.has_permission('approve_members'))
with check (public.has_permission('approve_members'));

grant select, insert, update on public.approval_requests to authenticated;
create policy "Users submit own approval requests" on public.approval_requests
for insert to authenticated
with check (
  requested_by = auth.uid()
  and status = 'pending'
  and reviewed_by is null
  and reviewed_at is null
);
create policy "Users read own or assigned approval requests" on public.approval_requests
for select to authenticated
using (
  requested_by = auth.uid()
  or (
    public.can_review_approval_request(request_type)
    and (assigned_reviewer is null or assigned_reviewer = auth.uid())
  )
);
create policy "Authorized users review approval requests" on public.approval_requests
for update to authenticated
using (
  public.can_review_approval_request(request_type)
  and (assigned_reviewer is null or assigned_reviewer = auth.uid())
)
with check (
  public.can_review_approval_request(request_type)
);

commit;
