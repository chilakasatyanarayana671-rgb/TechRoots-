# Security

## Deployment verification status

The project owner reports that the original installer completed and all 34 application tables were created. The live schema, RLS state, policies, and Super Admin assignment have not yet been verified in SQL Editor. The additive hardening migration below is prepared locally but remains unapplied; protections explicitly described as additive are not active in Supabase until that migration is approved, run, and verified.

## Database security model

- Supabase anonymous and authenticated clients are separated. The frontend uses only the project URL and publishable/anon key; a service-role key must never be exposed to the browser.
- Row-level security is enabled for all application, Virtual Lab, role, permission, and approval tables by the migrations.
- Public reads are restricted to published content and consent-approved media in published albums. Public form submissions are limited to the intended insert policies.
- Public school listing should use the `public_schools` view, which omits private contact and internal-note fields. Direct school-table reads are permission-gated.
- Role assignment and individual permission changes use guarded database RPCs. Role and permission tables do not grant clients direct write access.
- Experiment seed publication bypasses the application permission check only for a trusted database-owner session with no authenticated user UUID; API callers do not qualify for that bypass.
- The database prevents deactivation or removal of the last active Super Admin.
- The additive security migration restricts gallery uploaders to pending, unapproved, non-deleted media; review permission is required to approve, record consent, or soft-delete.
- Approval reviewers cannot change request identity or submitted details. Reviewer assignment changes are restricted to Super Admin.
- Public sign-up creates only a regular Supabase Auth account. It never assigns an application role; administrator access is invite-only and also checked by the database's RLS policies.
- The additive security migration creates a private profile for newly registered Auth users. It never grants a role.
- Administrative RPC changes and first-admin provisioning write audit records.
- `profiles` are private by default. A profile is linked to an Auth account by its UUID.
- No Supabase Storage bucket or Storage policy is provisioned by these migrations. Do not store media in a public bucket until the consent and publication workflow has been reviewed.

## First Super Admin provisioning

1. In Supabase Dashboard, open **Authentication → Users** and verify the intended account's email is confirmed. Copy its UUID and exact email from that same account.
2. Open `supabase/CONFIGURE_SUPER_ADMIN.sql` in this project. Replace the UUID, confirmed-email, and name placeholders. The script creates no Auth account and contains no password.
3. Execute it once in the correct project's SQL Editor as the database owner. It checks the UUID/email pairing and confirmed-email state, requires the complete default Super Admin permission mapping, and refuses to replace a different active Super Admin.
4. Run `supabase/VERIFY_DATABASE.sql`; confirm the account has an active `super_admin` assignment linked to its Auth UUID and profile. Then test login using the normal `/login` page.

The script is idempotent for the same account: it preserves an existing profile, relies on the unique `(user_id, role_id)` key to avoid duplicate assignments, and does not duplicate its bootstrap audit event. Routine role changes must use the protected `admin_set_user_role` RPC. The database guard prevents deactivation or removal of the last active Super Admin.

## Required before production

- Configure Auth site URL, redirect allowlists, and session settings for the deployed site.
- Apply the additive migration `supabase/migrations/20261206102000_secure_data_access.sql` only after reviewing and approving its remote changes.
- Exercise each role, RPC, approval transition, and table policy in a non-production project.
- Add server-side rate limiting and spam protection to public submissions.
- Provision a private Storage bucket and policies only when the upload feature has a reviewed, tested authorization flow.
- Configure CSP, HSTS, and other hosting security headers.
- Add automated database migration and RLS tests to CI.

See [SUPABASE_SETUP.md](../SUPABASE_SETUP.md) for the beginner setup path and [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) for the audited schema inventory.
