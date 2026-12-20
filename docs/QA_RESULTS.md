# QA Results

## Automated

- Production build: passed on 2026-12-06
- Unit, route and interaction tests: 21 Vitest tests passed on 2026-12-06
- Database-policy integration: blocked until Supabase credentials and project are supplied
- Playwright end-to-end tests: not yet configured against a deployed environment
- Oxlint: unable to run because Windows Application Control blocked its native binding
- Build warning: the main JavaScript bundle is approximately 614 kB; virtual-lab simulation pages are independently lazy-loaded

Do not report external integration tests as passed without execution against the deployed project.
