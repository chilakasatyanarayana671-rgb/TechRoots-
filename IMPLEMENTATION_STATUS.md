# Implementation Status

## Completed

- React, TypeScript and Vite project setup
- Tailwind CSS integration and responsive design system
- Public routes for all primary outreach areas
- Four-hour curriculum timeline and 240-minute source data
- Proposed project library
- Honest empty states for unverified schools, team, media and impact
- Supabase client with graceful configuration fallback
- Initial PostgreSQL migration with core tables, publication fields and RLS helpers
- Default 240-minute curriculum seed
- SPA rewrite for Vercel
- 28 Vitest tests passing in the current Student Portal candidate
- Production build passing

## Remaining integration work

- Run the read-only verifier, review/apply the pending additive security migration, and verify or provision the first Super Admin
- Complete authenticated admin CRUD for every module
- Add storage buckets, signed URLs and upload validation
- Finish server-side rate limiting and spam protection
- Add complete role and invitation workflows
- Implement Recharts analytics and PDF certificates
- Expand English/Telugu localization
- Run browser, database-policy and production integration tests
- Extend fully reviewed Telugu translations to all experiments and help content

## Virtual Lab extension

- Added lazily loaded `/virtual-lab` category and experiment routes
- Implemented ideal DC Ohm, series/parallel, divider and LED calculations
- Implemented seven logic gates with generated truth tables
- Added a restricted single-series-loop builder with run validation, undo, local save/load and validated JSON import/export
- Added simulated sensor models, threshold automation, a fixed-template microcontroller example, 2D robot motion/collision and local challenges
- Added lab tables, publication RLS, and lab content admin navigation entry
- Added a Super Admin / Content Manager gated lab experiment CRUD screen with fixed template choices
- Added a persisted English/Telugu introductory-summary toggle
- Added simulation architecture and user guidance documents
- General SPICE/MNA, electrical transients, real AVR emulation, executable code, full lab content management beyond experiments and complete Telugu translation remain unimplemented

## Secure data and RBAC phase

- Added an additive migration for role/permission catalogs, team applications, approval requests and audit logs
- Added database-side permission checks and protected role/permission RPCs
- Added a last-active-Super-Admin guard and review metadata enforcement
- Enabled RLS across application tables and tightened published gallery access to consent-approved media in published albums
- Restricted gallery uploaders to insert-only access; approval, consent and soft-delete changes require the gallery approval permission and are also guarded by a trigger
- Added a transaction-wrapped, preflighted one-file SQL Editor installer and a read-only database verifier
- Made seed inserts safe to repeat and allowed SQL Editor/database-owner seeding of published lab examples without granting an API authorization bypass
- Added fresh-project setup instructions, a complete schema inventory, and a first-Super-Admin provisioning script that checks a confirmed Auth UUID/email pair, links a profile, and writes an audit event
- The project owner reports that the combined installer has been run and all 34 tables are installed. This has not been independently confirmed through SQL
- The configured Auth health endpoint is reachable. Current anonymous PostgREST requests to the Student Portal and legacy Virtual Lab tables are denied; this does not verify authenticated access or migration state. No remote SQL, Auth login, or database write was run
- The local `20261206102000_secure_data_access.sql` migration is present; its current remote application status is unknown and must be checked with the read-only verifier
- Replaced fabricated dashboard metrics with a database RPC and explicit loading/error states; the RPC requires the additive migration

## Database validation status

- Static review confirms the fresh-schema installer embeds the core migration, Virtual Lab migration, secure RBAC migration, and seed in the required order, within one transaction
- The installer preflight aborts if expected TechRoots tables, enum types, or functions already exist; it does not drop objects or delete rows
- The read-only verifier checks all 34 expected tables, functions, triggers, RLS status, default roles and permissions, seed counts, and active Super Admin/Auth/profile linkage. It must still be run in the target project's SQL Editor
- Database execution and authorization integration tests were not possible in the current Windows environment: Supabase CLI, Docker, and `psql` are unavailable
- The application has no generated Supabase `Database` TypeScript types. The Student Portal now uses private Supabase Storage for learning resources; upload and storage-policy integration remain untested.

## Account authentication

- Added email-based login/register pages and a restricted account session page
- Routed accounts with an authorized database role to the protected dashboard and regular accounts to their restricted account page
- Protected `/admin/*` routes from signed-out and unauthorized users; public registration does not assign application roles
- Added friendly Auth error messages, reset-email handling and a `/reset-password` route; the route guard follows Auth sign-out/session changes
- The Supabase client uses the SDK's persistent-session defaults. Auth health is reachable, but login, logout, session refresh/expiry, email confirmation, and password reset have not been tested with a real user

