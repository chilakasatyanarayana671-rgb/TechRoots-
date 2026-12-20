import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ledCircuit } from '../engine/electronics'
import LabHeader from '../components/LabHeader'

const progressKey='techroots.virtual-lab.progress.v1'
export default function ChallengesPage() {
  const [resistance,setResistance]=useState(220)
  const result=ledCircuit(5,resistance,2)
  const [completed,setCompleted]=useState<string[]>(()=>{
    try {const value=JSON.parse(localStorage.getItem(progressKey)??'[]');return Array.isArray(value)?value.filter((item):item is string=>typeof item==='string'):[]}catch{return []}
  })
  const done=result.status==='normal'
  const complete=()=>{
    if(!done)return
    const next=Array.from(new Set([...completed,'led-current']))
    try{localStorage.setItem(progressKey,JSON.stringify(next));setCompleted(next)}catch{setCompleted(next)}
  }
  const reset=()=>{localStorage.removeItem(progressKey);setCompleted([])}
  return <>
    <LabHeader eyebrow="Practice challenges · No account required" title="Try a challenge" description="Solve a short task using the supported simulations. Only anonymous progress on this device is saved."/>
    <section className="section"><div className="container challenge-grid">
      <article className="lab-panel challenge-card"><span className="eyebrow">Challenge 01 · Electronics</span><h2>Choose a safe LED resistor</h2><p>Use a 5 V supply and an LED with an approximate 2 V forward drop. Adjust the resistor until estimated current is at or below 20 mA and above zero.</p>
        <label className="lab-control"><span>Series resistance<strong>{resistance} Ω</strong></span><input type="range" min="47" max="1000" step="1" value={resistance} onChange={event=>setResistance(Number(event.target.value))}/></label>
        <div className="lab-reading"><span>Calculated LED current</span><strong>{(result.current*1000).toFixed(2)} mA</strong></div>
        <button className="button button-small" onClick={complete} disabled={!done}>{completed.includes('led-current')?'Completed':'Check challenge'}</button>
        <p className="challenge-feedback" aria-live="polite">{done?'Good choice: this idealized model estimates a current within the stated range.':'Try a higher resistance to reduce current.'}</p>
      </article>
      <article className="lab-panel challenge-card"><span className="eyebrow">Challenge 02 · Circuit building</span><h2>Build a complete LED loop</h2><p>Place one battery, a current-limiting resistor, a forward-biased LED and a ground return.</p><Link className="button button-secondary" to="/virtual-lab/circuit-builder">Open circuit builder</Link></article>
      <article className="lab-panel challenge-card"><span className="eyebrow">Challenge 03 · Digital logic</span><h2>Explore NAND</h2><p>Set both inputs high. What is the NAND output? Verify using the live truth table.</p><Link className="button button-secondary" to="/virtual-lab/digital-electronics">Open logic lab</Link></article>
      <article className="lab-panel challenge-card"><span className="eyebrow">Challenge 04 · Robotics</span><h2>Navigate to the finish</h2><p>Drive the robot to the goal while avoiding the obstacle. Collision checks use its calculated position.</p><Link className="button button-secondary" to="/virtual-lab/robotics">Open robot simulator</Link></article>
      <div className="challenge-progress"><strong>Saved on this device: {completed.length} completed</strong><button onClick={reset}>Delete local progress</button></div>
    </div></section>
  </>
}
