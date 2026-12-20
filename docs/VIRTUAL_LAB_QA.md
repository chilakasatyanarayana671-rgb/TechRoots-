# Virtual Lab QA

Run `npm test` and `npm run build`.

The Vitest suite checks the ideal DC equations, LED current limit, all supported truth functions, circuit validation, the lazy-loaded lab route, circuit simulation UI, interactive logic output, simulated sensor values, threshold automation and robot movement. Database publication policies require a configured Supabase project for live integration testing.

Latest run: 21 tests passed; the TypeScript production build passed. Oxlint could not start because Windows Application Control blocked its native binding.

Known QA gaps: no Playwright interaction suite, mobile device farm, SPICE comparison, physical hardware calibration, accessibility audit, or Supabase RLS integration test has been executed. In this environment `npm run lint` could not start because Windows Application Control blocked the Oxlint native binding; this is an environment limitation, not a clean lint result.
