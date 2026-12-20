import { describe, expect, it } from 'vitest'
import { formatEngineering, ledCircuit, logicOutput, parallelResistance, seriesResistance, solveOhmsLaw, voltageDivider } from './electronics'
import { parseCircuitDocument, simulateSeriesCircuit, type CircuitPart } from './circuit'

describe('ideal DC educational calculations', () => {
  it('calculates Ohm current and power in SI units', () => {
    expect(solveOhmsLaw(5, 1000)).toEqual({ voltage: 5, resistance: 1000, current: 0.005, power: 0.025 })
  })

  it('calculates equivalent series and parallel resistance', () => {
    expect(seriesResistance([1000, 220])).toBe(1220)
    expect(parallelResistance([1000, 220])).toBeCloseTo(180.3279, 3)
  })

  it('calculates a loaded-free voltage divider and verifies voltage drops sum to input', () => {
    const result = voltageDivider(5, 1000, 1000)
    expect(result.outputVoltage).toBe(2.5)
    expect(result.topDrop + result.bottomDrop).toBe(5)
  })

  it('estimates LED current and flags excessive current', () => {
    expect(ledCircuit(5, 220, 2).current).toBeCloseTo(0.013636, 5)
    expect(ledCircuit(5, 47, 2).status).toBe('overcurrent')
    expect(ledCircuit(5, 220, 2, 'reverse').status).toBe('reverse-biased')
  })

  it('rejects invalid resistance rather than returning fabricated readings', () => {
    expect(() => solveOhmsLaw(5, 0)).toThrow(RangeError)
    expect(() => parallelResistance([])).toThrow(RangeError)
  })

  it('formats common engineering scales', () => {
    expect(formatEngineering(0.005, 'A')).toBe('5 mA')
    expect(formatEngineering(2200, 'Ω')).toBe('2.2 kΩ')
  })
})

describe('digital logic truth values', () => {
  it('implements the supported gates for all binary input combinations', () => {
    const cases = [
      ['AND', [false,false,false],[false,true,false],[true,false,false],[true,true,true]],
      ['OR', [false,false,false],[false,true,true],[true,false,true],[true,true,true]],
      ['NAND', [false,false,true],[false,true,true],[true,false,true],[true,true,false]],
      ['NOR', [false,false,true],[false,true,false],[true,false,false],[true,true,false]],
      ['XOR', [false,false,false],[false,true,true],[true,false,true],[true,true,false]],
      ['XNOR', [false,false,true],[false,true,false],[true,false,false],[true,true,true]],
    ] as const
    for (const [gate,...rows] of cases) {
      for (const [a,b,expected] of rows) expect(logicOutput(gate,a,b)).toBe(expected)
    }
    expect(logicOutput('NOT',false)).toBe(true)
    expect(logicOutput('NOT',true)).toBe(false)
  })
})

describe('supported single-series-loop simulator', () => {
  const valid: CircuitPart[] = [
    {id:'b',kind:'battery',value:5,rotation:0},
    {id:'r',kind:'resistor',value:220,rotation:0},
    {id:'l',kind:'led',value:2,rotation:0,polarity:'forward'},
    {id:'g',kind:'ground',value:0,rotation:0},
  ]

  it('solves a valid series LED loop', () => {
    const result=simulateSeriesCircuit(valid)
    expect(result.status).toBe('solved')
    if(result.status==='solved') {
      expect(result.current).toBeCloseTo(0.013636,5)
      expect(result.ledOn).toBe(true)
    }
  })

  it('detects short circuits, open switches and unsupported reverse bias', () => {
    expect(simulateSeriesCircuit(valid.filter(part=>part.kind!=='resistor')).status).toBe('short')
    expect(simulateSeriesCircuit([...valid,{id:'s',kind:'switch',value:0,rotation:0,closed:false}]).status).toBe('open')
    const reversed=valid.map(part=>part.kind==='led'?{...part,polarity:'reverse' as const}:part)
    const result=simulateSeriesCircuit(reversed)
    expect(result.status).toBe('invalid')
    expect(result).not.toHaveProperty('current')
  })

  it('reports an incomplete topology without readings', () => {
    const result=simulateSeriesCircuit(valid.filter(part=>part.kind!=='ground'))
    expect(result.status).toBe('incomplete')
    expect(result).not.toHaveProperty('current')
  })

  it('rejects non-finite or negative circuit values', () => {
    expect(simulateSeriesCircuit(valid.map(part=>part.kind==='battery'?{...part,value:Number.NaN}:part)).status).toBe('invalid')
    expect(simulateSeriesCircuit(valid.map(part=>part.kind==='resistor'?{...part,value:-1}:part)).status).toBe('invalid')
  })

  it('validates versioned circuit imports and rejects duplicate component IDs', () => {
    expect(parseCircuitDocument({version:1,parts:valid})).toHaveLength(4)
    expect(()=>parseCircuitDocument({version:2,parts:valid})).toThrow('Invalid circuit file')
    expect(()=>parseCircuitDocument({version:1,parts:[valid[0],valid[0]]})).toThrow('Invalid circuit file')
  })
})
