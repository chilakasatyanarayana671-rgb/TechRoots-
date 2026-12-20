-- Read-only TechRoots schema, policy, seed, and Super Admin verification.
-- Run after the fresh installer and any approved additive migrations in Supabase SQL Editor.

with expected(table_name) as (
  values
    ('profiles'), ('roles'), ('user_roles'), ('schools'), ('workshops'),
    ('curriculum_sessions'), ('team_members'), ('projects'), ('gallery_albums'),
    ('gallery_media'), ('resources'), ('attendance'), ('feedback'),
    ('school_requests'), ('volunteer_applications'), ('enquiries'),
    ('certificates'), ('site_settings'), ('page_content'), ('activity_logs'),
    ('lab_categories'), ('lab_experiments'), ('lab_components'), ('lab_templates'),
    ('lab_challenges'), ('lab_questions'), ('lab_translations'), ('lab_settings'),
    ('permissions'), ('role_permissions'), ('user_permissions'), ('team_applications'),
    ('approval_requests'), ('audit_logs')
)
select
  e.table_name,
  case when c.oid is null then 'MISSING' else 'present' end as status,
  case when c.oid is null then null else c.relrowsecurity end as rls_enabled
from expected e
left join pg_class c
  on c.relnamespace = 'public'::regnamespace
 and c.relname = e.table_name
 and c.relkind in ('r', 'p')
order by e.table_name;

with expected(function_name, identity_args) as (
  values
    ('has_role', 'text'),
    ('has_permission', 'text'),
    ('can_review_approval_request', 'text'),
    ('set_review_metadata', ''),
    ('guard_lab_experiment_permissions', ''),
    ('guard_gallery_media_review_fields', ''),
    ('guard_last_active_super_admin', ''),
    ('guard_approval_request_update', ''),
    ('handle_new_auth_user', ''),
    ('admin_get_dashboard_summary', ''),
    ('admin_set_user_role', 'uuid, text, boolean'),
    ('admin_set_user_permission', 'uuid, text, boolean'),
    ('admin_set_role_permission', 'text, text, boolean')
)
select
  function_name,
  identity_args,
  case
    when to_regprocedure(
      'public.' || function_name || '(' || identity_args || ')'
    ) is null then 'MISSING'
    else 'present'
  end as status
from expected
order by function_name;

with expected(table_name, trigger_name) as (
  values
    ('team_applications', 'team_applications_set_review_metadata'),
    ('approval_requests', 'approval_requests_set_review_metadata'),
    ('lab_experiments', 'lab_experiments_guard_permissions'),
    ('gallery_media', 'gallery_media_guard_review_fields'),
    ('user_roles', 'user_roles_guard_last_super_admin'),
    ('approval_requests', 'approval_requests_guard_update')
)
select
  e.table_name,
  e.trigger_name,
  case when t.oid is null then 'MISSING' else 'present' end as status,
  case when t.oid is null then null else pg_get_triggerdef(t.oid) end as definition
from expected e
left join pg_class c
  on c.relnamespace = 'public'::regnamespace
 and c.relname = e.table_name
left join pg_trigger t
  on t.tgrelid = c.oid
 and t.tgname = e.trigger_name
 and not t.tgisinternal
order by e.table_name;

select
  'auth.users' as table_name,
  'techroots_handle_new_auth_user' as trigger_name,
  case when t.oid is null then 'MISSING' else 'present' end as status,
  case when t.oid is null then null else pg_get_triggerdef(t.oid) end as definition
from (select to_regclass('auth.users') as auth_users_oid) a
left join pg_trigger t
  on t.tgrelid = a.auth_users_oid
 and t.tgname = 'techroots_handle_new_auth_user'
 and not t.tgisinternal;

with expected(table_name) as (
  values
    ('profiles'), ('roles'), ('user_roles'), ('schools'), ('workshops'),
    ('curriculum_sessions'), ('team_members'), ('projects'), ('gallery_albums'),
    ('gallery_media'), ('resources'), ('attendance'), ('feedback'),
    ('school_requests'), ('volunteer_applications'), ('enquiries'),
    ('certificates'), ('site_settings'), ('page_content'), ('activity_logs'),
    ('lab_categories'), ('lab_experiments'), ('lab_components'), ('lab_templates'),
    ('lab_challenges'), ('lab_questions'), ('lab_translations'), ('lab_settings'),
    ('permissions'), ('role_permissions'), ('user_permissions'), ('team_applications'),
    ('approval_requests'), ('audit_logs')
)
select
  e.table_name,
  case
    when c.oid is null then 'MISSING'
    when c.relrowsecurity then 'enabled'
    else 'DISABLED'
  end as rls_status,
  coalesce(c.relforcerowsecurity, false) as force_rls
