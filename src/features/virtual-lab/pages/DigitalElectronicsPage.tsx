import { useMemo, useState } from 'react'
import LabHeader from '../components/LabHeader'
import { logicOutput, type LogicGate } from '../engine/electronics'

const gates: LogicGate[] = ['AND','OR','NOT','NAND','NOR','XOR','XNOR']
const expressions: Record<LogicGate,string> = { AND:'Y = A · B', OR:'Y = A + B', NOT:'Y = ¬A', NAND:'Y = ¬(A · B)', NOR:'Y = ¬(A + B)', XOR:'Y = A ⊕ B', XNOR:'Y = ¬(A ⊕ B)' }

export default function DigitalElectronicsPage() {
  const [gate,setGate]=useState<LogicGate>('AND')
  const [a,setA]=useState(false)
  const [b,setB]=useState(false)
  const unary=gate==='NOT'
  const output=logicOutput(gate,a,b)
  const truthTable=useMemo(()=>[false,true].flatMap((left)=>unary?[[left,false,logicOutput(gate,left) as boolean]]:[false,true].map((right)=>[left,right,logicOutput(gate,left,right)])),[gate,unary])
  return <>
    <LabHeader eyebrow="Phase 1 · Digital logic" title="Digital electronics" description="Toggle binary inputs and explore live logic outputs, Boolean expressions and generated truth tables."/>
    <section className="section"><div className="container lab-workspace">
      <div className="lab-workspace-main">
        <article className="lab-panel"><div className="lab-panel-head"><div><span className="eyebrow">Interactive gate</span><h2>{gate} gate</h2></div></div>
          <label className="lab-select-label">Choose a gate<select value={gate} onChange={e=>setGate(e.target.value as LogicGate)}>{gates.map(item=><option key={item}>{item}</option>)}</select></label>
          <div className="logic-board">
            <button className={`logic-input ${a?'on':''}`} onClick={()=>setA(!a)} aria-label={`Toggle input A, currently ${a?1:0}`}>A <strong>{Number(a)}</strong></button>
            {!unary&&<button className={`logic-input ${b?'on':''}`} onClick={()=>setB(!b)} aria-label={`Toggle input B, currently ${b?1:0}`}>B <strong>{Number(b)}</strong></button>}
            <div className={`logic-gate ${gate==='NOT'?'unary':''}`}>{gate}</div><div className="logic-wire"/><div className={`logic-output ${output?'on':''}`} aria-live="polite">Y <strong>{Number(output)}</strong></div>
          </div>
          <div className="logic-equation"><span>Boolean expression</span><strong>{expressions[gate]}</strong></div>
        </article>
        <article className="lab-panel"><h2>Truth table</h2><table className="lab-table"><thead><tr><th>A</th>{!unary&&<th>B</th>}<th>Y</th></tr></thead><tbody>{truthTable.map((row,index)=><tr key={index}><td>{Number(row[0])}</td>{!unary&&<td>{Number(row[1])}</td>}<td><strong className={row[2]?'table-on':''}>{Number(row[2])}</strong></td></tr>)}</tbody></table></article>
      </div>
      <aside className="lab-side-panel"><h3>How to explore</h3><ol><li>Select a logic gate.</li><li>Toggle input switches between 0 and 1.</li><li>Compare the output with each truth-table row.</li></ol><p>Outputs update immediately in this deterministic digital logic model. Signal propagation delay and electrical voltage levels are not simulated.</p></aside>
    </div></section>
  </>
}
