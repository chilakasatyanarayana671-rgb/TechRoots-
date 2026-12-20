# Administrator Guide

The admin portal is organized around dashboard, schools, workshops, curriculum, team, projects, gallery, resources, attendance, feedback, applications, impact, certificates and settings.

Before production use:

1. Apply all SQL migrations and the seed script in the documented order.
2. Create or invite the intended administrator through Supabase Auth and verify the Auth user ID.
3. Bootstrap the first Super Admin with the one-time SQL block in `SECURITY.md`.
4. Assign subsequent roles through the protected `admin_set_user_role` RPC; never write privileged role assignments from browser code.
5. Grant individual permissions only as a Super Admin using `admin_set_user_permission`; changes are recorded in `audit_logs`.
6. Use soft-delete and publication controls for recoverable records.
7. Review child-safety approval and authorization fields before gallery publication.

The database contains role/permission foundations and protected review records. Most admin screens remain placeholders; do not treat them as operational CRUD modules until their UI and end-to-end RLS tests are complete.
