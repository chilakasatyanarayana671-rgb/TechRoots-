import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { BarChart3, CalendarDays, CircuitBoard, GalleryHorizontal, GraduationCap, LayoutDashboard, LogOut, School, Settings, Users } from 'lucide-react'
import { getSupabaseClient } from '../lib/supabase'

const items = [
  ['dashboard', 'Dashboard', LayoutDashboard],
  ['schools', 'Schools', School],
  ['workshops', 'Workshops', CalendarDays],
  ['team', 'Team Members', Users],
  ['curriculum', 'Curriculum', GraduationCap],
  ['gallery', 'Gallery', GalleryHorizontal],
  ['analytics', 'Impact Analytics', BarChart3],
  ['virtual-lab', 'Virtual Lab', CircuitBoard],
  ['settings', 'Settings', Settings],
] as const

export default function AdminLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const [authError, setAuthError] = useState('')
  const title = location.pathname.split('/').filter(Boolean).pop()?.replaceAll('-', ' ') || 'Dashboard'

  const signOut = async () => {
    setAuthError('')
    try {
      const supabase = await getSupabaseClient()
      if (!supabase) {
        setAuthError('Supabase is not configured.')
        return
      }
      const { error } = await supabase.auth.signOut()
      if (error) {
        setAuthError(`Could not sign out: ${error.message}`)
        return
      }
      navigate('/login', { replace: true })
    } catch (failure) {
      setAuthError(failure instanceof Error ? failure.message : 'Could not sign out.')
    }
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand"><span className="brand-mark">TR</span><strong>TechRoots</strong></div>
        <nav aria-label="Admin navigation">
          {items.map(([slug, label, Icon]) => (
            <NavLink key={slug} to={`/admin/${slug}`}><Icon size={18} /><span>{label}</span></NavLink>
          ))}
        </nav>
        <button className="admin-signout" onClick={() => void signOut()}><LogOut size={18} /><span>Sign out</span></button>
      </aside>
      <div className="admin-main">
        <header className="admin-header"><div><small>Administration</small><h1>{title.replace(/\b\w/g, (c) => c.toUpperCase())}</h1></div><button className="avatar" aria-label="Account menu">TA</button></header>
        {authError && <p className="admin-auth-error" role="alert">{authError}</p>}
        <Outlet />
      </div>
    </div>
  )
}
