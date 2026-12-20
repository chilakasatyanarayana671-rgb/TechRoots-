import { useMemo, useState } from 'react'
import { Activity, Cpu, Lightbulb, Radio, Zap } from 'lucide-react'
import LabHeader from '../components/LabHeader'

const systems=['Automatic streetlight','Smart irrigation','Automatic door','Traffic signal','Water-level controller','Temperature-controlled fan','Smart dustbin','Railway gate','Obstacle-avoiding robot','Conveyor sorting']
export default function AutomationPage() {
  const [system,setSystem]=useState(systems[0])
  const [condition,setCondition]=useState(25)
  const [trigger,setTrigger]=useState(false)
  const decision=useMemo(()=>{
    switch(system){
      case 'Automatic streetlight': return {sensor:`Ambient light ${condition}%`,threshold:'Turns on below 35% light',on:condition<35,action:'Streetlight'}
      case 'Smart irrigation': return {sensor:`Soil moisture ${condition}%`,threshold:'Watering starts below 35% moisture',on:condition<35,action:'Water pump'}
      case 'Automatic door': return {sensor:trigger?'Presence detected':'No presence',threshold:'Opens when presence is detected',on:trigger,action:'Door motor'}
      case 'Traffic signal': return {sensor:`Traffic demand ${condition}%`,threshold:'Priority lane when demand exceeds 65%',on:condition>65,action:'Priority green'}
      case 'Water-level controller': return {sensor:`Tank level ${condition}%`,threshold:'Pump is ON only below 30%; OFF at or above 30% (no hysteresis)',on:condition<30,action:'Water pump'}
      case 'Temperature-controlled fan': return {sensor:`Temperature ${condition} °C`,threshold:'Fan starts above 28 °C',on:condition>28,action:'Cooling fan'}
      case 'Smart dustbin': return {sensor:trigger?'Object nearby':'No object nearby',threshold:'Lid opens when an object is detected',on:trigger,action:'Lid servo'}
      case 'Railway gate': return {sensor:trigger?'Train approaching':'Track clear',threshold:'Gate lowers when a train is detected',on:trigger,action:'Gate actuator'}
      case 'Obstacle-avoiding robot': return {sensor:`Obstacle ${condition} cm away`,threshold:'Robot stops or turns below 20 cm',on:condition<20,action:'Drive motors'}
      default: return {sensor:`Object size ${condition}%`,threshold:'Routes detected item above 50%',on:condition>50,action:'Sorting actuator'}
    }
  },[condition,system,trigger])
  const isBinary=['Automatic door','Smart dustbin','Railway gate'].includes(system)
  return <>
    <LabHeader eyebrow="Sense · Think · Act" title="Automation laboratory" description="Change a simulated sensor input and follow a simple threshold controller to its actuator decision."/>
    <section className="section"><div className="container lab-workspace">
      <div className="lab-workspace-main">
        <article className="lab-panel"><div className="lab-panel-head"><div><span className="eyebrow">System model</span><h2>{system}</h2></div><Activity/></div>
          <label className="lab-select-label">Choose a system<select value={system} onChange={event=>{setSystem(event.target.value);setCondition(25);setTrigger(false)}}>{systems.map(item=><option key={item}>{item}</option>)}</select></label>
          {isBinary?<button className={`sensor-toggle ${trigger?'on':''}`} onClick={()=>setTrigger(!trigger)}>{trigger?'Detected':'Not detected'} — toggle simulated event</button>:
            <label className="lab-control"><span>Environmental input<strong>{condition}{system==='Automatic streetlight'||system==='Smart irrigation'||system==='Traffic signal'||system==='Smart dustbin'||system==='Conveyor sorting'?'%':system==='Obstacle-avoiding robot'?' cm':'°C'}</strong></span><input type="range" min="0" max={system==='Obstacle-avoiding robot'?200:system==='Temperature-controlled fan'?50:100} value={condition} onChange={event=>setCondition(Number(event.target.value))}/></label>}
          <div className="sense-act-flow"><div><Radio/><strong>Sense</strong><span>{decision.sensor}</span></div><i>→</i><div><Cpu/><strong>Think</strong><span>{decision.threshold}</span></div><i>→</i><div className={decision.on?'actuator-active':''}><Zap/><strong>Act</strong><span>{decision.action}: {decision.on?'ON':'OFF'}</span></div></div>
          <div className={`automation-status ${decision.on?'active':''}`} aria-live="polite"><Lightbulb/><span>System status: <strong>{decision.on?'Actuator activated':'Standby'}</strong></span></div>
          <p className="muted">Controller decision: {decision.on?'The current input crosses the configured rule.':'The current input does not cross the configured rule.'}</p>
        </article>
      </div>
      <aside className="lab-side-panel"><h3>How the model works</h3><ol><li>Sense a simulated condition.</li><li>Compare it with a fixed, documented threshold.</li><li>Show the corresponding actuator state.</li></ol><p>These are simple teaching rules, not complete industrial control systems. Hysteresis, fault handling, timing and safety interlocks are not modeled.</p></aside>
    </div></section>
  </>
}
