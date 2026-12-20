import { useState } from 'react'
import { Download, Play, RotateCw, Save, Trash2, Undo2, Upload } from 'lucide-react'
import LabHeader from '../components/LabHeader'
import { parseCircuitDocument, simulateSeriesCircuit, type CircuitOutcome, type CircuitPart, type CircuitPartKind } from '../engine/circuit'

const storageKey = 'techroots.virtual-lab.circuit.v1'
const kinds: Array<[CircuitPartKind,string]> = [['battery','Battery'],['resistor','Resistor'],['led','LED'],['switch','Switch'],['ground','Ground']]
const starter: CircuitPart[] = [
  {id:'battery-1',kind:'battery',value:5,rotation:0},
  {id:'resistor-1',kind:'resistor',value:220,rotation:0},
  {id:'led-1',kind:'led',value:2,rotation:0,polarity:'forward'},
  {id:'ground-1',kind:'ground',value:0,rotation:0},
]

export default function CircuitBuilderPage() {
  const [history,setHistory]=useState<CircuitPart[][]>([starter])
  const [cursor,setCursor]=useState(0)
  const [selected,setSelected]=useState<string>('resistor-1')
  const [outcome,setOutcome]=useState<CircuitOutcome|null>(null)
  const [jsonText,setJsonText]=useState('')
  const [message,setMessage]=useState('')
  const parts=history[cursor] ?? starter
  const selectedPart=parts.find(part=>part.id===selected)

  const update=(next:CircuitPart[])=>{
    setHistory(current=>[...current.slice(0,cursor+1),next])
    setCursor(current=>current+1)
    setOutcome(null)
  }
  const add=(kind:CircuitPartKind)=>{
    const defaults:Record<CircuitPartKind,number>={battery:5,resistor:220,led:2,switch:0,ground:0}
    const id=`${kind}-${Date.now()}-${Math.random().toString(36).slice(2,6)}`
    const part:CircuitPart={id,kind,value:defaults[kind],rotation:0,...(kind==='switch'?{closed:true}:{}),...(kind==='led'?{polarity:'forward' as const}:{})}
    update([...parts,part]); setSelected(id); setMessage(`${kind} added to the series loop.`)
  }
  const updateSelected=(patch:Partial<CircuitPart>)=>{
    if(!selectedPart)return
    update(parts.map(part=>part.id===selected?{...part,...patch}:part))
  }
  const restore=(raw:string)=>{
    const parts=parseCircuitDocument(JSON.parse(raw))
    update(parts);setSelected(parts[0]?.id ?? '');setMessage('Circuit loaded.')
  }
  const save=()=>{
    try {localStorage.setItem(storageKey,JSON.stringify({version:1,parts}));setMessage('Circuit saved on this device.')}
    catch {setMessage('This browser could not save the circuit locally. Check its storage settings.')}
  }
  const load=()=>{
    const raw=localStorage.getItem(storageKey)
    if(!raw){setMessage('No saved circuit was found on this device.');return}
    try{restore(raw)}catch(error){setMessage(error instanceof Error?error.message:'Circuit could not be loaded.')}
  }
  const download=()=>{
    const blob=new Blob([JSON.stringify({version:1,parts},null,2)],{type:'application/json'})
    const url=URL.createObjectURL(blob);const anchor=document.createElement('a')
    anchor.href=url;anchor.download='techroots-circuit.json';anchor.click();window.setTimeout(()=>URL.revokeObjectURL(url),0)
    setMessage('Circuit JSON exported.')
  }
  const importJson=()=>{
    try{restore(jsonText);setJsonText('')}catch(error){setMessage(error instanceof Error?error.message:'Circuit JSON could not be imported.')}
  }
  const handleDrop=(event:React.DragEvent<HTMLDivElement>)=>{
    event.preventDefault()
    const kind=event.dataTransfer.getData('application/x-techroots-part')
    if(kinds.some(([candidate])=>candidate===kind))add(kind as CircuitPartKind)
  }
  const reset=()=>{update(starter);setSelected('resistor-1');setMessage('Example LED loop restored.')}

  return <>
    <LabHeader eyebrow="Circuit workspace · Supported subset" title="Build a simple LED circuit" description="Arrange supported parts in one ideal single-series DC loop. Use the component buttons as an accessible alternative to drag and drop."/>
    <section className="section"><div className="container">
      <div className="lab-notice"><strong>Simulation boundary</strong><span>This builder solves only a single series loop with one battery, resistors, an optional LED, one switch and a ground return. It is not a general circuit solver, schematic editor, breadboard simulator or SPICE engine.</span></div>
      <div className="circuit-builder">
        <aside className="builder-library"><h2>Component library</h2>{kinds.map(([kind,label])=><button key={kind} aria-label={`Add ${label}`} draggable onDragStart={event=>event.dataTransfer.setData('application/x-techroots-part',kind)} onClick={()=>add(kind)}><span className={`part-glyph ${kind}`}>{kind==='battery'?'±':kind==='resistor'?'Ω':kind==='led'?'LED':kind==='switch'?'S':'GND'}</span><span>{label}</span><small>Add / drag</small></button>)}</aside>
        <section className="builder-center">
          <div className="builder-toolbar"><button onClick={()=>setCursor(Math.max(0,cursor-1))} disabled={cursor===0}><Undo2/>Undo</button><button onClick={()=>setCursor(Math.min(history.length-1,cursor+1))} disabled={cursor>=history.length-1}>Redo</button><button onClick={reset}><Trash2/>Reset example</button><button onClick={save}><Save/>Save locally</button><button onClick={load}><Upload/>Load</button><button className="button button-small" onClick={()=>setOutcome(simulateSeriesCircuit(parts))}><Play/>Run</button></div>
          <div className="builder-dropzone" onDragOver={event=>event.preventDefault()} onDrop={handleDrop} aria-label="Circuit component workspace">
            <div className="circuit-path">{parts.map((part,index)=><div className="circuit-item-wrap" key={part.id}><button className={`circuit-item ${part.kind} ${selected===part.id?'selected':''}`} onClick={()=>setSelected(part.id)} aria-pressed={selected===part.id}><span>{part.kind==='battery'?`BAT ${part.value} V`:part.kind==='resistor'?`R ${part.value} Ω`:part.kind==='led'?'LED':part.kind==='switch'?(part.closed?'Switch ON':'Switch OFF'):'GND'}</span>{part.kind==='led'&&<small>{part.polarity==='reverse'?'reverse':'forward'}</small>}</button>{index<parts.length-1&&<i className="circuit-wire"/>}</div>)}</div>
            <p>Drop a component here, or choose one from the library. Components are connected as one series path.</p>
          </div>
          <div className="builder-output" aria-live="polite">{outcome?<><strong className={`outcome-${outcome.status}`}>{outcome.status.toUpperCase()}</strong><p>{outcome.message}</p>{outcome.status==='solved'&&<div className="lab-readings"><div className="lab-reading"><span>Loop current</span><strong>{(outcome.current*1000).toPrecision(4)} mA</strong></div><div className="lab-reading"><span>LED state</span><strong>{outcome.ledOn?'On':'Off'}</strong></div><div className="lab-reading"><span>Series resistance</span><strong>{outcome.totalResistance} Ω</strong></div></div>}</>:<span>Run the supported circuit model to see results. No readings are shown until it can be solved.</span>}</div>
          <p className="builder-message" role="status">{message}</p>
          <details className="circuit-import"><summary>Import or export circuit JSON</summary><div><textarea value={jsonText} onChange={event=>setJsonText(event.target.value)} placeholder="Paste an exported version 1 circuit JSON here" rows={5}/><button className="button button-small" onClick={importJson}>Import JSON</button><button className="button button-small button-secondary" onClick={download}><Download/>Export JSON</button></div></details>
        </section>
        <aside className="builder-properties"><h2>Properties</h2>{selectedPart?<>
          <p className="muted">{selectedPart.kind} · selected</p>
          {['battery','resistor','led'].includes(selectedPart.kind)&&<label className="lab-control"><span>{selectedPart.kind==='battery'?'Supply voltage':selectedPart.kind==='resistor'?'Resistance':'LED forward drop'}<strong>{selectedPart.value} {selectedPart.kind==='battery'?'V':selectedPart.kind==='resistor'?'Ω':'V'}</strong></span><input type="range" min={selectedPart.kind==='resistor'?0:0.1} max={selectedPart.kind==='resistor'?2000:selectedPart.kind==='battery'?12:4} step={selectedPart.kind==='resistor'?10:0.1} value={selectedPart.value} onChange={event=>updateSelected({value:Number(event.target.value)})}/></label>}
          {selectedPart.kind==='switch'&&<button className="button button-secondary" onClick={()=>updateSelected({closed:!selectedPart.closed})}>Toggle switch</button>}
          {selectedPart.kind==='led'&&<button className="builder-action" onClick={()=>updateSelected({polarity:selectedPart.polarity==='forward'?'reverse':'forward'})}><RotateCw/>Rotate / reverse LED</button>}
          <button className="builder-action" onClick={()=>updateSelected({rotation:(selectedPart.rotation+90)%360})}><RotateCw/>Rotate part {selectedPart.rotation}°</button>
          <button className="builder-action danger-text" onClick={()=>{update(parts.filter(part=>part.id!==selected));setSelected('')}}><Trash2/>Delete part</button>
        </>:<p>Select a component to edit its supported properties.</p>}
        </aside>
      </div>
    </div></section>
  </>
}
