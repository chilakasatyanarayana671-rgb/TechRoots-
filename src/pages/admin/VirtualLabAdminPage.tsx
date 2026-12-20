import { useCallback, useEffect, useState, type FormEvent } from 'react'
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { getAuthErrorMessage } from '../../lib/authErrors'
import { getSupabaseClient, isSupabaseConfigured } from '../../lib/supabase'
import './virtual-lab-admin.css'

const templates=['ohms-law','led-series','resistor-network','voltage-divider','logic-gates','sensor-model','automation-threshold','robot-2d','arduino-blink-template'] as const
const experimentSchema=z.object({
  slug:z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/,'Use lowercase letters, numbers and hyphens.'),
  title:z.string().min(3).max(120),
  description:z.string().max(1200),
  difficulty:z.enum(['Beginner','Intermediate','Advanced']),
  estimated_minutes:z.number().int().positive().max(240),
  simulation_template:z.enum(templates),
  learning_objectives:z.array(z.string().min(3)).min(1),
})
type ExperimentInput=z.infer<typeof experimentSchema>
type ExperimentRow=ExperimentInput & {id:string;publication_status:'draft'|'published'|'archived';display_order:number}
const defaultInput:ExperimentInput={slug:'',title:'',description:'',difficulty:'Beginner',estimated_minutes:10,simulation_template:'ohms-law',learning_objectives:['']}

