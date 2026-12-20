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
