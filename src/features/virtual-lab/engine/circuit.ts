import { z } from 'zod'

export type CircuitPartKind = 'battery' | 'resistor' | 'led' | 'switch' | 'ground'

export interface CircuitPart {
  id: string
  kind: CircuitPartKind
  value: number
  rotation: number
  closed?: boolean
  polarity?: 'forward' | 'reverse'
}

export type CircuitOutcome =
  | { status: 'incomplete' | 'open'; message: string }
  | { status: 'invalid' | 'short'; message: string }
  | { status: 'solved'; current: number; totalResistance: number; ledCurrent: number; ledOn: boolean; message: string }

const circuitPartSchema = z.object({
  id: z.string().min(1).max(100),
  kind: z.enum(['battery','resistor','led','switch','ground']),
  value: z.number().finite().nonnegative(),
  rotation: z.number().finite(),
  closed: z.boolean().optional(),
  polarity: z.enum(['forward','reverse']).optional(),
})
const circuitDocumentSchema = z.object({
  version: z.literal(1),
  parts: z.array(circuitPartSchema).max(32),
}).refine((document) => new Set(document.parts.map((part) => part.id)).size === document.parts.length)

export function parseCircuitDocument(value: unknown): CircuitPart[] {
  const parsed=circuitDocumentSchema.safeParse(value)
  if(!parsed.success)throw new Error('Invalid circuit file: use version 1 and supported components with unique IDs.')
  return parsed.data.parts
}

export function simulateSeriesCircuit(parts: CircuitPart[]): CircuitOutcome {
  const batteries = parts.filter((part) => part.kind === 'battery')
  const resistors = parts.filter((part) => part.kind === 'resistor')
  const leds = parts.filter((part) => part.kind === 'led')
  const switches = parts.filter((part) => part.kind === 'switch')
  const grounds = parts.filter((part) => part.kind === 'ground')

  if (batteries.length === 0 || grounds.length === 0) {
    return { status: 'incomplete', message: 'Add one battery and a ground return to complete this supported loop.' }
  }
  if (batteries.length !== 1 || grounds.length !== 1 || leds.length > 1 || switches.length > 1) {
    return { status: 'invalid', message: 'This learning model supports one battery, one LED and at most one switch in a series loop.' }
  }
  if (parts.some((part) => !Number.isFinite(part.value) || part.value < 0)) {
    return { status: 'invalid', message: 'Component values must be finite and non-negative.' }
  }
  if (switches.some((part) => !part.closed)) return { status: 'open', message: 'The switch is open, so the loop current is zero.' }
  const voltage = batteries[0].value
  const resistance = resistors.reduce((sum, part) => sum + part.value, 0)
  if (voltage <= 0) return { status: 'invalid', message: 'Set the battery voltage above zero to run the simulation.' }
  if (resistance === 0) {
    return leds.length > 0
      ? { status: 'short', message: 'No current-limiting resistor: this idealized model flags an unsafe short/high-current path and will not calculate a reading.' }
      : { status: 'short', message: 'A wire-only path across the battery is a short circuit. Simulation stopped.' }
  }
  if (leds[0]?.polarity === 'reverse') {
    return { status: 'invalid', message: 'The LED is reverse biased. Reverse voltage behaviour is not modeled; rotate the LED to correct polarity.' }
  }
  const forwardDrop = leds[0]?.value ?? 0
  const current = Math.max(0, (voltage - forwardDrop) / resistance)
  if (leds.length > 0 && current > 0.02) {
    return { status: 'invalid', message: 'Estimated LED current exceeds 20 mA. Increase the series resistance.' }
  }
  return {
    status: 'solved',
    current,
    totalResistance: resistance,
    ledCurrent: current,
    ledOn: leds.length > 0 && current > 0,
    message: 'Solved as a single ideal DC series loop using Ohm’s law and a fixed LED forward-voltage approximation.',
  }
}
