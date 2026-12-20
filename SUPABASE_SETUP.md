# Supabase setup for TechRoots

This guide initializes the TechRoots database without exposing credentials or making a remote change on your behalf.

## What caused the `curriculum_sessions` error?

`supabase/seed.sql` inserts curriculum rows into `curriculum_sessions`. That table is created by the initial schema migration, so running only the seed file (or running it before the migrations) results in PostgreSQL error `42P01`. The required order is:

1. `202612060715_initial_schema.sql`
2. `202612060735_virtual_lab.sql`
3. `202612060800_secure_rbac.sql`
4. `seed.sql`

For a fresh database, the combined installer performs that order in one transaction. The project owner reports that this installer has already been executed and all 34 tables installed. **Do not run the fresh-schema installer again.** Use only a reviewed additive migration for later changes.

## Check frontend connectivity configuration

The local `.env` was checked without printing values. `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_SITE_URL` are configured. The current site URL is `http://localhost:5173`, suitable for local development; set it to the deployed HTTPS origin before production builds so Auth emails redirect to the live site. The application uses only the URL and publishable/anon key in the browser. Do not copy `.env` values into a message, documentation, SQL, or screenshots. Never use a service-role or secret key in a `VITE_` variable.

## Initialize a fresh database with Supabase SQL Editor

**This section is only for a genuinely fresh database. Do not follow it for the already-installed TechRoots project.**

1. Sign in to the correct Supabase project and open **SQL Editor**.
2. Confirm this project has not already had any of the TechRoots migrations applied. The installer intentionally refuses partial or prior installs; it is not an upgrade script.
3. Open `supabase/TECHROOTS_DATABASE_SETUP.sql` from this project, copy the entire file into a new SQL Editor query, and run it once. If prompted to choose **Run and enable RLS** or **Run without RLS**, choose **Run without RLS**: the script explicitly enables RLS on all 34 application tables and aborts before commit if any table is missing RLS. This choice does not disable the script's RLS statements.
4. The editor may still show a destructive-operation warning because the secure migration replaces policies and triggers and updates a role constraint created earlier in the same transaction. These statements do not drop tables or delete existing rows. Review the fresh-schema precondition and use only this installer, not an edited or partial copy.
5. If the editor reports an error, do not run the seed separately. Save the error text (without credentials) and investigate the cause before retrying.
6. In a separate query, run all of `supabase/VERIFY_DATABASE.sql`. Review the table/function/trigger/RLS and policy result sets and the PASS/FAIL notices. A fresh setup should report 34 tables, seeded roles and permissions, the expected seed rows, and no active Super Admin until you provision one.
7. Follow the first-admin instructions in `docs/SECURITY.md`.

The installer does not create Auth accounts, change Auth settings, provision Storage buckets, or run the frontend. Supabase Auth is used for account UUIDs and the frontend client uses the configured environment variables.

## Pending hardening migration for the existing project

The local migration `supabase/migrations/20261206102000_secure_data_access.sql` is additive and transaction-wrapped. It changes grants and RLS policies and adds a safe public-school view, review/profile triggers, and a permission-checked dashboard RPC; it does not drop tables or delete existing records. Its current remote application status is unknown; verify it before considering any application.

1. Confirm the project reference in Supabase Dashboard matches the host configured by `VITE_SUPABASE_URL`; do not share the anon key.
2. Run `supabase/VERIFY_DATABASE.sql` in that project's SQL Editor and save the read-only output.
3. Review the entire migration. After explicit owner approval, run the file once in SQL Editor. Do not rerun the fresh-schema installer.
4. Rerun the verifier and check that the new view, functions, triggers, policies, and RLS states are present.

If SQL Editor reports an error, do not try a partial rerun; inspect the transaction result and verifier output first. This migration is a remote access-control change and must not be executed without approval.

The Student Portal's `/login` page uses Supabase email/password sign-in; `/signup` creates a pending student request and may send the configured confirmation email. Normal password login does not call signup or send an OTP. Enable email sign-up and configure confirmation settings only if public registration is intended. Public registration never grants an application role. Learning routes require an approved student status; `/admin` requires both an active `super_admin` role and an assigned slot. Database RLS remains authoritative regardless of client-side route guards.

