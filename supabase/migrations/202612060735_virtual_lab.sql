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
