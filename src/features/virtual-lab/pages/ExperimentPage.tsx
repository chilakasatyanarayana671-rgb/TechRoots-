import { Link, useParams } from 'react-router-dom'
import { useState } from 'react'
import { experiments } from '../data/experiments'
import LabHeader from '../components/LabHeader'
import NotFoundPage from '../../../pages/public/NotFoundPage'
import { useQuery } from '@tanstack/react-query'
import { getPublishedLabExperiment } from '../../../lib/labRepository'
import { isSupabaseConfigured } from '../../../lib/supabase'

const destinations:Record<string,string>={'ohms-law':'/virtual-lab/electronics','led-resistor':'/virtual-lab/electronics','series-parallel':'/virtual-lab/electronics','voltage-divider':'/virtual-lab/electronics','logic-gates':'/virtual-lab/digital-electronics','ldr-streetlight':'/virtual-lab/sensors','robot-obstacle-course':'/virtual-lab/robotics'}
export default function ExperimentPage() {
  const {slug}=useParams()
  const query=useQuery({queryKey:['lab-experiment',slug],queryFn:()=>getPublishedLabExperiment(slug!),enabled:isSupabaseConfigured&&Boolean(slug)})
  const staticExperiment=experiments.find(item=>item.slug===slug)
  const record=query.data
  const experiment=isSupabaseConfigured
    ? record?{slug:record.slug,title:record.title,category:'Learning lab',difficulty:record.difficulty,minutes:record.estimated_minutes??10,objective:record.learning_objectives[0]??record.description??'Explore this experiment.',description:record.description??''}:undefined
    : staticExperiment
  const [answer,setAnswer]=useState('')
  const [feedback,setFeedback]=useState('')
  if(isSupabaseConfigured&&query.isLoading)return <div className="lab-loading" role="status">Loading published experiment…</div>
  if(isSupabaseConfigured&&query.isError)return <section className="section"><div className="container"><div className="lab-query-error" role="alert">{query.error.message} Check the lab migrations and publication status.</div></div></section>
  if(!experiment)return <NotFoundPage/>
  const check=()=>{
    const correct=experiment.slug==='ohms-law'?answer==='5 mA':
      experiment.slug==='led-resistor'?answer==='220 Ω':
      experiment.slug==='logic-gates'?answer==='0':
      experiment.slug==='ldr-streetlight'?answer==='less':
      experiment.slug==='robot-obstacle-course'?answer==='stop':
      answer==='larger'
    setFeedback(correct?'Correct — the answer follows the model shown in this experiment. Try changing the inputs to verify it.':'Not quite. Review the experiment model, then try again.')
  }
  return <>
    <LabHeader eyebrow={`${experiment.category} · ${experiment.difficulty}`} title={experiment.title} description={experiment.description}/>
    <section className="section"><div className="container experiment-layout">
      <article className="lab-panel"><span className="eyebrow">Learning objective</span><h2>{experiment.objective}</h2><p><strong>Estimated time:</strong> {experiment.minutes} minutes</p>
        <h3>Try the experiment</h3><ol className="experiment-steps"><li>Read the learning objective and predict what will happen.</li><li>Open the interactive model and change one input at a time.</li><li>Compare the simulated observation with your prediction.</li></ol>
        <div className="experiment-note"><strong>Theory and model assumptions</strong><p>Results are computed by the explicitly documented educational model. Component tolerances, wiring losses, temperature and sensor noise may not be represented.</p></div>
        <h3>Check your understanding</h3>
        <label className="lab-select-label">Choose your answer<select value={answer} onChange={event=>setAnswer(event.target.value)}><option value="">Select…</option>{(experiment.slug==='ohms-law'?['5 mA','50 mA']:experiment.slug==='led-resistor'?['220 Ω','0 Ω']:experiment.slug==='logic-gates'?['0','1']:experiment.slug==='ldr-streetlight'?['less','more']:experiment.slug==='robot-obstacle-course'?['stop','speed up']:['larger','smaller']).map(option=><option key={option}>{option}</option>)}</select></label>
        <button className="button button-small" onClick={check} disabled={!answer}>Check answer</button>{feedback&&<p className="challenge-feedback" role="status">{feedback}</p>}
      </article>
      <aside className="lab-side-panel"><h3>Experiment details</h3><p><strong>Difficulty:</strong> {experiment.difficulty}</p><p><strong>Practice:</strong> Explain the observation in your own words, then test a different input value.</p><p><strong>Safety:</strong> This browser model uses calculated values only. Always follow supervision and component datasheets when building physical circuits.</p><Link className="button" to={destinations[experiment.slug]??'/virtual-lab/electronics'}>Open interactive simulation</Link></aside>
    </div></section>
  </>
}