from expected e
left join pg_class c
  on c.relnamespace = 'public'::regnamespace
 and c.relname = e.table_name
 and c.relkind in ('r', 'p')
order by e.table_name;

with expected(table_name, policy_name) as (
  values
    ('profiles', 'Users read own profile'),
    ('profiles', 'Users update own profile'),
    ('roles', 'Roles readable by role managers'),
    ('user_roles', 'Users read own role assignments'),
    ('permissions', 'Permissions readable by managers'),
    ('role_permissions', 'Role permissions readable by managers'),
    ('user_permissions', 'Users read own permissions'),
    ('schools', 'Published schools are public'),
    ('schools', 'Authorized users manage schools'),
    ('team_members', 'Published team is public'),
    ('team_members', 'Authorized users manage team'),
    ('projects', 'Published projects are public'),
    ('projects', 'Authorized users manage projects'),
    ('resources', 'Published resources are public'),
    ('resources', 'Authorized users manage resources'),
    ('gallery_media', 'Approved media is public'),
    ('gallery_albums', 'Published gallery albums are public'),
    ('gallery_albums', 'Authorized users manage gallery albums'),
    ('gallery_media', 'Authorized users upload gallery media'),
    ('gallery_media', 'Authorized users review gallery media'),
    ('school_requests', 'Public submit school requests'),
    ('school_requests', 'Authorized users manage school requests'),
    ('volunteer_applications', 'Public submit volunteer applications'),
    ('volunteer_applications', 'Authorized users manage volunteer applications'),
    ('workshops', 'Authorized users manage workshops'),
    ('curriculum_sessions', 'Published curriculum is public'),
    ('curriculum_sessions', 'Authorized users manage curriculum'),
    ('attendance', 'Authorized users manage attendance'),
    ('feedback', 'Authorized users manage feedback'),
    ('certificates', 'Authorized users manage certificates'),
    ('enquiries', 'Authorized users manage enquiries'),
    ('enquiries', 'Public submit enquiries'),
    ('page_content', 'Published page content is public'),
    ('page_content', 'Authorized users manage page content'),
    ('site_settings', 'Authorized users manage site settings'),
    ('activity_logs', 'Authorized users read activity logs'),
    ('audit_logs', 'Authorized users read audit logs'),
    ('lab_categories', 'Public reads published lab categories'),
    ('lab_experiments', 'Public reads published lab experiments'),
    ('lab_components', 'Public reads published lab components'),
    ('lab_templates', 'Public reads published lab templates'),
    ('lab_challenges', 'Public reads published lab challenges'),
    ('lab_questions', 'Public reads questions for published experiments'),
    ('lab_translations', 'Public reads translations for published content'),
    ('lab_categories', 'Lab editors manage categories'),
    ('lab_experiments', 'Lab editors read experiments'),
    ('lab_experiments', 'Lab editors create draft experiments'),
    ('lab_experiments', 'Lab editors update experiments'),
    ('lab_components', 'Lab editors manage components'),
    ('lab_templates', 'Lab editors manage templates'),
    ('lab_challenges', 'Lab editors manage challenges'),
    ('lab_questions', 'Lab editors manage questions'),
    ('lab_translations', 'Lab editors manage translations'),
    ('lab_settings', 'Lab admins manage settings'),
    ('team_applications', 'Public submit team applications'),
    ('team_applications', 'Authorized users read team applications'),
    ('team_applications', 'Authorized users review team applications'),
    ('approval_requests', 'Users submit own approval requests'),
    ('approval_requests', 'Users read own or assigned approval requests'),
    ('approval_requests', 'Authorized users review approval requests')
)
select
  e.table_name,
  e.policy_name,
  case when p.oid is null then 'MISSING' else 'present' end as status,
  case when c.oid is null then null else c.relrowsecurity end as rls_enabled
from expected e
left join pg_class c
  on c.relnamespace = 'public'::regnamespace
 and c.relname = e.table_name
 and c.relkind in ('r', 'p')
left join pg_policy p
  on p.polrelid = c.oid
 and p.polname = e.policy_name
order by e.table_name, e.policy_name;

select
  column_name,
  data_type
from information_schema.columns
where table_schema = 'public'
  and table_name = 'public_schools'
order by ordinal_position;

