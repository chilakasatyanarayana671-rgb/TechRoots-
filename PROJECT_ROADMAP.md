# TechRoots project roadmap

## Phase 1 — Verify the existing Supabase installation

**Status: Pending owner-side verification.** The project owner reports that the original installer completed and all 34 tables are installed. Local read-only requests confirmed that the configured Auth health endpoint and one published Virtual Lab category are reachable, but they do not prove the configured project reference, complete schema, RLS state, or an account's role.

- Confirm the local `VITE_SUPABASE_URL` project reference matches the intended Supabase Dashboard project.
- Run `supabase/VERIFY_DATABASE.sql` in SQL Editor and review table/RLS, policy, seed, Storage metadata, and Super Admin results.
- If hardening checks are absent, review and approve `supabase/migrations/20261206102000_secure_data_access.sql` before applying it.
- Confirm the intended Auth user's email and UUID in **Authentication → Users**. Use `supabase/CONFIGURE_SUPER_ADMIN.sql` only if the existing assignment needs provisioning.
- Test the real login, logout, reset flow, session refresh, dashboard read, and one authorized/unauthorized operation. Do not share passwords or secret keys.

## Phase 2 — Complete administrator workflows

**Status: Partial / pending.** The dashboard shell is connected to an aggregate database RPC, but that RPC requires the additive migration. Virtual Lab experiment administration has a working data-management screen and permission check. Most other admin areas remain shells or placeholders.

Implement and test database-backed workflows, enforcing every permission with RLS or trusted database functions:

| Module | Current status |
| --- | --- |
| Dashboard overview | Partial: UI uses the aggregate RPC; RPC is pending migration and live verification. |
| User management | Pending: no database-backed management UI. |
| Team management | Pending: no database-backed management UI. |
| Administrator management | Pending: no invitation/administrator UI. |
| Role management | Partial: schema and protected RPC exist; management UI is pending. |
| Individual permissions | Partial: schema and protected RPC exist; management UI is pending. |
| Approval requests | Partial: tables and policy framework exist; additive trigger hardening and review UI are pending. |
| Schools | Partial: public-facing page/schema exist; admin CRUD is a placeholder. |
| Workshops | Pending: admin CRUD is a placeholder. |
| Attendance | Pending: table/schema exists; admin workflow is a placeholder. |
| Student participation | Pending: no complete management workflow or role-specific verification. |
| Gallery and images | Partial: public display/schema exist; review UI, Storage policies, upload flow, and consent verification are pending. |
| Learning resources | Partial: public-facing content exists; admin management is a placeholder. |
| Virtual Lab experiments | Partial: experiment CRUD screen and database role checks exist; real-user/RLS verification is pending. |
| Website settings | Pending: admin CRUD is a placeholder. |
| Reports | Pending: only the dashboard aggregate is prepared; report UI/export is not implemented. |
| Audit logs | Partial: schema and read policy exist; admin viewer is pending. |

Keep the last active Super Admin protected and add tests for both allowed and denied operations.

## Phase 3 — Privacy, storage, and abuse controls

**Status: Pending.** The app currently has no Storage upload workflow.

- Design private buckets and signed-access policies before enabling uploads.
- Enforce student image consent at the database and Storage-policy layers.
- Add upload type/size validation and orphan cleanup.
- Add server-side rate limiting and spam protections for public forms.
- Review production security headers and redirect allowlists.

## Phase 4 — Quality and product expansion

**Status: In progress.**

- Add repeatable local Supabase/PostgreSQL integration tests for RLS, triggers, role permissions, and approval transitions.
- Test Super Admin, Administrator, Team Lead, Trainer, Volunteer, Student, and anonymous access.
- Expand the Virtual Lab experiment catalog and component reference data.
- Continue English/Telugu localization and accessibility checks.
- Build the circuit-graph editor and a restricted educational code simulator only after a separate safety and execution-isolation design review.

## Current implementation boundaries

- Email login, registration, account page, and password-reset route exist; live real-user authentication flows have not been independently tested.
- Auth health and one public database read succeeded from the configured local endpoint. Full database connectivity, writes, and the exact remote project identity remain unverified.
- The database installer is reported applied by the owner; the read-only verifier still needs to be run in Supabase SQL Editor.
- The new additive hardening migration and Super Admin provisioning script are local deliverables only. No remote database mutation was performed.
- Current Storage bucket/policies and student-consent enforcement are unverified; no frontend Storage calls exist.
