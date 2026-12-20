# Architecture

The frontend follows a feature-oriented React structure with reusable public and admin layouts. Public records are publication-gated. Administrative mutations must use Supabase Auth and RLS.

## Core boundaries

- `src/pages/public`: public routes
- `src/pages/admin`: administrative routes
- `src/layouts`: public and admin navigation shells
- `src/data`: legitimate placeholder and curriculum data
- `src/lib`: Supabase integration
- `supabase/migrations`: database schema and policies
- `supabase/seed.sql`: controlled default curriculum