## First administrator

In Supabase Dashboard, go to **Authentication → Users** and verify the intended account's UUID and email confirmation. The base-RBAC `supabase/CONFIGURE_SUPER_ADMIN.sql` script activates the role but does not assign a Student Portal slot. The Portal migration assigns existing active Super Admins during its run; after that migration, use `supabase/PORTAL_ADMIN_BOOTSTRAP.sql` with the verified UUID and an available slot if a new assignment is required. The bootstrap script rejects its zero-UUID/slot-0 sentinels. Neither script creates an Auth account or sets a password. Do not assign roles from browser code or run account-configuration SQL without approval.

The last active Super Admin is protected by a database trigger. Add and verify a second Super Admin before changing the first administrator's role or access.

## Supabase CLI on Windows (optional)

The Supabase CLI was not available in the checked Windows environment. The supported Windows installation path is Scoop. In a PowerShell terminal, install Scoop if it is not already installed, then install the CLI:

Official references: [Supabase CLI installation](https://supabase.com/docs/guides/local-development/cli/getting-started) and [Supabase account access tokens](https://supabase.com/dashboard/account/tokens).

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
Invoke-RestMethod -Uri https://get.scoop.sh | Invoke-Expression
scoop bucket add supabase https://github.com/supabase/scoop-bucket.git
scoop install supabase
supabase --version
```

If PowerShell already permits the Scoop installer, the execution-policy command is unnecessary. After installing, authenticate from your own terminal:

```powershell
supabase login
```

If prompted for a token, create a personal access token in Supabase Dashboard under **Account → Access Tokens**, then enter it only in the local terminal. Supabase CLI access tokens are account credentials; do not paste them into chat or project files. The CLI stores the token in native credential storage when available and may otherwise store it in its own user configuration.

To connect the CLI to a hosted project, first locate its project reference in the Supabase Dashboard, then run:

```powershell
Set-Location 'D:\TechRoots_Student_Portal\TechRoots'
supabase link --project-ref '<your-project-ref>'
```

The link process may request the database password. Enter it only in your local terminal. Linking does not apply schema changes. `supabase db push` and other linked database commands mutate the hosted project; review their target and SQL first and obtain explicit approval before running them. The SQL Editor installer is the simpler route for this one-time fresh setup.

The SQL Editor installer does not register its three migration versions in the CLI migration-history table. Do not run `supabase db push` against this project afterward until the verified installed versions have been reconciled with CLI migration history using the documented `supabase migration repair` workflow. This avoids accidentally replaying migrations against an already-initialized database.

If you prefer isolated local tests, install Docker Desktop, install the CLI, and run the Supabase local stack. The current environment does not have Docker, the CLI, or `psql`, so database integration tests have not been run here. Never use a remote reset command; local test data and hosted data are separate, and the installer is non-destructive.

## Current connectivity and remote status

Using the local `.env` without printing its values, the configured Supabase Auth health endpoint returned HTTP 200. Read-only PostgREST requests for all six Student Portal table names returned HTTP 401 with PostgreSQL code `42501` (insufficient privilege) to the anonymous role. This shows that the API endpoint responds and recognizes those table names, but does not verify their policies, rows, functions, triggers, migration history, or authenticated access. A read-only request for the legacy `lab_categories` table is also denied to anon, consistent with the Student Portal migration's revocation of legacy client access.

The owner reports that the original installer completed and all 34 original tables exist. The local Student Portal migration `supabase/migrations/20261206113000_student_portal.sql` is present. The remote schema cannot be fully verified from the anonymous API; run the expanded read-only `supabase/VERIFY_DATABASE.sql` in SQL Editor to check both schemas, RLS, functions, triggers, and all five Super Admin slots. No remote SQL, Auth login, or database write was run in this session. Do not rerun completed migrations or the fresh-schema installer.

For the full table and authorization inventory, see [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md). For security requirements, see [docs/SECURITY.md](docs/SECURITY.md).
