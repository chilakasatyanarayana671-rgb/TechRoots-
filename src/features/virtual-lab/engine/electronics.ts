export interface ElectricalResult {
  voltage: number
  current: number
  resistance: number
  power: number
}

export interface LedResult extends ElectricalResult {
  forwardVoltage: number
  status: 'off' | 'normal' | 'overcurrent' | 'reverse-biased'
}

export function solveOhmsLaw(voltage: number, resistance: number): ElectricalResult {
  if (!Number.isFinite(voltage) || !Number.isFinite(resistance) || voltage < 0 || resistance <= 0) {
    throw new RangeError('Voltage must be non-negative and resistance must be greater than zero.')
  }
  const current = voltage / resistance
  return { voltage, resistance, current, power: voltage * current }
}

export function seriesResistance(values: number[]): number {
  if (values.length === 0 || values.some((value) => !Number.isFinite(value) || value <= 0)) {
    throw new RangeError('A series circuit needs positive, finite resistor values.')
  }
  return values.reduce((total, value) => total + value, 0)
}

export function parallelResistance(values: number[]): number {
  if (values.length === 0 || values.some((value) => !Number.isFinite(value) || value <= 0)) {
    throw new RangeError('A parallel circuit needs positive, finite resistor values.')
  }
  return 1 / values.reduce((reciprocalSum, value) => reciprocalSum + 1 / value, 0)
}

export function voltageDivider(inputVoltage: number, topResistance: number, bottomResistance: number) {
  if (!Number.isFinite(inputVoltage) || inputVoltage < 0) throw new RangeError('Input voltage must be non-negative.')
  const totalResistance = seriesResistance([topResistance, bottomResistance])
  const outputVoltage = inputVoltage * bottomResistance / totalResistance
  return {
    inputVoltage,
    outputVoltage,
    current: inputVoltage / totalResistance,
    topDrop: inputVoltage - outputVoltage,
    bottomDrop: outputVoltage,
    totalResistance,
  }
}

export function ledCircuit(voltage: number, resistance: number, forwardVoltage = 2, polarity: 'forward' | 'reverse' = 'forward'): LedResult {
  if (![voltage, resistance, forwardVoltage].every(Number.isFinite) || voltage < 0 || resistance <= 0 || forwardVoltage < 0) {
    throw new RangeError('Use non-negative voltage and LED drop with a positive resistor.')
  }
  const headroom = polarity === 'reverse' ? 0 : voltage - forwardVoltage
  const current = Math.max(0, headroom / resistance)
  const status = polarity === 'reverse' ? 'reverse-biased' : current === 0 ? 'off' : current > 0.02 ? 'overcurrent' : 'normal'
  return {
    voltage,
    resistance,
    current,
    power: current * current * resistance + current * forwardVoltage,
    forwardVoltage,
    status,
  }
}

export function formatEngineering(value: number, unit: string): string {
  if (!Number.isFinite(value)) return '—'
  if (value === 0) return `0 ${unit}`
  const prefixes: Array<[number, string]> = [
    [1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'],
  ]
  const [scale, prefix] = prefixes.find(([scale]) => Math.abs(value) >= scale) ?? prefixes[prefixes.length - 1]
  return `${Number((value / scale).toPrecision(4))} ${prefix}${unit}`
}

export type LogicGate = 'AND' | 'OR' | 'NOT' | 'NAND' | 'NOR' | 'XOR' | 'XNOR'

export function logicOutput(gate: LogicGate, a: boolean, b = false): boolean {
  switch (gate) {
    case 'AND': return a && b
    case 'OR': return a || b
    case 'NOT': return !a
    case 'NAND': return !(a && b)
    case 'NOR': return !(a || b)
    case 'XOR': return a !== b
    case 'XNOR': return a === b
  }
}
