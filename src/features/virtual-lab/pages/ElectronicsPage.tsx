import { useMemo, useState } from 'react'
import { AlertTriangle, Lightbulb, Zap } from 'lucide-react'
import LabHeader from '../components/LabHeader'
import { formatEngineering, ledCircuit, parallelResistance, seriesResistance, solveOhmsLaw, voltageDivider } from '../engine/electronics'

function RangeControl({ label, value, min, max, step, unit, onChange }: { label: string; value: number; min: number; max: number; step: number; unit: string; onChange: (value: number) => void }) {
  return <label className="lab-control"><span>{label}<strong>{value} {unit}</strong></span><input type="range" min={min} max={max} step={step} value={value} onChange={(event)=>onChange(Number(event.target.value))}/></label>
}

function Reading({ label, value, unit }: { label: string; value: number; unit: string }) {
  return <div className="lab-reading"><span>{label}</span><strong>{formatEngineering(value,unit)}</strong></div>
}

export default function ElectronicsPage() {
  const [voltage,setVoltage]=useState(5)
  const [resistance,setResistance]=useState(220)
  const [forwardVoltage,setForwardVoltage]=useState(2)
  const [r1,setR1]=useState(1000)
  const [r2,setR2]=useState(2200)
  const ohms=useMemo(()=>solveOhmsLaw(voltage,resistance),[voltage,resistance])
  const led=useMemo(()=>ledCircuit(voltage,resistance,forwardVoltage),[voltage,resistance,forwardVoltage])
  const divider=useMemo(()=>voltageDivider(voltage,r1,r2),[voltage,r1,r2])
  const series=seriesResistance([resistance,r1])
  const parallel=parallelResistance([resistance,r1])
  return <>
    <LabHeader eyebrow="Phase 1 · Browser simulation" title="Electronics experiments" description="Change component values and observe calculations based on documented idealized DC circuit models."/>
    <section className="section"><div className="container">
      <div className="lab-notice"><strong>Educational model</strong><span>Steady-state DC calculations only. These readings are simulated, not measurements from real components. Wire resistance, temperature, tolerances and transient effects are not modeled.</span></div>
      <div className="lab-workspace">
        <div className="lab-workspace-main">
          <article className="lab-panel">
            <div className="lab-panel-head"><div><span className="eyebrow">Experiment 01</span><h2>Ohm’s law</h2></div><Zap /></div>
            <p>Current in this ideal resistor model follows <strong>I = V / R</strong>. Power follows <strong>P = V × I</strong>.</p>
            <div className="lab-controls"><RangeControl label="Supply voltage" value={voltage} min={0} max={12} step={0.1} unit="V" onChange={setVoltage}/><RangeControl label="Resistance" value={resistance} min={10} max={10000} step={10} unit="Ω" onChange={setResistance}/></div>
            <div className="lab-circuit-sketch"><span className="lab-battery">+ {voltage.toFixed(1)} V −</span><i/><span className="lab-resistor">R {resistance} Ω</span><i/><span className="lab-return">Closed loop</span></div>
            <div className="lab-readings"><Reading label="Current" value={ohms.current} unit="A"/><Reading label="Power" value={ohms.power} unit="W"/><Reading label="Resistance" value={ohms.resistance} unit="Ω"/></div>
          </article>
          <article className="lab-panel">
            <div className="lab-panel-head"><div><span className="eyebrow">Experiment 02</span><h2>LED current limiter</h2></div><Lightbulb className={led.status==='normal'?'led-active':''}/></div>
            <p>Estimate the current through a series resistor and an ideal LED with an approximate fixed forward drop.</p>
            <div className="lab-controls"><RangeControl label="LED forward voltage" value={forwardVoltage} min={1.2} max={3.4} step={0.1} unit="V" onChange={setForwardVoltage}/></div>
            <div className="lab-readings"><Reading label="LED current" value={led.current} unit="A"/><Reading label="Resistor" value={resistance} unit="Ω"/><Reading label="LED drop" value={forwardVoltage} unit="V"/></div>
            <div className={`lab-alert ${led.status==='overcurrent'?'danger':''}`}><AlertTriangle size={17}/><span>{led.status==='overcurrent'?'Estimated current exceeds 20 mA. Choose a larger resistor.':led.status==='off'?'Supply voltage is below the LED forward-voltage estimate.':'Typical classroom LED current is often kept around 5–20 mA; check the component datasheet.'}</span></div>
          </article>
          <article className="lab-panel">
            <div className="lab-panel-head"><div><span className="eyebrow">Experiment 03</span><h2>Series, parallel and divider</h2></div></div>
            <p>Compare equivalent resistance, then see how the lower divider resistor sets the output voltage.</p>
            <div className="lab-controls"><RangeControl label="R₁" value={r1} min={100} max={10000} step={100} unit="Ω" onChange={setR1}/><RangeControl label="R₂" value={r2} min={100} max={10000} step={100} unit="Ω" onChange={setR2}/></div>
            <div className="lab-readings"><Reading label="Series R + R₁" value={series} unit="Ω"/><Reading label="Parallel R ∥ R₁" value={parallel} unit="Ω"/><Reading label="Divider output" value={divider.outputVoltage} unit="V"/><Reading label="Divider current" value={divider.current} unit="A"/></div>
          </article>
        </div>
        <aside className="lab-side-panel"><h3>Experiment guide</h3><ol><li>Predict what changing voltage will do.</li><li>Move the sliders and compare your prediction.</li><li>Try doubling resistance while keeping voltage fixed.</li></ol><h3>Common mistakes</h3><p>Convert milliamps to amps before using SI equations. A resistor must have a non-zero value.</p><h3>Try it</h3><p>Set 5 V and 1 kΩ. What current do you expect?</p><p><strong>Check:</strong> 5 mA in this ideal resistor model.</p></aside>
      </div>
    </div></section>
  </>
}
