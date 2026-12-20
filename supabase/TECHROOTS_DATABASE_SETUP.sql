-- TechRoots fresh-schema installer for Supabase SQL Editor.
-- Applies the canonical migrations and compatible seed data atomically.
-- It refuses to modify a database that already contains TechRoots objects.
-- Do not run individual migrations or this installer a second time.

begin;
select pg_advisory_xact_lock(hashtext('techroots-database-setup'));
-- public is the CREATE target; pg_catalog is implicitly searched first.
set local search_path = public, extensions;

do $techroots_preflight$
declare
  object_name text;
  existing_objects text[] := array[]::text[];
begin
  if current_schema() <> 'public' then
    raise exception 'TechRoots objects must be created in the public schema.';
  end if;

  foreach object_name in array array[
    'profiles', 'roles', 'user_roles', 'schools', 'workshops',
    'curriculum_sessions', 'team_members', 'projects', 'gallery_albums',
    'gallery_media', 'resources', 'attendance', 'feedback', 'school_requests',
    'volunteer_applications', 'enquiries', 'certificates', 'site_settings',
    'page_content', 'activity_logs', 'lab_categories', 'lab_experiments',
    'lab_components', 'lab_templates', 'lab_challenges', 'lab_questions',
    'lab_translations', 'lab_settings', 'permissions', 'role_permissions',
    'user_permissions', 'team_applications', 'approval_requests', 'audit_logs'
  ] loop
    if to_regclass(format('%I.%I', 'public', object_name)) is not null then
      existing_objects := array_append(existing_objects, 'table public.' || object_name);
    end if;
  end loop;

  if exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname in ('publication_status', 'workshop_status')
  ) then
    existing_objects := array_append(existing_objects, 'TechRoots enum type');
  end if;

  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'has_role', 'has_permission', 'can_review_approval_request', 'set_review_metadata',
        'guard_lab_experiment_permissions', 'guard_gallery_media_review_fields',
        'guard_last_active_super_admin', 'admin_set_user_role',
        'admin_set_user_permission', 'admin_set_role_permission'
      )
  ) then
    existing_objects := array_append(existing_objects, 'TechRoots database function');
  end if;

  if cardinality(existing_objects) > 0 then
    raise exception 'TechRoots setup stopped before making changes; existing objects found: %. Inspect the schema and use a reviewed upgrade path.',
      array_to_string(existing_objects, ', ');
  end if;
end;
$techroots_preflight$;

-- Migration 1: core application schema.
create extension if not exists "pgcrypto" with schema extensions;

create type publication_status as enum ('draft','published','archived');
create type workshop_status as enum ('Planned','Permission Pending','Confirmed','Scheduled','In Progress','Completed','Postponed','Cancelled');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table roles (
  id uuid primary key default gen_random_uuid(),
  name text unique not null check (name in ('super_admin','program_coordinator','trainer','content_manager')),
  created_at timestamptz not null default now()
);

create table user_roles (
  user_id uuid references auth.users(id) on delete cascade,
  role_id uuid references roles(id) on delete cascade,
  primary key (user_id, role_id)
);

create table schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  udise_code text,
  district text,
  mandal text,
  village text,
  address text,
  description text,
  headmaster_name text,
  contact_phone text,
  contact_email text,
  participating_classes text[],
  expected_student_count integer check (expected_student_count >= 0),
  actual_student_count integer check (actual_student_count >= 0),
  workshop_date timestamptz,
  status workshop_status not null default 'Planned',
  internal_notes text,
  published_report text,
  publication_status publication_status not null default 'draft',
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table workshops (
  id uuid primary key default gen_random_uuid(),
  school_id uuid references schools(id),
  title text not null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  timezone text not null default 'Asia/Kolkata',
  status workshop_status not null default 'Planned',
  equipment_checklist jsonb not null default '[]'::jsonb,
  preparation_checklist jsonb not null default '[]'::jsonb,
  completion_report text,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_at > start_at)
);