export default function VirtualLabAdminPage() {
  const [client,setClient]=useState<SupabaseClient|null>(null)
  const [session,setSession]=useState<Session|null>(null)
  const [checking,setChecking]=useState(true)
  const [ready,setReady]=useState(false)
  const [authorized,setAuthorized]=useState(false)
  const [error,setError]=useState('')
  const [rows,setRows]=useState<ExperimentRow[]>([])
  const [input,setInput]=useState<ExperimentInput>(defaultInput)
  const [editing,setEditing]=useState<string|null>(null)
  const [loading,setLoading]=useState(false)
  const [email,setEmail]=useState('')
  const [password,setPassword]=useState('')

  useEffect(()=>{
    let active=true
    let unsubscribe:(()=>void)|undefined
    if(!isSupabaseConfigured){setChecking(false);setReady(true);return}
    void getSupabaseClient().then(async supabase=>{
      if(!active)return
      if(!supabase){setReady(true);setChecking(false);return}
      setClient(supabase)
      const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,next)=>setSession(next))
      unsubscribe=()=>subscription.unsubscribe()
      const {data,error:sessionError}=await supabase.auth.getSession()
      if(!active)return
      if(sessionError)setError(sessionError.message)
      setSession(data.session);setReady(true);setChecking(false)
    }).catch(failure=>{
      if(!active)return
      setError(failure instanceof Error?failure.message:'Could not initialize Supabase.')
      setReady(true);setChecking(false)
    })
    return ()=>{active=false;unsubscribe?.()}
  },[])

  const loadRows=useCallback(async()=>{
    if(!client)return
    setLoading(true);setError('')
    const {data,error:queryError}=await client.from('lab_experiments').select('id,slug,title,description,difficulty,estimated_minutes,simulation_template,learning_objectives,publication_status,display_order').is('deleted_at',null).order('display_order')
    if(queryError){setError(queryError.message);setRows([])}
    else setRows((data??[]) as ExperimentRow[])
    setLoading(false)
  },[client])

  useEffect(()=>{
    let active=true
    const authorize=async()=>{
      setAuthorized(false)
      setChecking(true)
      if(!client||!session){setChecking(false);return}
      const [admin,editor]=await Promise.all([
        client.rpc('has_role',{role_name:'super_admin'}),
        client.rpc('has_role',{role_name:'content_manager'}),
      ])
      if(!active)return
      if(admin.error||editor.error){setError(admin.error?.message??editor.error?.message??'Role verification failed.');setChecking(false);return}
      const allowed=admin.data===true||editor.data===true
      setAuthorized(allowed);setChecking(false)
      if(!allowed)setError('This account does not have the Super Admin or Content Manager role.')
    }
    void authorize()
    return ()=>{active=false}
  },[client,session])

  useEffect(()=>{if(authorized)void loadRows()},[authorized,loadRows])

  const signIn=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault()
    if(!client)return
    setError('');setChecking(true)
    try {
      const {error:authError}=await client.auth.signInWithPassword({email,password})
      if(authError){setError(getAuthErrorMessage(authError,'login'));setChecking(false)}
    } catch (failure) {
      setError(getAuthErrorMessage(failure,'login'));setChecking(false)
    }
  }
  const signOut=async()=>{
    if(!client)return
    setError('')
    try {
      const {error:authError}=await client.auth.signOut()
      if(authError)setError(getAuthErrorMessage(authError,'logout'))
    } catch (failure) {
      setError(getAuthErrorMessage(failure,'logout'))
    }
  }
  const saveExperiment=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault()
    if(!client||!authorized)return
    const parsed=experimentSchema.safeParse({...input,learning_objectives:input.learning_objectives.map(item=>item.trim()).filter(Boolean)})
    if(!parsed.success){setError(parsed.error.issues.map(issue=>issue.message).join(' '));return}
    setError('');setLoading(true)
    const values={...parsed.data,updated_at:new Date().toISOString()}
    const result=editing
      ? await client.from('lab_experiments').update(values).eq('id',editing)
      : await client.from('lab_experiments').insert({...values,display_order:rows.length+1,publication_status:'draft'})
    if(result.error){setError(result.error.message);setLoading(false);return}
    setInput(defaultInput);setEditing(null);await loadRows()
  }
  const setStatus=async(row:ExperimentRow,status:'draft'|'published'|'archived')=>{
    if(!client||!authorized)return
    setError('')
    const {error:updateError}=await client.from('lab_experiments').update({publication_status:status,updated_at:new Date().toISOString()}).eq('id',row.id)
    if(updateError)setError(updateError.message)
    else await loadRows()
  }

  if(!isSupabaseConfigured)return <div className="admin-content"><div className="admin-empty"><h2>Supabase is not configured</h2><p>Configure the public Supabase URL and key, then create an administrator and assign the content_manager or super_admin role. Self-registration is not available.</p></div></div>
  if(!ready||checking)return <div className="admin-content"><div className="admin-empty" role="status">Checking administrator access…</div></div>
  if(!session)return <div className="admin-content"><form className="admin-login-form" onSubmit={signIn}><h2>Virtual Lab administration</h2><p>Sign in using an invited administrator account. Public registration is disabled.</p>{error&&<p className="admin-error" role="alert">{error}</p>}<label>Email<input type="email" autoComplete="username" value={email} onChange={event=>setEmail(event.target.value)} required/></label><label>Password<input type="password" autoComplete="current-password" value={password} onChange={event=>setPassword(event.target.value)} required/></label><button className="button">Sign in</button></form></div>
  if(!authorized)return <div className="admin-content"><div className="admin-empty"><h2>Access denied</h2><p>{error||'An authorized content-management role is required.'}</p><button className="button button-secondary" onClick={()=>void signOut()}>Sign out</button></div></div>

  const edit=(row:ExperimentRow)=>{
    setEditing(row.id)
    setInput({slug:row.slug,title:row.title,description:row.description??'',difficulty:row.difficulty,estimated_minutes:row.estimated_minutes,simulation_template:row.simulation_template,learning_objectives:row.learning_objectives})
  }
  return <div className="admin-content">
    <section className="admin-toolbar"><div><strong>Virtual Lab experiments</strong><span>Content changes are protected by Supabase role checks and RLS.</span></div><button className="button button-small button-secondary" onClick={()=>void signOut()}>Sign out</button></section>
    <div className="lab-admin-grid">
      <form className="lab-admin-form" onSubmit={saveExperiment}><h2>{editing?'Edit experiment':'Create experiment draft'}</h2>
        <label>Slug<input value={input.slug} onChange={event=>setInput({...input,slug:event.target.value})} required/></label>
        <label>Title<input value={input.title} onChange={event=>setInput({...input,title:event.target.value})} required/></label>
        <label>Description<textarea value={input.description} onChange={event=>setInput({...input,description:event.target.value})} rows={3}/></label>
        <div className="lab-admin-inline"><label>Difficulty<select value={input.difficulty} onChange={event=>setInput({...input,difficulty:event.target.value as ExperimentInput['difficulty']})}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label><label>Minutes<input type="number" min="1" max="240" value={input.estimated_minutes} onChange={event=>setInput({...input,estimated_minutes:Number(event.target.value)})}/></label></div>
        <label>Predefined simulation template<select value={input.simulation_template} onChange={event=>setInput({...input,simulation_template:event.target.value as ExperimentInput['simulation_template']})}>{templates.map(template=><option key={template}>{template}</option>)}</select></label>
        <label>Learning objectives (one per line)<textarea rows={3} value={input.learning_objectives.join('\n')} onChange={event=>setInput({...input,learning_objectives:event.target.value.split('\n')})}/></label>
        <p className="muted">Only predefined templates are allowed. Arbitrary code is never accepted or executed.</p>
        {error&&<p className="admin-error" role="alert">{error}</p>}
        <div className="lab-admin-actions"><button className="button button-small" disabled={loading}>{editing?'Save changes':'Save draft'}</button>{editing&&<button type="button" className="builder-action" onClick={()=>{setEditing(null);setInput(defaultInput)}}>Cancel</button>}</div>
      </form>
      <section className="lab-admin-list"><h2>Experiments</h2>{loading?<p>Loading…</p>:rows.length===0?<p className="muted">No experiment records found.</p>:rows.map(row=><article key={row.id}><div><strong>{row.title}</strong><small>{row.slug} · {row.difficulty} · {row.publication_status}</small></div><div className="lab-admin-actions"><button onClick={()=>edit(row)}>Edit</button>{row.publication_status==='published'?<button onClick={()=>void setStatus(row,'draft')}>Unpublish</button>:<button onClick={()=>void setStatus(row,'published')}>Publish</button>}{row.publication_status==='archived'?<button onClick={()=>void setStatus(row,'draft')}>Restore</button>:<button onClick={()=>void setStatus(row,'archived')}>Archive</button>}</div></article>)}</section>
    </div>
  </div>
}
