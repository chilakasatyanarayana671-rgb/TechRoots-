# Virtual Lab Architecture

The virtual laboratory is a lazily loaded React feature under `src/features/virtual-lab`. Public routes use the existing website layout and design tokens.

## Modules

- `engine/electronics.ts`: independent SI-unit calculations for Ohm's law, equivalent resistance, voltage dividers, LED estimates and boolean gates.
- `engine/circuit.ts`: explicit validator and solver for one ideal battery/resistor/optional-LED/optional-switch single loop with a return marker.
- `pages`: separate lab landing, electronics, logic, circuit builder, sensor, automation, fixed-template microcontroller, 2D robot, experiment and challenge pages.
- `data/experiments.ts`: curated introductory experiment metadata.

Core circuit and logic calculations are synchronous and small enough for the UI thread. The engine is modular so a future matrix/transient solver can be added without coupling it to React. No general SPICE or modified nodal analysis engine is currently included.

The `virtual_lab` migration adds publication-gated content tables, fixed simulation template identifiers and JSON configuration fields. It intentionally provides no executable-code field.

## Navigation

All lab routes are under `/virtual-lab`; the shared public navigation exposes the landing page. Individual page modules are loaded with `React.lazy`.