create table curriculum_sessions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  duration_minutes integer not null check (duration_minutes > 0),
  learning_objectives text[],
  required_equipment text[],
  demonstration_details text,
  assigned_trainer_id uuid references auth.users(id),
  display_order integer not null,
  publication_status publication_status not null default 'draft',
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table team_members (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  designation text,
  qualification text,
  specialization text,
  biography text,
  skills text[],
  responsibilities text[],
  linkedin_url text,
  display_order integer not null default 0,
  publication_status publication_status not null default 'draft',
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  description text,
  working_principle text,
  problem_solved text,
  components text[],
  sensor_details text,
  controller_details text,
  actuator_details text,
  difficulty text check (difficulty in ('Beginner','Intermediate','Advanced')),
  safety_instructions text,
  publication_status publication_status not null default 'draft',
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table gallery_albums (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  school_id uuid references schools(id),
  workshop_id uuid references workshops(id),
  publication_status publication_status not null default 'draft',
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

create table gallery_media (
  id uuid primary key default gen_random_uuid(),
  album_id uuid references gallery_albums(id),
  storage_path text not null,
  media_type text not null check (media_type in ('image','video')),
  caption text,
  approval_status text not null default 'pending' check (approval_status in ('pending','approved','rejected')),
  authorization_recorded boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

create table resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category text,
  storage_path text,
  external_url text,
  attribution text,
  license text,
  publication_status publication_status not null default 'draft',
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table attendance (
  id uuid primary key default gen_random_uuid(),
  school_id uuid references schools(id),
  workshop_id uuid references workshops(id),
  participating_classes text[],
  expected_count integer check (expected_count >= 0),
  actual_count integer check (actual_count >= 0),
  attendance_date date not null,
  recorded_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table feedback (
  id uuid primary key default gen_random_uuid(),
  workshop_id uuid references workshops(id),
  feedback_type text not null check (feedback_type in ('student','teacher')),
  responses jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table school_requests (
  id uuid primary key default gen_random_uuid(),
  school_name text not null,
  udise_code text,
  district text,
  mandal text,
  contact_person text,
  contact_number text,
  email text,
  expected_student_count integer,
  preferred_date date,
  message text,
  status text not null default 'new',
  created_at timestamptz not null default now()
);

create table volunteer_applications (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone_number text,
  qualification text,
  technical_skills text,
  district text,
  availability text,
  motivation text,
  status text not null default 'new',
  created_at timestamptz not null default now()
);

create table enquiries (
  id uuid primary key default gen_random_uuid(),
  name text,
  email text,
  phone text,
  message text,
  status text not null default 'new',
  created_at timestamptz not null default now()
);

create table certificates (
  id uuid primary key default gen_random_uuid(),
  certificate_type text not null,
  recipient_name text not null,
  workshop_id uuid references workshops(id),
  school_id uuid references schools(id),
  reference text unique not null,
  template jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table page_content (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  locale text not null default 'en',
  content jsonb not null default '{}'::jsonb,
  publication_status publication_status not null default 'draft',
  updated_at timestamptz not null default now()
);

create table activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id),
  action text not null,
  entity_type text,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.has_role(role_name text)
returns boolean language sql security definer set search_path = public as $$
  select exists (
    select 1 from user_roles ur
    join roles r on r.id = ur.role_id
    where ur.user_id = auth.uid() and r.name = role_name
  );
$$;

alter table schools enable row level security;
alter table workshops enable row level security;
alter table curriculum_sessions enable row level security;
alter table team_members enable row level security;
alter table projects enable row level security;
alter table gallery_albums enable row level security;
alter table gallery_media enable row level security;
alter table resources enable row level security;
alter table attendance enable row level security;
alter table feedback enable row level security;
alter table school_requests enable row level security;
alter table volunteer_applications enable row level security;
alter table certificates enable row level security;
alter table activity_logs enable row level security;

create policy "Published schools are public" on schools for select using (publication_status='published' and deleted_at is null);
create policy "Published team is public" on team_members for select using (publication_status='published' and deleted_at is null);
create policy "Published projects are public" on projects for select using (publication_status='published' and deleted_at is null);
create policy "Published resources are public" on resources for select using (publication_status='published' and deleted_at is null);
create policy "Approved media is public" on gallery_media for select using (approval_status='approved' and authorization_recorded=true and deleted_at is null);
create policy "Staff read private applications" on school_requests for select to authenticated using (has_role('super_admin') or has_role('program_coordinator'));
create policy "Staff read volunteers" on volunteer_applications for select to authenticated using (has_role('super_admin') or has_role('program_coordinator'));
create policy "Public submit school requests" on school_requests for insert to anon with check (true);
create policy "Public submit volunteer applications" on volunteer_applications for insert to anon with check (true);

create policy "Administrators manage schools" on schools for all to authenticated using (has_role('super_admin') or has_role('program_coordinator')) with check (has_role('super_admin') or has_role('program_coordinator'));
create policy "Administrators manage projects" on projects for all to authenticated using (has_role('super_admin') or has_role('content_manager')) with check (has_role('super_admin') or has_role('content_manager'));

insert into roles(name) values ('super_admin'),('program_coordinator'),('trainer'),('content_manager');


-- Migration 2: Virtual Lab schema.
create table lab_categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text,
  display_order integer not null default 0,
  publication_status publication_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table lab_experiments (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references lab_categories(id) on delete set null,
  slug text unique not null,
  title text not null,
  description text,
  difficulty text not null default 'Beginner' check (difficulty in ('Beginner','Intermediate','Advanced')),
  estimated_minutes integer check (estimated_minutes > 0),
  learning_objectives text[] not null default '{}',
  required_components text[] not null default '{}',
  theory text,
  instructions jsonb not null default '[]'::jsonb check (jsonb_typeof(instructions) = 'array'),
  expected_observations text,
  common_mistakes text,
  safety_information text,
  real_world_applications text[] not null default '{}',
  simulation_template text not null check (simulation_template in ('ohms-law','led-series','resistor-network','voltage-divider','logic-gates','sensor-model','automation-threshold','robot-2d','arduino-blink-template')),
  simulation_config jsonb not null default '{}'::jsonb check (jsonb_typeof(simulation_config) = 'object'),
  version integer not null default 1 check (version > 0),
  display_order integer not null default 0,
  publication_status publication_status not null default 'draft',
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table lab_components (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  component_type text not null check (component_type in ('battery','resistor','capacitor','potentiometer','switch','push-button','diode','led','rgb-led','ground','npn-transistor','pnp-transistor','mosfet','relay','buzzer','dc-motor','servo','seven-segment','voltmeter','ammeter','oscilloscope')),
  description text,
  config_schema jsonb not null default '{}'::jsonb check (jsonb_typeof(config_schema) = 'object'),
  simulation_supported boolean not null default false,
  display_order integer not null default 0,
  publication_status publication_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table lab_templates (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text,
  config_version integer not null default 1 check (config_version > 0),
  circuit_config jsonb not null check (jsonb_typeof(circuit_config) = 'object'),
  publication_status publication_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table lab_challenges (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text,
  experiment_id uuid references lab_experiments(id) on delete set null,
  validation_template text not null check (validation_template in ('led-current-range','logic-truth-table','supported-circuit-valid','robot-goal-reached','sensor-threshold')),
  validation_config jsonb not null default '{}'::jsonb check (jsonb_typeof(validation_config) = 'object'),
  feedback text,
  display_order integer not null default 0,
  publication_status publication_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table lab_questions (
  id uuid primary key default gen_random_uuid(),
  experiment_id uuid not null references lab_experiments(id) on delete cascade,
  prompt text not null,
  choices jsonb not null default '[]'::jsonb check (jsonb_typeof(choices) = 'array'),
  explanation text,
  display_order integer not null default 0,
  publication_status publication_status not null default 'draft',
  created_at timestamptz not null default now()
);

create table lab_translations (
  id uuid primary key default gen_random_uuid(),
  experiment_id uuid references lab_experiments(id) on delete cascade,
  category_id uuid references lab_categories(id) on delete cascade,
  locale text not null check (locale in ('en','te')),
  translated_content jsonb not null default '{}'::jsonb check (jsonb_typeof(translated_content) = 'object'),
  publication_status publication_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (experiment_id is not null or category_id is not null),
  unique (experiment_id, locale),
  unique (category_id, locale)
);

create table lab_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb check (jsonb_typeof(value) = 'object'),
  updated_at timestamptz not null default now()
);

create index lab_experiments_category_public_idx on lab_experiments(category_id, display_order) where publication_status='published' and deleted_at is null;
create index lab_questions_experiment_idx on lab_questions(experiment_id, display_order) where publication_status='published';
create index lab_challenges_public_idx on lab_challenges(display_order) where publication_status='published';

-- Role assignments are only evaluated by the SECURITY DEFINER has_role() helper;
-- clients must not be able to grant themselves privileged roles.
alter table roles enable row level security;
alter table user_roles enable row level security;
revoke all on table roles, user_roles from public, anon, authenticated;

alter table lab_categories enable row level security;
alter table lab_experiments enable row level security;
alter table lab_components enable row level security;
alter table lab_templates enable row level security;
alter table lab_challenges enable row level security;
alter table lab_questions enable row level security;
alter table lab_translations enable row level security;
alter table lab_settings enable row level security;

create policy "Public reads published lab categories" on lab_categories for select using (publication_status='published');
create policy "Public reads published lab experiments" on lab_experiments for select using (publication_status='published' and deleted_at is null);
create policy "Public reads published lab components" on lab_components for select using (publication_status='published');
create policy "Public reads published lab templates" on lab_templates for select using (publication_status='published');
create policy "Public reads published lab challenges" on lab_challenges for select using (publication_status='published');
create policy "Public reads questions for published experiments" on lab_questions for select using (
  publication_status='published' and exists (
    select 1 from lab_experiments e where e.id=lab_questions.experiment_id and e.publication_status='published' and e.deleted_at is null
  )
);
create policy "Public reads translations for published content" on lab_translations for select using (
  publication_status='published' and (
    exists (select 1 from lab_experiments e where e.id=lab_translations.experiment_id and e.publication_status='published' and e.deleted_at is null)
    or exists (select 1 from lab_categories c where c.id=lab_translations.category_id and c.publication_status='published')
  )
);

create policy "Lab editors manage categories" on lab_categories for all to authenticated using (has_role('super_admin') or has_role('content_manager')) with check (has_role('super_admin') or has_role('content_manager'));
create policy "Lab editors manage experiments" on lab_experiments for all to authenticated using (has_role('super_admin') or has_role('content_manager')) with check (has_role('super_admin') or has_role('content_manager'));
create policy "Lab editors manage components" on lab_components for all to authenticated using (has_role('super_admin') or has_role('content_manager')) with check (has_role('super_admin') or has_role('content_manager'));
create policy "Lab editors manage templates" on lab_templates for all to authenticated using (has_role('super_admin') or has_role('content_manager')) with check (has_role('super_admin') or has_role('content_manager'));
create policy "Lab editors manage challenges" on lab_challenges for all to authenticated using (has_role('super_admin') or has_role('content_manager')) with check (has_role('super_admin') or has_role('content_manager'));
create policy "Lab editors manage questions" on lab_questions for all to authenticated using (has_role('super_admin') or has_role('content_manager')) with check (has_role('super_admin') or has_role('content_manager'));
create policy "Lab editors manage translations" on lab_translations for all to authenticated using (has_role('super_admin') or has_role('content_manager')) with check (has_role('super_admin') or has_role('content_manager'));
create policy "Lab admins manage settings" on lab_settings for all to authenticated using (has_role('super_admin')) with check (has_role('super_admin'));


-- Migration 3: secure RBAC and authorization.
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



-- Seed data.
-- Legitimate default curriculum only. No fake schools, achievements or statistics.
with seed(title, description, duration_minutes, display_order, publication_status) as (
  values
    ('Introduction and student interaction','Welcome and student interaction',15,1,'published'),
    ('Electronics in everyday life','Identify electronics in familiar devices',25,2,'published'),
    ('Fundamentals of embedded systems','Explain controllers and programmed behaviour',30,3,'published'),
    ('Sensors, controllers and actuators','Teach the Sense — Think — Act cycle',30,4,'published'),
    ('Break','Short break',10,5,'published'),
    ('Introduction to robotics','Mechanics, electronics and control concepts',30,6,'published'),
    ('Live project demonstrations','Supervised proposed project demonstrations',40,7,'published'),
    ('Student hands-on activities','Safe guided practical activities',30,8,'published'),
    ('Future technology and career guidance','Explore learning pathways and careers',15,9,'published'),
    ('Quiz, feedback and closing','Knowledge check and feedback',15,10,'published')
)
insert into curriculum_sessions(title, description, duration_minutes, display_order, publication_status)
select seed.title, seed.description, seed.duration_minutes, seed.display_order,
       seed.publication_status::public.publication_status
from seed
where not exists (
  select 1
  from curriculum_sessions current_session
  where current_session.title = seed.title
);

insert into lab_categories(slug,title,description,display_order,publication_status) values
('electronics','Electronics','Ohm’s law, LEDs and resistor circuits',1,'published'),
('digital-electronics','Digital electronics','Interactive digital logic gates',2,'published'),
('sensors','Sensors','Educational environmental sensor models',3,'published'),
('automation','Automation','Sense, think and act systems',4,'published'),
('robotics','Robotics','A lightweight two-dimensional robot simulator',5,'published'),
('microcontrollers','Microcontrollers','Safe predefined Arduino-style templates',6,'published')
on conflict (slug) do nothing;

insert into lab_experiments(category_id,slug,title,description,difficulty,estimated_minutes,learning_objectives,simulation_template,publication_status,display_order)
select categories.id, seed.slug, seed.title, seed.description, seed.difficulty,
       seed.estimated_minutes, seed.learning_objectives, seed.simulation_template,
       seed.publication_status::public.publication_status, seed.display_order
from (values
  ('electronics','ohms-law','Ohm’s Law','Explore the relationship between voltage, current and resistance.','Beginner',8,array['Relate voltage, current and resistance'],'ohms-law','published',1),
  ('electronics','led-resistor','LED with a resistor','Estimate current in a series resistor and idealized LED circuit.','Beginner',10,array['Understand current limiting'],'led-series','published',2),
  ('electronics','voltage-divider','Voltage divider','Explore how the lower resistor determines output voltage.','Intermediate',8,array['Calculate divider output voltage'],'voltage-divider','published',3),
  ('digital-electronics','logic-gates','Logic gates','Toggle binary inputs and examine truth tables.','Beginner',10,array['Connect inputs and outputs'],'logic-gates','published',4),
  ('sensors','ldr-streetlight','Light sensor streetlight','Change simulated brightness and observe a threshold decision.','Beginner',8,array['Relate sensor inputs to output decisions'],'sensor-model','published',5),
  ('robotics','robot-obstacle-course','Obstacle course robot','Drive a 2D differential robot around an obstacle.','Intermediate',12,array['Explore movement and collision detection'],'robot-2d','published',6)
) as seed(category_slug,slug,title,description,difficulty,estimated_minutes,learning_objectives,simulation_template,publication_status,display_order)
join lab_categories categories on categories.slug = seed.category_slug
on conflict (slug) do nothing;

insert into lab_components(slug,name,component_type,description,simulation_supported,publication_status,display_order) values
('battery','Battery','battery','Ideal DC supply in the single-loop teaching model.',true,'published',1),
('resistor','Resistor','resistor','Ideal positive resistor; supported for series-loop calculations.',true,'published',2),
('led','LED','led','Fixed forward-drop approximation; reverse bias is not solved.',true,'published',3),
('switch','Switch','switch','Open or closed ideal switch in the supported series loop.',true,'published',4),
('ground','Ground return','ground','Return marker required by the teaching loop model.',true,'published',5),
('capacitor','Capacitor','capacitor','Not supported by the current circuit solver.',false,'published',6),
('oscilloscope','Oscilloscope','oscilloscope','Not supported by the current circuit solver.',false,'published',7)
on conflict (slug) do nothing;

do $techroots_rls_assertion$
declare
  missing_tables text[];
begin
  select array_agg(expected.table_name order by expected.table_name)
    into missing_tables
  from (values
    ('profiles'), ('roles'), ('user_roles'), ('schools'), ('workshops'),
    ('curriculum_sessions'), ('team_members'), ('projects'), ('gallery_albums'),
    ('gallery_media'), ('resources'), ('attendance'), ('feedback'),
    ('school_requests'), ('volunteer_applications'), ('enquiries'),
    ('certificates'), ('site_settings'), ('page_content'), ('activity_logs'),
    ('lab_categories'), ('lab_experiments'), ('lab_components'), ('lab_templates'),
    ('lab_challenges'), ('lab_questions'), ('lab_translations'), ('lab_settings'),
    ('permissions'), ('role_permissions'), ('user_permissions'), ('team_applications'),
    ('approval_requests'), ('audit_logs')
  ) as expected(table_name)
  left join pg_class c
    on c.relnamespace = 'public'::regnamespace
   and c.relname = expected.table_name
   and c.relkind in ('r', 'p')
  where c.oid is null or not c.relrowsecurity;

  if cardinality(coalesce(missing_tables, array[]::text[])) > 0 then
    raise exception 'RLS is not enabled on expected TechRoots tables: %',
      array_to_string(missing_tables, ', ');
  end if;
end;
$techroots_rls_assertion$;

commit;
