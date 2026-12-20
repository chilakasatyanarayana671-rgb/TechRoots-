# Student portal update — integration candidate

Back up the existing database and test on a separate Supabase project first. Do not rerun the fresh installer. Apply the existing secure_data_access migration if it has not already been applied, then apply `supabase/migrations/20261206113000_student_portal.sql` once. It intentionally revokes legacy client access to the former public learning modules. Existing records are retained; schools and students use new dedicated tables, so existing schools need reviewed manual entry/migration. Existing active super admins are assigned slots automatically, up to five. For remaining slots create individually confirmed Auth users in the dashboard, then use PORTAL_ADMIN_BOOTSTRAP.sql with their verified UUID and a free slot. No shared passwords. Slots are not five pre-created accounts.

The local candidate checkout now has the existing project's .env copied into it; its values were not printed. Run `npm ci`, then `npm run dev`. Configure Supabase Auth email confirmation and custom SMTP for registration. Pending users can authenticate to see status but cannot access protected learning data. This is not a pre-authentication rejection mechanism. The resource bucket is private; uploads are restricted by size and declared MIME type, not malware scanned. Review any pre-existing storage policies and other database grants before deployment.

Four-hour curriculum uses editable bilingual sample topics adapted from the existing content; no timetable is seeded. Admin must confirm curriculum and publish schedule/resources. Team profiles are drawn from existing published records; no fabricated profiles. Old practical code is retained as inactive source for rollback, not routed by the new application.

## Validation status

- On the Windows checkout, `npm ci` installed 264 packages with zero reported audit vulnerabilities.
- `npm run build` runs the TypeScript project check and Vite production build; `npm test` covers the current portal login, registration, access guards, Super Admin routing, and logout as well as existing unit tests.
- `npm run lint` completes with existing React warnings; see `IMPLEMENTATION_STATUS.md` for the latest counts.
- Supabase Auth health is reachable. Read-only PostgREST probes recognize all six portal table names but return insufficient-privilege responses for the anonymous role. This is not a substitute for the SQL verifier.
- No remote migration, Auth password login, account assignment, file upload, or authenticated RLS test was run. Verify actual migration state and slot assignments in Supabase SQL Editor before using student data.
- Admin UI labels and backend error messages are not fully translated. This remains an integration candidate, not a production-ready release. Review migration, approval flow, and privacy before using real student data.
