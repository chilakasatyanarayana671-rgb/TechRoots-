# Simulation Engine

## Supported calculations

- Ideal resistor: `I = V / R`, `P = V × I`
- Series resistance: `Rtotal = Σ Ri`
- Parallel resistance: `1 / Rtotal = Σ (1 / Ri)`
- Unloaded divider: `Vout = Vin × Rbottom / (Rtop + Rbottom)`
- Educational LED: `I = max(0, (Vsupply - Vf) / Rseries)`; reverse polarity and estimates above 20 mA are flagged
- Boolean AND, OR, NOT, NAND, NOR, XOR and XNOR truth functions

All values use SI base units internally. Readings are labeled simulated and displayed using basic engineering prefixes.

## Circuit builder boundary

The builder supports exactly one battery, one ground return, any number of ideal series resistors, zero or one fixed-drop LED, and zero or one ideal switch. It does not infer a graph from pin connections. Any other topology is invalid or incomplete; no readings are returned for a short circuit, reverse-biased LED, open switch, or unsupported configuration.

## Not implemented

General nodal analysis, KCL/KVL solving for arbitrary topologies, SPICE, transient integration, capacitors, transistor models, breadboard rails, pin connectivity, component tolerances, thermal effects, signal propagation delays, AVR emulation and compilation are not claimed.
