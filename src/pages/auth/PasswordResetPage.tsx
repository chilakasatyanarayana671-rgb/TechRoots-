import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import PageHero from '../../components/PageHero'
import { getAuthErrorMessage } from '../../lib/authErrors'
import { getSupabaseClient, isSupabaseConfigured } from '../../lib/supabase'

export default function PasswordResetPage() {
  const [client, setClient] = useState<Awaited<ReturnType<typeof getSupabaseClient>>>(null)
  const [hasSession, setHasSession] = useState(false)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    let unsubscribe: (() => void) | undefined

    const initialize = async () => {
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
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        if (active) setHasSession(Boolean(session))
      })
      unsubscribe = () => subscription.unsubscribe()

      const { data, error: sessionError } = await supabase.auth.getSession()
      if (!active) return
      if (sessionError) setError('The password reset link could not be verified. Request a new link and try again.')
      else setHasSession(Boolean(data.session))
      setLoading(false)
    }

    void initialize().catch(() => {
      if (!active) return
      setError('Could not verify the password reset link. Request a new link and try again.')
      setLoading(false)
    })

    return () => {
      active = false
      unsubscribe?.()
    }
  }, [])

  const updatePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setNotice('')
    if (password !== confirmPassword) {
      setError('The passwords do not match.')
      return
    }
    if (!client || !hasSession) {
      setError('This reset link is invalid or expired. Request a new password reset link.')
      return
    }

    setSubmitting(true)
    try {
      const { error: updateError } = await client.auth.updateUser({ password })
      if (updateError) {
        setError(getAuthErrorMessage(updateError, 'password-update'))
        return
      }
      setNotice('Your password has been updated.')
      setPassword('')
      setConfirmPassword('')
    } catch (failure) {
      setError(getAuthErrorMessage(failure, 'password-update'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <PageHero eyebrow="TechRoots account" title="Reset password">
        Choose a new password for your account.
      </PageHero>
      <section className="section">
        <div className="container form-container auth-container">
          <form className="application-form auth-card" onSubmit={updatePassword}>
            <h2>Update your password</h2>
            {loading ? (
              <p className="auth-message" role="status">Verifying the reset link…</p>
            ) : error && !hasSession ? (
              <>
                <p className="field-error" role="alert">{error}</p>
                <Link className="button button-secondary" to="/login">Return to login</Link>
              </>
            ) : (
              <>
                {error && <p className="field-error" role="alert">{error}</p>}
                {notice && <p className="auth-message" role="status">{notice}</p>}
                <label>
                  New password
                  <input
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                  />
                </label>
                <label>
                  Confirm new password
                  <input
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    required
                  />
                </label>
                <button className="button" disabled={submitting}>
                  {submitting ? 'Please wait…' : 'Update password'}
                </button>
              </>
            )}
          </form>
        </div>
      </section>
    </>
  )
}
