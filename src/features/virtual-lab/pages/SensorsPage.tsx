import { useMemo, useState } from 'react'
import { AlertTriangle, Activity, Radio } from 'lucide-react'
import LabHeader from '../components/LabHeader'

const sensorTypes = [
  'Ultrasonic distance','IR obstacle','LDR','PIR motion','Temperature (LM35 model)','Humidity','Soil moisture',
  'Hall effect','Magnetic reed','Pressure','Water level','Touch','Accelerometer','Gyroscope',
]
export default function SensorsPage() {
  const [type,setType]=useState(sensorTypes[0])
  const [input,setInput]=useState(100)
  const [active,setActive]=useState(false)
  const reading=useMemo(()=>{
    switch(type){
      case 'Ultrasonic distance': return {label:'Distance',value:`${input} cm`,output:`Echo ≈ ${(input*58).toFixed(0)} µs`,application:'Robot distance measurement'}
      case 'IR obstacle': return {label:'Object distance',value:`${input} cm`,output:input<20?'Digital OUT: LOW (detected)':'Digital OUT: HIGH (clear)',application:'Short-range obstacle detection'}
      case 'LDR': return {label:'Ambient light',value:`${input}%`,output:`Approx. ${Math.round(100000/(1+input*0.099))} Ω`,application:'Automatic streetlights'}
      case 'PIR motion': return {label:'Motion',value:active?'Motion detected':'No motion',output:`Digital OUT: ${active?'HIGH':'LOW'}`,application:'Occupancy sensing'}
      case 'Temperature (LM35 model)': {const c=input*0.5;return {label:'Temperature',value:`${c.toFixed(1)} °C`,output:`${(c*0.01).toFixed(3)} V · ${Math.round(c*0.01/5*1023)} / 1023 counts`,application:'Temperature monitoring'}}
      case 'Humidity': return {label:'Relative humidity',value:`${input}% RH`,output:`Illustrative analog level: ${(input/100*5).toFixed(2)} V`,application:'Environmental monitoring'}
      case 'Soil moisture': return {label:'Soil moisture',value:`${input}%`,output:`Illustrative analog level: ${((100-input)/20).toFixed(2)} V`,application:'Irrigation decision support'}
      case 'Hall effect': return {label:'Magnetic field',value:active?'Magnet nearby':'No magnet nearby',output:`Digital OUT: ${active?'LOW':'HIGH'}`,application:'Proximity and position sensing'}
      case 'Magnetic reed': return {label:'Magnet state',value:active?'Magnet present':'Magnet absent',output:`Contact: ${active?'CLOSED':'OPEN'}`,application:'Door and window sensing'}
      case 'Pressure': return {label:'Pressure',value:`${input} kPa`,output:`Illustrative 0.5–4.5 V map: ${(0.5+input/100*4).toFixed(2)} V`,application:'Pressure monitoring'}
      case 'Water level': return {label:'Tank level',value:`${input}%`,output:`${input>=80?'HIGH':input>=30?'MID':'LOW'} level threshold`,application:'Water tank control'}
      case 'Touch': return {label:'Touch input',value:active?'Touched':'Not touched',output:`Digital OUT: ${active?'HIGH':'LOW'}`,application:'Touch interfaces'}
      case 'Accelerometer': return {label:'Acceleration',value:`${(input/25-2).toFixed(2)} g`,output:'Illustrative single-axis value',application:'Tilt and movement sensing'}
      default: return {label:'Angular rate',value:`${(input/2-50).toFixed(1)} °/s`,output:'Illustrative single-axis value',application:'Rotation sensing'}
    }
  },[active,input,type])
  const binary=['PIR motion','Hall effect','Magnetic reed','Touch'].includes(type)
  const max=type==='Ultrasonic distance'?400:type==='Pressure'?100:type==='Accelerometer'?100:type==='Gyroscope'?100:100
  const min=type==='Ultrasonic distance'?2:0
  return <>
    <LabHeader eyebrow="Sensor laboratory · Simulated inputs" title="Explore sensors" description="Change an environmental input and observe an educational model. These values are simulated, not measurements from a real sensor."/>
    <section className="section"><div className="container lab-workspace">
      <div className="lab-workspace-main">
        <article className="lab-panel">
          <div className="lab-panel-head"><div><span className="eyebrow">Choose a sensor model</span><h2>{type}</h2></div><Radio/></div>
          <label className="lab-select-label">Sensor<select value={type} onChange={event=>{setType(event.target.value);setInput(100);setActive(false)}}>{sensorTypes.map(item=><option key={item}>{item}</option>)}</select></label>
          {binary?<button className={`sensor-toggle ${active?'on':''}`} onClick={()=>setActive(!active)}>{active?'Active / detected':'Inactive / clear'} — toggle simulated condition</button>:
            <label className="lab-control sensor-range"><span>Change environment<strong>{input}{type==='Ultrasonic distance'?' cm':type==='Pressure'?' kPa':'%'}</strong></span><input type="range" min={min} max={max} value={input} onChange={event=>setInput(Number(event.target.value))}/></label>}
          <div className="sensor-illustration" aria-hidden="true"><div className="sensor-target" style={{transform:`translateX(${Math.min(75,input/max*75)}%)`}}/><div className="sensor-waves"><i/><i/><i/></div><Activity/></div>
          <div className="lab-readings"><div className="lab-reading"><span>{reading.label}</span><strong>{reading.value}</strong></div><div className="lab-reading"><span>Simulated output</span><strong>{reading.output}</strong></div></div>
        </article>
      </div>
      <aside className="lab-side-panel"><h3>Model and use</h3><p><strong>Application:</strong> {reading.application}</p><p><strong>Real sensor note:</strong> Actual sensor ranges, units and calibration depend on the exact component and circuit datasheet.</p><div className="lab-alert"><AlertTriangle size={17}/><span>Educational illustration only. This page does not emulate component electrical characteristics or calibrate real sensor hardware.</span></div></aside>
    </div></section>
  </>
}
