# TechRoots

TechRoots is a configurable, free robotics and embedded-systems outreach platform for government school workshops in Andhra Pradesh.

## Included

- Responsive public website with primary outreach routes
- Technology, projects, curriculum, schools, team, gallery, resources and impact experiences
- Volunteer and school workshop enquiry forms
- Supabase-ready public and administrator data layer
- Lazily loaded virtual electronics and robotics laboratory
- PostgreSQL migrations with RLS policies and soft-deletion fields
- Feature-oriented React and TypeScript architecture
- Editable curriculum seed data with no invented completed activity or school records

## Local setup

1. Install Node.js 22.12+, 24.x, or 26+ (the locked Vitest release requires one of these supported ranges).
2. Run `npm ci`.
3. Copy `.env.example` to `.env` and add Supabase credentials.
4. Run `npm run dev`.
5. Open `http://localhost:5173`.

Supabase is optional for frontend rendering. Without configuration, the public pages still render, while submission forms report that they are unavailable and do not claim that data was saved.

Email/password login and student registration are available at `/login` and `/signup`. Pending students cannot access protected learning data; approved students can access the curriculum, schedule, and resources. A Super Admin must have both an active role and one of the five database slots to access `/admin`. Public registration does not grant privileged roles.

## Supabase setup

Follow [SUPABASE_SETUP.md](SUPABASE_SETUP.md). For a fresh project, run `supabase/TECHROOTS_DATABASE_SETUP.sql` once in Supabase SQL Editor, verify it with `supabase/VERIFY_DATABASE.sql`, then provision the first Super Admin using the verified Auth user procedure in `docs/SECURITY.md`. Do not separately run the individual migrations or seed after the combined installer.

The installer refuses to run if it finds existing TechRoots schema objects. It does not create Auth accounts or Storage buckets; Storage is not currently used by the frontend.

Never add the Supabase service-role key to Vite environment variables or browser code.

## Commands

- `npm run dev`
- `npm run build`
- `npm run lint`
- `npm test`
- `npm run preview`

## Deployment

The included `vercel.json` routes browser refreshes to `index.html`. Add the two `VITE_` variables in Vercel project settings and deploy only after production authorization is confirmed.
