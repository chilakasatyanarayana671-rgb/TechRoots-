# Simulation Validation

Vitest uses independently hand-calculated reference values:

- 5 V / 1 kΩ = 5 mA and 25 mW
- 1 kΩ + 220 Ω = 1.22 kΩ
- 1 kΩ ∥ 220 Ω ≈ 180.328 Ω (3 decimal-place tolerance)
- 5 V divider with 1 kΩ / 1 kΩ = 2.5 V
- LED estimate `(5 V - 2 V) / 220 Ω` ≈ 13.636 mA
- Series-loop, short, open, incomplete, reverse polarity and invalid-value paths
- Binary truth rows for all implemented gates

These are deterministic educational calculations, not validation against physical components or SPICE.