select
  c.relname as table_name,
  p.polname as policy_name,
  p.polcmd as command,
  p.polpermissive as permissive,
  p.polroles::regrole[] as roles,
  pg_get_expr(p.polqual, p.polrelid) as using_expression,
  pg_get_expr(p.polwithcheck, p.polrelid) as check_expression
from pg_policy p
join pg_class c on c.oid = p.polrelid
where c.relnamespace = 'public'::regnamespace
  and c.relkind in ('r', 'p')
order by c.relname, p.polname;

select
  id,
  name,
  public as bucket_is_public,
  file_size_limit,
  allowed_mime_types
from storage.buckets
order by name;

select
  schemaname,
  tablename,
  policyname,
  roles,
  cmd,
  qual,
  with_check
from pg_policies
where schemaname = 'storage'
  and tablename = 'objects'
order by policyname;

select
  c.relname as table_name,
  c.relrowsecurity as rls_enabled,
  c.relforcerowsecurity as force_rls
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'storage'
  and c.relname = 'objects';

do $verify_techroots_data$
declare
  actual_count bigint;
  active_admin_count bigint;
  linked_admin_count bigint;
  confirmed_admin_count bigint;
  check_passed boolean;
  missing_permissions text[];
  missing_super_admin_permissions text[];
  expected_permission_codes text[] := array[
    'view_dashboard', 'manage_users', 'manage_roles', 'approve_members',
    'manage_permissions', 'manage_schools', 'manage_workshops',
    'manage_attendance', 'create_experiments', 'edit_experiments',
    'publish_experiments', 'manage_virtual_lab', 'upload_gallery_images',
    'approve_gallery_images', 'manage_learning_resources', 'view_reports',
    'export_reports', 'manage_website_settings', 'view_audit_logs'
  ];
