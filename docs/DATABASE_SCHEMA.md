# Database schema

The canonical fresh-install schema is defined by the ordered SQL migrations in `supabase/migrations/`. The one-file SQL Editor installer embeds the original three migrations in order and then runs the compatible seed data. It targets a fresh `public` schema and refuses to overwrite any recognized TechRoots schema object. The project owner reports that the installer was run and all 34 tables installed; verify the live state with `supabase/VERIFY_DATABASE.sql`. The newer additive security migration is separate and has not been applied.

## Expected tables

| Area | Tables | Count |
| --- | --- | ---: |
| Core application | `profiles`, `roles`, `user_roles`, `schools`, `workshops`, `curriculum_sessions`, `team_members`, `projects`, `gallery_albums`, `gallery_media`, `resources`, `attendance`, `feedback`, `school_requests`, `volunteer_applications`, `enquiries`, `certificates`, `site_settings`, `page_content`, `activity_logs` | 20 |
| Virtual Lab | `lab_categories`, `lab_experiments`, `lab_components`, `lab_templates`, `lab_challenges`, `lab_questions`, `lab_translations`, `lab_settings` | 8 |
| Secure RBAC and approvals | `permissions`, `role_permissions`, `user_permissions`, `team_applications`, `approval_requests`, `audit_logs` | 6 |
| **Total** | | **34** |

The migrations are the source of truth for every column and PostgreSQL type. They use UUID primary keys for entity records, `timestamptz` audit/update times, `jsonb` for structured content and simulator configuration, arrays for multi-value curriculum/component data, and two enums: `publication_status` (`draft`, `published`, `archived`) and `workshop_status` (`Planned`, `Permission Pending`, `Confirmed`, `Scheduled`, `In Progress`, `Completed`, `Postponed`, `Cancelled`). Constraints include unique slugs/role names, valid publication and workflow states, positive durations/versions, JSON shape checks, and non-negative attendance counts.

## Main relationships

- `profiles.id`, `user_roles.user_id`, and `user_permissions.user_id` reference `auth.users.id`; role assignment rows reference `roles.id`.
- `role_permissions` joins `roles` to `permissions`.
- Workshops, attendance, certificates, and gallery albums can reference schools/workshops. Gallery media belongs to an album; lab experiments can belong to a category; questions/challenges/translations can reference experiments.
- `team_applications`, `approval_requests`, `audit_logs`, and application review metadata link actors/reviewers to Auth users where applicable.
- Core and RBAC user references cascade only where a user-owned association should disappear with the Auth account; reviewer/audit references use `SET NULL` to preserve records.

## Functions, triggers, and authorization

- `has_role`, `has_permission`, and `can_review_approval_request` are stable security-definer checks with an empty function search path and restricted execute grants.
- Role and individual permission changes use `admin_set_user_role`, `admin_set_user_permission`, and `admin_set_role_permission`; each requires the appropriate authorization and writes an audit event.
- Review metadata is assigned by database triggers. The `user_roles` trigger prevents deactivating/removing the last active Super Admin.
- The Virtual Lab experiment trigger requires publishing permission for publication-state changes. A no-JWT SQL Editor/database-owner session can seed the shipped published experiments; an API request without an authorized user cannot use this bypass.
- The fresh-install migration definitions enable RLS on all 34 application tables. Public select policies are limited to published content and consent-approved media; public form policies allow only the intended submissions. RBAC tables have no client write policies. Live RLS state must be confirmed by the verifier.
- The separate additive security migration adds the `public_schools` privacy projection, tighter gallery insert/review enforcement, approval-request immutable-field protections, an Auth-user profile trigger, and a permission-checked dashboard summary RPC. These protections are not active remotely until that migration is applied and verified.

## Authentication and frontend integration

The frontend creates the Supabase client from `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`; `VITE_SITE_URL` configures the app's site URL. These variables are present in the local environment, but their values are intentionally not documented or printed. Never use a service-role/secret key in a `VITE_` variable.

There is no generated Supabase `Database` TypeScript type in the current project; app database calls use the client without generated schema typing. Existing query paths include published Virtual Lab categories/experiments, admin experiment reads and role checks, and public school/volunteer submissions. The migration definitions and `VERIFY_DATABASE.sql` should be kept in sync with any later typed-client generation.

## Storage

The schema has `storage_path` fields in `resources` and `gallery_media`, but the frontend currently has no Supabase Storage calls. The migrations do not create buckets or `storage.objects` policies. The read-only verifier reports existing bucket/object policy metadata; Storage setup and student image consent enforcement still require explicit review before uploads are implemented.

## Seed data

`supabase/seed.sql` seeds 10 curriculum sessions, 6 Virtual Lab categories, 6 experiments, and 7 components. It avoids duplicate slugs and duplicate curriculum titles, uses the database publication enum, and does not fabricate schools, outcomes, or impact statistics. Migration 3 seeds 8 default roles, 19 permissions, and default role-permission mappings.

## Installation and verification

Run [SUPABASE_SETUP.md](../SUPABASE_SETUP.md). The project owner reports the fresh installer has already run; do not rerun it. Run `supabase/VERIFY_DATABASE.sql` read-only to check the live schema, policies, seed data, Storage metadata, and active Super Admin/Auth/profile linkage. The additive hardening migration and the Super Admin provisioning script require owner review and execution in the intended project's SQL Editor; neither has been applied by this local work.

Database policy/auth integration tests require a local Supabase/PostgreSQL environment. The current Windows environment has no Supabase CLI, Docker, or `psql`; see the test limitations in [IMPLEMENTATION_STATUS.md](../IMPLEMENTATION_STATUS.md).
