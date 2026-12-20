import { useEffect, useState } from 'react'
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { Link, useNavigate } from 'react-router-dom'
import PageHero from '../../components/PageHero'
import { getSupabaseClient, isSupabaseConfigured } from '../../lib/supabase'
import { getAuthErrorMessage } from '../../lib/authErrors'

export default function AccountPage() {
  const navigate = useNavigate()
  const [client, setClient] = useState<SupabaseClient | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    let unsubscribe: (() => void) | undefined

    const loadSession = async () => {
      if (!isSupabaseConfigured) {
        setError('Supabase is not configured.')
        setLoading(false)
        return
      }
      const supabase = await getSupabaseClient()
      if (!active) return
      if (!supabase) {
        setError('Supabase is not configured.')
        setLoading(false)
        return
      }
      setClient(supabase)
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
        if (!nextSession) {
          navigate('/login', { replace: true })
          return
        }
        setSession(nextSession)
      })
      unsubscribe = () => subscription.unsubscribe()

      const { data, error: sessionError } = await supabase.auth.getSession()
      if (!active) return
      if (sessionError) {
        setError(`Could not load your account: ${sessionError.message}`)
      } else if (!data.session) {
        navigate('/login', { replace: true })
      } else {
        setSession(data.session)
      }
      setLoading(false)
    }

    void loadSession().catch((failure: unknown) => {
      if (!active) return
      setError(failure instanceof Error ? failure.message : 'Could not load your account.')
      setLoading(false)
    })

    return () => {
      active = false
      unsubscribe?.()
    }
  }, [navigate])

  const signOut = async () => {
    if (!client) {
      setError('Supabase is not configured.')
      return
    }
    try {
      const { error: signOutError } = await client.auth.signOut()
      if (signOutError) {
        setError(getAuthErrorMessage(signOutError, 'logout'))
        return
      }
      navigate('/login', { replace: true })
    } catch (failure) {
      setError(getAuthErrorMessage(failure, 'logout'))
    }
  }

  return (
    <>
      <PageHero eyebrow="TechRoots account" title="Your account">
        Manage your signed-in session.
      </PageHero>
      <section className="section">
        <div className="container form-container">
          <div className="success-box">
            {loading ? (
              <p role="status">Loading your account…</p>
            ) : error ? (
              <p className="field-error" role="alert">{error}</p>
            ) : session ? (
              <>
                <h2>Signed in</h2>
                <p>{session.user.email}</p>
                <p className="muted">You are signed in to your TechRoots account.</p>
                <button className="button button-secondary" onClick={() => void signOut()}>Sign out</button>
              </>
            ) : (
              <p>You are not signed in. <Link to="/login">Go to login</Link></p>
            )}
          </div>
        </div>
      </section>
    </>
  )
}
