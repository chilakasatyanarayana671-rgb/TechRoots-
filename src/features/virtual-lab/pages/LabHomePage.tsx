import { Link } from 'react-router-dom'
import { Activity, ArrowRight, Bot, CircuitBoard, Cpu, Radio, Zap } from 'lucide-react'
import { experiments, labCategories } from '../data/experiments'
import { isSupabaseConfigured } from '../../../lib/supabase'
import { LabLanguageToggle, useLabLanguage } from '../components/language'
import { useQuery } from '@tanstack/react-query'
import { getPublishedLabCategories, getPublishedLabExperiments } from '../../../lib/labRepository'

const icons = [Zap, CircuitBoard, Cpu, Radio, Cpu, Bot, Activity, ArrowRight]

export default function LabHomePage() {
  const {translate}=useLabLanguage()
  const categoriesQuery=useQuery({queryKey:['lab-categories'],queryFn:getPublishedLabCategories,enabled:isSupabaseConfigured})
  const experimentsQuery=useQuery({queryKey:['lab-experiments'],queryFn:getPublishedLabExperiments,enabled:isSupabaseConfigured})
  const routeBySlug:Record<string,string>={electronics:'/virtual-lab/electronics','digital-electronics':'/virtual-lab/digital-electronics',sensors:'/virtual-lab/sensors',automation:'/virtual-lab/automation',robotics:'/virtual-lab/robotics',microcontrollers:'/virtual-lab/microcontrollers'}
  const categories=isSupabaseConfigured?(categoriesQuery.data??[]).filter(item=>routeBySlug[item.slug]).map(item=>({...item,path:routeBySlug[item.slug]})):labCategories
  const categoryNames=new Map((categoriesQuery.data??[]).map(item=>[item.id,item.title]))
  const labExperiments=isSupabaseConfigured?(experimentsQuery.data??[]).map(item=>({slug:item.slug,title:item.title,category:item.category_id?categoryNames.get(item.category_id)??'Learning lab':'Learning lab',difficulty:item.difficulty,minutes:item.estimated_minutes??10,objective:item.learning_objectives[0]??item.description??'Explore this experiment.'})):experiments
  return <>
    <section className="lab-hero"><div className="container lab-home-hero">
      <div><div className="lab-title-row"><span className="eyebrow light">{translate('A free interactive learning space')}</span><LabLanguageToggle/></div><h1>{translate('Imagine it. Build it. Learn it.')}</h1>
        <p>{translate('Explore electronics, sensors, logic and robotics in your browser. No registration or physical components required.')}</p>
        <Link className="button" to="/virtual-lab/electronics">Start an experiment <ArrowRight size={17} /></Link>
      </div>
      <div className="lab-hero-art" aria-label="Sensor to controller to actuator diagram"><div>◉<small>Sense</small></div><i>→</i><div>⌘<small>Think</small></div><i>→</i><div>ϟ<small>Act</small></div></div>
    </div></section>
    <section className="section"><div className="container">
      <div className="section-heading"><span className="eyebrow">Explore the lab</span><h2>Choose a learning space</h2><p>Each simulation shows its assumptions and only reports results for the model it supports.</p></div>
      {categoriesQuery.isError&&<div className="lab-query-error" role="alert">{categoriesQuery.error.message} Apply the Supabase migrations to enable published database content.</div>}
      {categoriesQuery.isLoading?<p>Loading published lab categories…</p>:<div className="lab-category-grid">{categories.map((item,index)=>{const Icon=icons[index%icons.length]; return <Link className="lab-category-card" to={item.path} key={item.path}><span className="lab-category-icon"><Icon /></span><h3>{item.title}</h3><p>{item.description}</p><span className="lab-card-link">Explore <ArrowRight size={14}/></span></Link>})}</div>}
    </div></section>
    <section className="section soft"><div className="container"><div className="section-heading"><span className="eyebrow">Try a guided experiment</span><h2>Start with the fundamentals</h2></div>
      {experimentsQuery.isError&&<div className="lab-query-error" role="alert">{experimentsQuery.error.message} Published experiment data is unavailable.</div>}
      {experimentsQuery.isLoading?<p>Loading published experiments…</p>:<div className="lab-experiment-grid">{labExperiments.slice(0,8).map(exp=><Link className="lab-experiment-card" to={`/virtual-lab/experiments/${exp.slug}`} key={exp.slug}><span>{exp.category} · {exp.difficulty}</span><h3>{exp.title}</h3><p>{exp.objective}</p><small>{exp.minutes} minutes <ArrowRight size={14}/></small></Link>)}</div>}
    </div></section>
    <section className="container lab-data-note"><strong>{isSupabaseConfigured?'Published categories and experiments load from Supabase.':'Learning simulations run locally in your browser.'}</strong><p>Student progress is not collected. Any saved circuit stays on this device.</p></section>
  </>
}
