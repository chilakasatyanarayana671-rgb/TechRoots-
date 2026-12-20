import { useEffect, useState } from 'react'
import { Link, Navigate, Outlet } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { hasAdminAccess } from '../../lib/adminAuth'
import { getSupabaseClient, isSupabaseConfigured } from '../../lib/supabase'

type GuardState = 'checking' | 'allowed' | 'signed-out' | 'denied' | 'error'

export default function AdminAuthGuard() {
  const [state, setState] = useState<GuardState>('checking')
  const [error, setError] = useState('')
  const [session, setSession] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    let active = true
    let authEventObserved = false
    let unsubscribe: (() => void) | undefined

    const initialize = async () => {
      if (!isSupabaseConfigured) {
        setSession(null)
        return
      }
      const supabase = await getSupabaseClient()
      if (!active) return
      if (!supabase) {
        setError('Supabase is not configured.')
        setState('error')
        return
      }

      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
        authEventObserved = true
        if (active) setSession(nextSession)
      })
      unsubscribe = () => subscription.unsubscribe()

      const { data, error: sessionError } = await supabase.auth.getSession()
      if (!active || authEventObserved) return
      if (sessionError) {
        setError(`Could not verify the session: ${sessionError.message}`)
        setState('error')
      } else {
        setSession(data.session)
      }
    }

    void initialize().catch((failure: unknown) => {
      if (!active) return
      setError(failure instanceof Error ? failure.message : 'Could not verify account permissions.')
      setState('error')
    })
    return () => {
      active = false
      unsubscribe?.()
    }
  }, [])

  useEffect(() => {
    let active = true
    if (session === undefined) return
    if (!session) {
      setState('signed-out')
      return
    }

    setState('checking')
    void getSupabaseClient().then(async (supabase) => {
      if (!active) return
      if (!supabase) throw new Error('Supabase is not configured.')
      const allowed = await hasAdminAccess(supabase)
      if (active) setState(allowed ? 'allowed' : 'denied')
    }).catch((failure: unknown) => {
      if (!active) return
      setError(failure instanceof Error ? failure.message : 'Could not verify account permissions.')
      setState('error')
    })

    return () => { active = false }
  }, [session])

  if (state === 'checking') {
    return <div className="admin-content"><div className="admin-empty" role="status">Checking access…</div></div>
  }
  if (state === 'signed-out') return <Navigate to="/login" replace />
  if (state === 'denied') return <Navigate to="/login?restricted=1" replace />
  if (state === 'error') {
    return (
      <div className="admin-content">
        <div className="admin-empty">
          <h2>Could not verify access</h2>
          <p role="alert">{error}</p>
          <Link className="button" to="/login">Sign in</Link>
        </div>
      </div>
    )
  }
  return <Outlet />
}
