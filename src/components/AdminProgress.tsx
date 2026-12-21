import { useEffect, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { Search } from 'lucide-react'
import './adminProgress.css'

type Topic = {id:string; title:string; started:boolean; done:boolean; last:string|null; score:number|null; max:number|null}
type Student = {user_id:string; student_name:string; school:string|null; email:string; class:number; section:string; topics:Topic[]}
type Report = {total:number; students:Student[]}

export function AdminSearch({label, onSearch}:{label:string; onSearch:(value:string)=>void}) {
  const [value,setValue]=useState('')
  return <form className="tr-find" role="search" onSubmit={e=>{e.preventDefault();onSearch(value.trim())}}>
    <label>{label}
      <input type="search" maxLength={150} value={value} placeholder="Type a name to search"
        onChange={e=>{setValue(e.target.value);if(!e.target.value) onSearch('')}}/>
    </label>
    <button type="submit"><Search size={18} aria-hidden="true"/> Search</button>
    <button type="button" className="tr-clear" onClick={()=>{setValue('');onSearch('')}}>Clear</button>
  </form>
}

function StudentRow({student:s}:{student:Student}) {
  const total=s.topics.length
  const done=s.topics.filter(t=>t.done).length
  const latest=Math.max(0,...s.topics.map(t=>t.last ? Date.parse(t.last) : 0))
  const percent=total ? Math.round(100*done/total) : 0
  return <details className="tr-student">
    <summary>
      <span><strong>{s.student_name || 'Unnamed student'}</strong><small>{s.email}</small></span>
      <span>{s.school || 'School unavailable'}<small>Class {s.class ?? '—'} · Section {s.section || '—'}</small></span>
      <span>{total ? done+' / '+total+' completed · '+percent+'%' : 'No published topics'}
        <progress value={percent} max={100} aria-label="Topic completion"/>
        <small>{latest ? 'Last active '+new Date(latest).toLocaleString('en-IN') : s.topics.some(t=>t.started) ? 'Activity date unavailable' : 'Not started'}</small>
      </span>
      <span className="tr-toggle">Topics</span>
    </summary>
    {s.topics.map(t=><div className="tr-topic-result" key={t.id}>
      <strong>{t.title}</strong><span>{t.done?'Completed':t.started?'In progress':'Not started'}</span>
      <span>{t.score!=null && t.max ? 'Quiz '+t.score+'/'+t.max : 'Quiz —'}</span>
    </div>)}
  </details>
}

export default function AdminProgress({client}:{client:SupabaseClient|null}) {
  const [request,setRequest]=useState({term:'',page:1})
  const [report,setReport]=useState<Report|null>(null)
  const [error,setError]=useState('')
  useEffect(()=>{
    let live=true
    setReport(null)
    setError('')
    async function run(){
      if(!client) throw Error('Database unavailable.')
      const {data,error}=await client.rpc('techroots_progress_report',{search_text:request.term,page_number:request.page})
      if(!live) return
      if(error) throw Error(error.code==='PGRST202'?'Run StudentProgress.sql in Supabase to enable this report.':error.message)
      if(!Array.isArray(data?.students)) throw Error('Unexpected report response.')
      setReport(data)
    }
    void run().catch(e=>{if(live) setError(e.message || 'Could not load student progress.')})
    return ()=>{live=false}
  },[client,request])
  const page=request.page
  return <section className="tr-report">
    <h2>Student Progress</h2>
    <AdminSearch label="Student name, email or school name" onSearch={term=>setRequest({term,page:1})}/>
    <div className="tr-pages">
      <span role="status">{report ? report.total ? ((page-1)*25+1)+'–'+((page-1)*25+report.students.length)+' of '+report.total+' students' : 'No matching students.' : error?'':'Loading student progress…'}</span>
      <button type="button" onClick={()=>setRequest({...request})}>Refresh</button>
    </div>
    {error && <p role="alert">{error}</p>}
    {report?.students.map(s=><StudentRow student={s} key={s.user_id}/>)}
    {report && (page>1 || report.total>25) && <div className="tr-pages">
      <button disabled={page===1} onClick={()=>setRequest({...request,page:page-1})}>Previous</button>
      <span>Page {page}</span>
      <button disabled={page*25>=report.total} onClick={()=>setRequest({...request,page:page+1})}>Next</button>
    </div>}
  </section>
}
