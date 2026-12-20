import { useEffect, useState } from 'react'
import { Play, RotateCcw, Square } from 'lucide-react'
import LabHeader from '../components/LabHeader'

const examples=['Blink LED','Read a push button']
export default function MicrocontrollersPage() {
  const [example,setExample]=useState(examples[0])
  const [running,setRunning]=useState(false)
  const [led,setLed]=useState(false)
  const [button,setButton]=useState(false)
  const [interval,setIntervalMs]=useState(500)
  useEffect(()=>{
    if(!running||example!=='Blink LED')return
    const timer=window.setInterval(()=>setLed(value=>!value),interval)
    return ()=>window.clearInterval(timer)
  },[example,interval,running])
  const stop=()=>{setRunning(false);setLed(false)}
  return <>
    <LabHeader eyebrow="Microcontroller lab · Safe template" title="Arduino-style pin simulation" description="Run a built-in blink template or read a simulated button. This is a fixed educational model, not an Arduino emulator."/>
    <section className="section"><div className="container">
      <div className="lab-notice"><strong>Important distinction</strong><span>This page simulates two predefined behaviours in the browser. It does not compile Arduino C/C++, emulate an AVR CPU, execute user code, model timers/registers or provide a real serial monitor. No arbitrary code is executed.</span></div>
      <div className="lab-workspace"><div className="lab-workspace-main">
        <article className="lab-panel"><div className="lab-panel-head"><div><span className="eyebrow">Uno-style pin labels</span><h2>{example}</h2></div></div>
          <label className="lab-select-label">Choose a built-in example<select value={example} onChange={event=>{stop();setExample(event.target.value)}}>{examples.map(item=><option key={item}>{item}</option>)}</select></label>
          {example==='Blink LED'?<><label className="lab-control"><span>Blink interval<strong>{interval} ms</strong></span><input type="range" min="150" max="1500" step="50" value={interval} onChange={event=>setIntervalMs(Number(event.target.value))}/></label>
            <div className="micro-board"><div className={`micro-led ${led?'on':''}`}/><span>Digital pin 13 · LED {led?'HIGH':'LOW'}</span></div>
          </>:<><button className={`sensor-toggle ${button?'on':''}`} onClick={()=>setButton(!button)}>{button?'Button pressed':'Button released'}</button><div className="micro-board"><div className={`micro-led ${button?'on':''}`}/><span>Digital pin 2 input: {button?'HIGH':'LOW'}</span></div></>}
          <div className="builder-toolbar"><button className="button button-small" onClick={()=>setRunning(true)} disabled={running||example!=='Blink LED'}><Play/>Run template</button><button onClick={stop}><Square/>Stop</button><button onClick={()=>{stop();setButton(false)}}><RotateCcw/>Reset</button></div>
          <pre className="code-sample" aria-label="Illustrative pseudo-code">{example==='Blink LED'?'Every interval: toggle LED output on digital pin 13':'Read the simulated digital input on pin 2; copy its state to the LED output'}</pre>
        </article>
      </div><aside className="lab-side-panel"><h3>What is supported?</h3><ul><li>Safe predefined Blink LED loop.</li><li>Adjustable browser timer interval.</li><li>Manual button state and digital indicator.</li></ul><h3>Not emulated</h3><p>AVR8js, compilation, arbitrary sketch execution, analogRead, PWM, servo, motors and serial output are not enabled in this phase.</p></aside></div>
    </div></section>
  </>
}
