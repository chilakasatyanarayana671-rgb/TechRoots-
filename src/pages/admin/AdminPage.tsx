import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { BarChart3, Building2, CalendarCheck, CheckCircle2, Clock3, Users } from 'lucide-react'
import { curriculum } from '../../data/content'
import { getSupabaseClient, isSupabaseConfigured } from '../../lib/supabase'
import VirtualLabAdminPage from './VirtualLabAdminPage'

interface DashboardSummary {
  target_schools: number
  completed_workshops: number
  students_reached: number
  teaching_hours: number
}

function parseDashboardSummary(data: unknown): DashboardSummary {
  const row = Array.isArray(data) ? data[0] : data
  if (typeof row !== 'object' || row === null) {
    throw new Error('The dashboard response was empty or had an unexpected format.')
  }

  const values = row as Record<string, unknown>
  const keys = ['target_schools', 'completed_workshops', 'students_reached', 'teaching_hours'] as const
  const parsed = keys.map((key) => {
    const value = values[key]
    const numberValue = typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim()
        ? Number(value)
        : Number.NaN
    if (!Number.isFinite(numberValue)) {
      throw new Error('The dashboard response was missing a valid metric.')
    }
    return numberValue
  })

  return {
    target_schools: parsed[0],
    completed_workshops: parsed[1],
    students_reached: parsed[2],
    teaching_hours: parsed[3],
  }
}

export default function AdminPage() {
  const section = useLocation().pathname.split('/').pop() || 'dashboard'
  if (section === 'dashboard') return <Dashboard />
  if (section === 'curriculum') return <CurriculumAdmin />
  if (section === 'virtual-lab') return <VirtualLabAdminPage />
  return <ModulePage title={section.replaceAll('-', ' ')} />
}

function Dashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const loadSummary = async () => {
      if (!isSupabaseConfigured) {
        throw new Error('Supabase is not configured; live dashboard data is unavailable.')
      }
      const supabase = await getSupabaseClient()
      if (!supabase) throw new Error('Supabase is not configured; live dashboard data is unavailable.')

      const { data, error: queryError } = await supabase.rpc('admin_get_dashboard_summary')
      if (queryError) throw new Error(`Could not load live dashboard data: ${queryError.message}`)
      const nextSummary = parseDashboardSummary(data)
      if (active) setSummary(nextSummary)
    }

    void loadSummary().catch((failure: unknown) => {
      if (active) setError(failure instanceof Error ? failure.message : 'Could not load live dashboard data.')
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [])

  const metricValue = (value: number | undefined) => {
    if (loading) return '…'
    if (error || value === undefined) return 'Unavailable'
    return value.toLocaleString()
  }
  const cards = [
    ['Target schools',metricValue(summary?.target_schools),'active records',Building2],
    ['Completed workshops',metricValue(summary?.completed_workshops),'verified records',CalendarCheck],
    ['Students reached',metricValue(summary?.students_reached),'aggregate attendance',Users],
    ['Teaching hours',metricValue(summary?.teaching_hours),'completed workshops',Clock3],
  ] as const

  return <div className="admin-content">
    <section className="metric-grid">{cards.map(([label,value,note,Icon]) => <article key={label}><div><small>{label}</small><strong>{value}</strong><span>{note}</span></div><Icon size={22} /></article>)}</section>
    <section className="admin-grid">
      <article className="admin-panel">
        <div className="panel-head"><div><small>Programme</small><h2>Workshop progress</h2></div><BarChart3 /></div>
        {error ? <p className="field-error" role="alert">{error}</p> : loading ? <p role="status">Loading live Supabase metrics…</p> : (
          <p className="muted">
            {summary?.completed_workshops
              ? `${summary.completed_workshops.toLocaleString()} completed workshops are recorded.`
              : 'No completed workshops are recorded.'}
          </p>
        )}
      </article>
      <article className="admin-panel">
        <div className="panel-head"><div><small>Data source</small><h2>Live operational summary</h2></div><CheckCircle2 /></div>
        <p className="muted">Metrics are returned by a permission-checked database function and contain aggregate counts only.</p>
      </article>
    </section>
  </div>
}

function CurriculumAdmin() {
  const total = curriculum.reduce((sum, [,duration]) => sum + duration, 0)
  return <div className="admin-content"><section className="admin-toolbar"><div><strong>Standard workshop curriculum</strong><span>{total} minutes total</span></div><button className="button button-small">Add session</button></section><section className="admin-table-wrap"><table><thead><tr><th>Order</th><th>Session</th><th>Duration</th><th>Status</th></tr></thead><tbody>{curriculum.map(([title,duration],index)=><tr key={title}><td>{index+1}</td><td>{title}</td><td>{duration} minutes</td><td><span className="status">Default</span></td></tr>)}</tbody></table></section></div>
}

function ModulePage({ title }: {title:string}) {
  return <div className="admin-content"><section className="admin-toolbar"><div><strong>{title.charAt(0).toUpperCase()+title.slice(1)}</strong><span>Manage records and publications</span></div><button className="button button-small">Add new</button></section><div className="admin-empty"><h2>No records yet</h2><p>Once Supabase is configured, records will appear here with search, filtering, publishing and archive controls.</p></div></div>
}
