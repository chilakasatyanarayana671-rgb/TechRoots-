# TechRoots

Extract the entire archive into a new folder. With Node.js 22.12+ or 24 installed, double-click Start_TechRoots.bat on Windows or run `node preview.mjs`. Keep the terminal open and visit http://localhost:5173/. Stop any previous server on port 5173 first. Use the same browser profile and origin as before to see locally saved progress.

The launcher serves the included production build from dist. It needs no npm install. Supabase features and external simulators still use the internet. The original public Supabase project settings are retained. Feedback and admin actions will use that project. No database migration is required for this redesign.

## Development

Run `npm ci` and `npm run dev` in this directory. To refresh dist after source edits use `npm run build`. Run `npm test` for the test suite. The schedule defaults to Asia/Kolkata and accepts VITE_SCHEDULE_TIMEZONE at build time.

The active routes are in src/App.tsx. Shared design styles are in src/design.css. Logo assets, simulation photos and fonts are served locally from public. Font licences are in public/fonts. Browser previews use test responses for remote data. The project contains no test records in its production build.