## Student login and approval repair

- Root cause addressed in the application: student login previously relied on a single access RPC and did not separately fetch the latest student profile or school status. It also lacked explicit email-verification and pending/rejected/profile-missing messages, and did not refresh on browser focus/visibility events.
- Student login now calls `signInWithPassword`, checks email confirmation, refreshes `portal_access`, fetches the latest `portal_students` row and related `portal_schools.status`, redirects approved students to `/`, and keeps pending/rejected/unregistered users on the login/guard flow with specific messages.
- Valid sessions are restored by `getSession()`; focus and visibility changes refresh the latest database approval status. The login page includes a **Check Approval Status** action.
- Registration metadata now includes an explicit email redirect and the existing `portal_register` trigger is expected to create the student profile and UUID link. No manual UUID input is used.
- Added local additive migration `20261206120000_repair_student_portal.sql`. It recreates the registration trigger defensively, assigns the `student` role, repairs missing profiles, and backfills existing portal-student registrations without changing existing approval values.
- The additive migration has **not** been applied to Supabase. Remote application requires explicit owner approval and must be followed by read-only verification and authenticated account testing.
- 28 focused Vitest tests now pass, including password login, unconfirmed-email resend state, pending denial, rejected denial, approval-status refresh action, logout, and admin/student route separation.

## Complete website upgrade

- Replaced the thin student landing experience with a professional responsive dashboard shell, global English/Telugu controls, topic navigation, profile, progress, schedules, resources, and a technology-around-us demonstration page.
- Added original CSS/SVG-style in-browser conceptual demonstrations for automatic doors, streetlights, smart irrigation and traffic signals. These remain informational and do not emulate physical hardware experiments.
- Added real student profile and learning-progress routes. Progress completion calls `portal_touch_topic`; the new migration stores progress and language preferences under authenticated-row RLS.
- Added `portal_learning_progress` and `portal_student_preferences` migration design. Remote execution is still pending explicit owner approval.
- Added password visibility controls and signup verification-email resend support. Supabase Auth rate limits and real email delivery remain unverified.
- Added an authenticated learning topic page with last-access and completion persistence; actual topic content is sourced only from published `portal_topics` records.
- Production build passes and 28 Vitest tests pass. Live multi-account registration, email confirmation, school approval, student approval, RLS, Storage and browser account workflows remain unverified.

## Learning resource uploads

- The Seminar Classroom section was removed.
- Super Admin learning-resource management supports PDF and PowerPoint uploads through the existing private `portal-resources` Storage bucket.
- Browser validation accepts PDF, PPT and PPTX files up to 10 MB.
- Approved students receive signed private links only for published resources.
- Additive migration `20261206140000_resource_upload_pdf_ppt.sql` updates the Storage bucket allowed MIME types for PDF and PowerPoint files. Remote application requires explicit approval.

## Meet Our Team host profiles

- Super Admin Team management now includes host photograph, English and Telugu qualifications, bilingual designation/role, bilingual biography and display order.
- Team photographs use the private-admin/public-read `team-photos` Storage bucket and are limited to JPG, PNG or WebP up to 5 MB.
- The database migration limits active Team profiles to exactly five host profiles.
- The public Team page displays real published database profiles as profile cards. No host names or qualifications are invented.
- Additive migration `20261206141000_team_profiles_images.sql` is prepared but not applied remotely.

## Remaining upgrade phases

1. Review and approve the additive security migration, run it in Supabase SQL Editor, then run `VERIFY_DATABASE.sql`.
2. Verify/provision the intended Super Admin using `CONFIGURE_SUPER_ADMIN.sql`; complete an interactive login and dashboard test.
3. Implement database-backed administration for users/roles, approvals, schools, workshops, attendance, gallery, resources, settings, reports and audit logs.
4. Add private storage, upload validation, server-side rate limiting, production headers and automated database/RLS tests.
5. Expand the experiment catalog and component reference data; then build the circuit-graph editor and restricted educational code simulator.

## Known limitations

- Most pre-existing admin modules remain management shells; the Virtual Lab experiment module has its own Supabase sign-in and role check
- Public forms do not use server-side rate limiting until Supabase functions are deployed
- School and impact records remain empty until verified data is entered
- External credentials are not present and must not be fabricated
- `npm run lint` exits successfully with React warnings; see the current verification section below for the latest count
- The current Student Portal production build emits 218.89 kB and 299.49 kB JavaScript chunks (uncompressed), with no Vite size warning
- The endpoint's project reference has not been compared with the Supabase Dashboard; confirm `VITE_SUPABASE_URL` targets the intended project without sharing its key