begin
  if to_regclass('public.roles') is null then
    raise notice 'FAIL: default roles - public.roles is missing';
  else
    execute
      'select count(*) from public.roles where name = any($1)'
      into actual_count
      using array[
        'super_admin', 'administrator', 'team_lead', 'trainer',
        'volunteer', 'student', 'program_coordinator', 'content_manager'
      ]::text[];
    check_passed := actual_count = 8;
    raise notice '%: default roles (% of 8 present)',
      case when check_passed then 'PASS' else 'FAIL' end, actual_count;
  end if;

  if to_regclass('public.permissions') is null then
    raise notice 'FAIL: permission catalog - public.permissions is missing';
  else
    execute
      'select array_agg(expected.code order by expected.code)
       from unnest($1::text[]) as expected(code)
       left join public.permissions p on p.code = expected.code
       where p.code is null'
      into missing_permissions
      using expected_permission_codes;
    check_passed := missing_permissions is null;
    raise notice '%: expected permission codes; missing: %',
      case when check_passed then 'PASS' else 'FAIL' end,
      coalesce(array_to_string(missing_permissions, ', '), 'none');
  end if;

  if to_regclass('public.role_permissions') is null
    or to_regclass('public.roles') is null
    or to_regclass('public.permissions') is null
  then
    raise notice 'FAIL: Super Admin default permission mapping - required table is missing';
  else
    execute
      'select array_agg(expected.code order by expected.code)
       from unnest($1::text[]) as expected(code)
       left join public.roles r on r.name = $2
       left join public.role_permissions rp
         on rp.role_id = r.id and rp.permission_code = expected.code
       where rp.permission_code is null'
      into missing_super_admin_permissions
      using expected_permission_codes, 'super_admin';
    check_passed := missing_super_admin_permissions is null;
    raise notice '%: expected Super Admin permission mappings; missing: %',
      case when check_passed then 'PASS' else 'FAIL' end,
      coalesce(array_to_string(missing_super_admin_permissions, ', '), 'none');
  end if;

  if to_regclass('public.curriculum_sessions') is null then
    raise notice 'FAIL: curriculum seed - public.curriculum_sessions is missing';
  else
    execute 'select count(*) from public.curriculum_sessions'
      into actual_count;
    check_passed := actual_count >= 10;
    raise notice '%: curriculum seed (% records; expected at least 10)',
      case when check_passed then 'PASS' else 'FAIL' end, actual_count;
  end if;

  if to_regclass('public.lab_categories') is null then
    raise notice 'FAIL: Virtual Lab category seed - public.lab_categories is missing';
  else
    execute 'select count(*) from public.lab_categories'
      into actual_count;
    check_passed := actual_count >= 6;
    raise notice '%: Virtual Lab category seed (% records; expected at least 6)',
      case when check_passed then 'PASS' else 'FAIL' end, actual_count;
  end if;

  if to_regclass('public.lab_experiments') is null then
    raise notice 'FAIL: Virtual Lab experiment seed - public.lab_experiments is missing';
  else
    execute 'select count(*) from public.lab_experiments'
      into actual_count;
    check_passed := actual_count >= 6;
    raise notice '%: Virtual Lab experiment seed (% records; expected at least 6)',
      case when check_passed then 'PASS' else 'FAIL' end, actual_count;

    if to_regclass('public.lab_categories') is null then
      raise notice 'FAIL: seeded experiments linked to categories - public.lab_categories is missing';
    else
      execute
        'select count(*)
         from public.lab_experiments e
         join public.lab_categories c on c.id = e.category_id
         where e.slug = any($1)'
        into actual_count
        using array[
          'ohms-law', 'led-resistor', 'voltage-divider',
          'logic-gates', 'ldr-streetlight', 'robot-obstacle-course'
        ]::text[];
      check_passed := actual_count = 6;
      raise notice '%: seeded experiments linked to categories (% of 6)',
        case when check_passed then 'PASS' else 'FAIL' end, actual_count;
    end if;
  end if;

  if to_regclass('public.lab_components') is null then
    raise notice 'FAIL: Virtual Lab component seed - public.lab_components is missing';
  else
    execute 'select count(*) from public.lab_components'
      into actual_count;
    check_passed := actual_count >= 7;
    raise notice '%: Virtual Lab component seed (% records; expected at least 7)',
      case when check_passed then 'PASS' else 'FAIL' end, actual_count;
  end if;

  if to_regclass('public.user_roles') is null
    or to_regclass('public.roles') is null
    or to_regclass('auth.users') is null
    or to_regclass('public.profiles') is null
  then
    raise notice 'FAIL: active Super Admin assignment - a required table is missing';
  else
    execute
      'select count(*)
       from public.user_roles ur
       join public.roles r on r.id = ur.role_id
       where r.name = $1 and ur.active'
      into active_admin_count
      using 'super_admin';
    execute
      'select count(*)
       from public.user_roles ur
       join public.roles r on r.id = ur.role_id
       join public.profiles p on p.id = ur.user_id
       join auth.users u on u.id = ur.user_id
       where r.name = $1 and ur.active'
      into linked_admin_count
      using 'super_admin';
    execute
      'select count(*)
       from public.user_roles ur
       join public.roles r on r.id = ur.role_id
       join public.profiles p on p.id = ur.user_id
       join auth.users u on u.id = ur.user_id
       where r.name = $1 and ur.active and u.email_confirmed_at is not null'
      into confirmed_admin_count
      using 'super_admin';
    if confirmed_admin_count > 0 then
      raise notice 'PASS: active Super Admin linked to a confirmed Auth user and profile (% active, % linked, % confirmed)',
        active_admin_count, linked_admin_count, confirmed_admin_count;
    elsif active_admin_count = 0 then
      raise notice 'PENDING: no active Super Admin yet; complete the owner-only bootstrap in docs/SECURITY.md';
    elsif linked_admin_count > 0 then
      raise notice 'FAIL: active Super Admin is linked but the account email is not confirmed (% active, % linked)',
        active_admin_count, linked_admin_count;
    else
      raise notice 'FAIL: active Super Admin role assignment exists but is not linked to both Auth user and profile (% active, % fully linked)',
        active_admin_count, linked_admin_count;
    end if;
  end if;
end;
$verify_techroots_data$;

-- Student Portal migration verification. This section is read-only.
with expected(table_name) as (
  values
    ('portal_admin_slots'), ('portal_schools'), ('portal_students'),
    ('portal_topics'), ('portal_schedule'), ('portal_resources')
)
select
  e.table_name,
  case when c.oid is null then 'MISSING' else 'present' end as status,
  case
    when c.oid is null then null
    when c.relrowsecurity then 'enabled'
    else 'DISABLED'
  end as rls_status
from expected e
left join pg_class c
  on c.relnamespace = 'public'::regnamespace
 and c.relname = e.table_name
 and c.relkind in ('r', 'p')
order by e.table_name;

with expected(function_name) as (
  values ('portal_admin'), ('portal_access'), ('portal_register')
)
select
  function_name,
  case
    when to_regprocedure('public.' || function_name || '()') is null
      then 'MISSING'
    else 'present'
  end as status
from expected
order by function_name;

