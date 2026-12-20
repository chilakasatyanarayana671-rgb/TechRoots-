# Deployment

## Supabase

Apply the migration and seed scripts. Configure authentication URLs and storage buckets. Create the first administrator through Supabase Auth and assign the `super_admin` role from a trusted server or SQL session.

## Vercel

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then run `npm run build`. The included rewrite keeps SPA routes working on direct loads and refreshes.

## Security

No service-role key belongs in this frontend. Sensitive application and gallery content must use private storage and signed URLs.