## Student portal integration candidate
See PORTAL_SETUP.md for changes, setup and validation limitations. New route shell and additive student portal migration are supplied; live integration and security acceptance remain pending.

## Current Windows verification — 2026-12-06

This section supersedes earlier route, test-count, build-size, and connectivity observations in this document.

### Project and environment

- The current Student Portal implementation is `D:\TechRoots_Student_Portal\TechRoots`. It includes the Student Portal routes, `PORTAL_SETUP.md`, and migration `20261206113000_student_portal.sql`; `D:\TechRoots` is the earlier implementation. Neither project was overwritten or deleted.
- The candidate's missing `.env` was copied from `D:\TechRoots` as directed by `PORTAL_SETUP.md`. It contains the expected `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_SITE_URL`; values were not printed. The frontend key was not identified as a service-role/secret key.
- Node.js is installed at `C:\Program Files\nodejs\node.exe` (v26.14.0); npm is v11.21.3. The locked Vite 8.4.1 and Vitest 5.1.2 engine ranges support this runtime.
- The persistent Machine and User PATH entries already contain `C:\Program Files\nodejs`; the User PATH also contains `%APPDATA%\npm`. The VS Code process had a stale PATH that omitted those entries. Tool commands refreshed their process PATH without deleting or replacing existing PATH entries. Restart VS Code or open a fresh terminal after restarting it to refresh the inherited PATH.
- To refresh an already-open PowerShell process manually, rebuild its PATH from the persistent values: `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')`.
- `npm ci` completed in the candidate: 264 packages installed and zero audit vulnerabilities reported. The candidate had no pre-existing `node_modules` to clean. No `node.exe` project processes were running when checked; no process was stopped, and the earlier `D:\TechRoots\node_modules` was left untouched.

### Supabase and database status

- Supabase Auth health returned HTTP 200 using the configured public client key. Read-only PostgREST requests for each of the six Student Portal table names returned HTTP 401 / PostgreSQL code `42501` for the anonymous role. This confirms endpoint responses and denied anonymous access, not authenticated connectivity or complete schema/policy correctness.
- The local migration set contains the original 34-table schema, Virtual Lab, RBAC, secure-data-access, and Student Portal migrations. The local read-only verifier now checks the six portal tables, their RLS state, portal functions/policies/registration trigger, and the five slot rows and assignments.
- Remote SQL verification was not run. The actual 34-table inventory, migration history, RLS/function/trigger definitions, five populated slot rows, and user-to-slot assignment remain unverified. No remote migration or account configuration was performed.

### Authentication and portal

- Password login calls `signInWithPassword`; it does not call signup or OTP. Authorized Super Admin sessions now redirect to `/admin`; other approved students go to the learning dashboard. Logout errors are displayed instead of silently appearing successful.
- Static route review confirms registration for classes 8–10, English/Telugu topic content, an informational Virtual Lab, and manual school/student approval plus schedule/resource editing in the admin UI. The public team route reads published profiles only; no fabricated profiles, physical experiments, or automatic timetables were added.
- Focused UI tests cover public login/registration, password-only login, student registration metadata, Super Admin routing, pending-student learning-data denial, approved-student admin denial, and logout.
- The actual Auth user's existence, email confirmation, profile, active role, assigned slot, and live login/session/logout remain unverified because no account credentials or privileged database access were available. Do not treat Super Admin login as ready until the SQL verifier and Supabase Dashboard checks pass.

### Checks and remaining work

- `npm ci`: passed; zero reported audit vulnerabilities.
- `npm run build`: passed TypeScript project checks and Vite production build.
- `npm test`: passed, 28 tests across four files.
- `npm run lint`: passed with eight existing React warnings (Fast Refresh, impure render-time Date, and state-in-effect/dependency warnings).
- Development server returned HTTP 200 at `http://127.0.0.1:5173/`; browser rendering verified the login and public team pages. No browser console errors were observed (Vite connection and React DevTools informational messages only).
- Remaining manual work: restart VS Code to refresh its inherited PATH; run `supabase/VERIFY_DATABASE.sql` in the correct Supabase SQL Editor; verify the intended Auth user and five slot assignments; apply no migration unless the verifier proves it missing and you explicitly approve; confirm Auth email settings before registration. Database/RLS integration, file upload, and authenticated browser workflows are not production-verified.

### Local startup

From PowerShell:

```powershell
Set-Location 'D:\TechRoots_Student_Portal\TechRoots'
npm.cmd run dev -- --host 127.0.0.1
```

The expected local URL is `http://127.0.0.1:5173/`.