with expected(schema_name, table_name, policy_name) as (
  values
    ('public', 'portal_schools', 'admin_manage'),
    ('public', 'portal_schools', 'own_school'),
    ('public', 'portal_students', 'admin_manage'),
    ('public', 'portal_students', 'own_student'),
    ('public', 'portal_topics', 'admin_manage'),
    ('public', 'portal_topics', 'approved_read'),
    ('public', 'portal_schedule', 'admin_manage'),
    ('public', 'portal_schedule', 'approved_read'),
    ('public', 'portal_resources', 'admin_manage'),
    ('public', 'portal_resources', 'approved_read'),
    ('public', 'team_members', 'portal_team_public'),
    ('public', 'team_members', 'portal_team_admin'),
    ('storage', 'objects', 'portal_resource_admin'),
    ('storage', 'objects', 'portal_resource_read')
)
select
  e.schema_name,
  e.table_name,
  e.policy_name,
  case when p.policyname is null then 'MISSING' else 'present' end as status
from expected e
left join pg_policies p
  on p.schemaname = e.schema_name
 and p.tablename = e.table_name
 and p.policyname = e.policy_name
order by e.schema_name, e.table_name, e.policy_name;

select
  'auth.users' as table_name,
  'portal_registration' as trigger_name,
  case when t.oid is null then 'MISSING' else 'present' end as status
from (select to_regclass('auth.users') as auth_users_oid) a
left join pg_trigger t
  on t.tgrelid = a.auth_users_oid
 and t.tgname = 'portal_registration'
 and not t.tgisinternal;

do $verify_portal_admin_slots$
declare
  actual_slots bigint;
  first_slot integer;
  last_slot integer;
  assigned_slots bigint;
  valid_assignments bigint;
  unassigned_admin_roles bigint;
  active_admin_roles bigint;
begin
  if to_regclass('public.portal_admin_slots') is null then
    raise notice 'FAIL: Student Portal Super Admin slots table is missing';
    return;
  end if;

  execute
    'select count(*), min(slot), max(slot),
            count(*) filter (where user_id is not null)
     from public.portal_admin_slots'
    into actual_slots, first_slot, last_slot, assigned_slots;
  if actual_slots = 5 and first_slot = 1 and last_slot = 5 then
    raise notice 'PASS: exactly five Super Admin slots exist';
  else
    raise notice 'FAIL: expected five Super Admin slots numbered 1–5; found %',
      actual_slots;
  end if;

  if to_regclass('public.user_roles') is null
    or to_regclass('public.roles') is null
    or to_regclass('auth.users') is null
  then
    raise notice 'FAIL: cannot verify assigned Super Admin slots; role/Auth table is missing';
    return;
  end if;

  execute
    'select count(*)
     from public.portal_admin_slots s
     join public.user_roles ur
       on ur.user_id = s.user_id and ur.active
     join public.roles r
       on r.id = ur.role_id and r.name = $1
     join auth.users u
       on u.id = s.user_id and u.email_confirmed_at is not null'
    into valid_assignments
    using 'super_admin';
  if valid_assignments = assigned_slots then
    raise notice 'PASS: every occupied slot links to an active Super Admin with confirmed email (% occupied)',
      assigned_slots;
  else
    raise notice 'FAIL: occupied slots without a confirmed active Super Admin (% of % valid)',
      valid_assignments, assigned_slots;
  end if;

  execute
    'select count(*)
     from public.user_roles ur
     join public.roles r on r.id = ur.role_id
     where r.name = $1 and ur.active
       and not exists (
         select 1 from public.portal_admin_slots s where s.user_id = ur.user_id
       )'
    into unassigned_admin_roles
    using 'super_admin';
  execute
    'select count(*)
     from public.user_roles ur
     join public.roles r on r.id = ur.role_id
     where r.name = $1 and ur.active'
    into active_admin_roles
    using 'super_admin';
  if unassigned_admin_roles = 0 and active_admin_roles <= 5 then
    raise notice 'PASS: active Super Admin role assignments fit the five authorized slots';
  else
    raise notice 'FAIL: % active Super Admin role assignment(s) lack a slot; % active role(s) total',
      unassigned_admin_roles, active_admin_roles;
  end if;

  if has_table_privilege('anon', 'public.portal_admin_slots', 'SELECT')
    or has_table_privilege('authenticated', 'public.portal_admin_slots', 'SELECT')
  then
    raise notice 'FAIL: portal_admin_slots is directly readable through the client API';
  else
    raise notice 'PASS: portal_admin_slots is not directly readable through the client API';
  end if;
end;
$verify_portal_admin_slots$;
