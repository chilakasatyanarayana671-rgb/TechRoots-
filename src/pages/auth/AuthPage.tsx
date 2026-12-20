import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import PageHero from '../../components/PageHero'
import { hasAdminAccess } from '../../lib/adminAuth'
import { getAuthRedirectUrl, getSupabaseClient, isSupabaseConfigured } from '../../lib/supabase'
import { getAuthErrorMessage } from '../../lib/authErrors'
import './auth.css'

export default function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const isSignup = mode === 'signup'

  useEffect(() => {
    let active = true
    const redirectSignedInUser = async () => {
      if (!isSupabaseConfigured) return
      const supabase = await getSupabaseClient()
      if (!active || !supabase) return
      const { data, error: sessionError } = await supabase.auth.getSession()
      if (!active) return
      if (sessionError) {
        setError(`Could not check your session: ${sessionError.message}`)
        return
      }
      if (!data.session) return
      const destination = await hasAdminAccess(supabase) ? '/admin/dashboard' : '/account'
      if (active) navigate(destination, { replace: true })
    }
    void redirectSignedInUser().catch((failure: unknown) => {
      if (active) setError(failure instanceof Error ? failure.message : 'Could not check your session.')
    })
    return () => { active = false }
  }, [navigate, mode])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setNotice('')
    if (isSignup && password !== confirmPassword) {
      setError('The passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      const supabase = await getSupabaseClient()
      if (!supabase) {
        setError('Supabase is not configured. Your account request was not submitted.')
        return
      }

      if (isSignup) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: getAuthRedirectUrl('/account') },
        })
        if (signUpError) {
          setError(getAuthErrorMessage(signUpError, 'signup'))
          return
        }
        if (data.session) {
          navigate('/account', { replace: true })
          return
        }
        setNotice('If this email can be registered, check its inbox to confirm the account before signing in.')
        return
      }

      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (signInError) {
        setError(getAuthErrorMessage(signInError, 'login'))
        return
      }
      if (!data.session) {
        setError('Sign-in completed without an active session. Please try again.')
        return
      }
      const destination = await hasAdminAccess(supabase) ? '/admin/dashboard' : '/account'
      navigate(destination, { replace: true })
    } catch (failure) {
      setError(getAuthErrorMessage(failure, isSignup ? 'signup' : 'login'))
    } finally {
      setSubmitting(false)
    }
  }

  const sendPasswordReset = async () => {
    setError('')
    setNotice('')
    if (!email.trim()) {
      setError('Enter your email address first.')
      return
    }
    try {
      const supabase = await getSupabaseClient()
      if (!supabase) {
        setError('Supabase is not configured.')
        return
      }
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: getAuthRedirectUrl('/reset-password'),
      })
      if (resetError) {
        setError(getAuthErrorMessage(resetError, 'password-reset'))
        return
      }
      setNotice('If the address belongs to an account, password reset instructions have been sent.')
    } catch (failure) {
      setError(getAuthErrorMessage(failure, 'password-reset'))
    }
  }

  return (
    <>
      <PageHero
        eyebrow="TechRoots account"
        title={isSignup ? 'Register' : 'Login'}
      >
        {isSignup
          ? 'Register with your email to create a TechRoots account.'
          : 'Sign in with your email and password.'}
      </PageHero>
      <section className="section">
        <div className="container form-container auth-container">
          <form className="application-form auth-card" onSubmit={submit}>
            <h2>{isSignup ? 'Register' : 'Login'}</h2>
            {!isSignup && searchParams.get('restricted') === '1' && (
              <p className="auth-message" role="status">This account does not have permission to access that area.</p>
            )}
            {!isSupabaseConfigured && (
              <p className="auth-message" role="status">
                Account sign-in is unavailable until Supabase is configured.
              </p>
            )}
            {error && <p className="field-error" role="alert">{error}</p>}
            {notice && <p className="auth-message" role="status">{notice}</p>}
            <label>
              Email
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>
            {isSignup && (
              <label>
                Confirm password
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  required
                />
              </label>
            )}
            <button className="button" disabled={submitting}>
              {submitting ? 'Please wait…' : isSignup ? 'Register' : 'Login'}
            </button>
            {!isSignup && (
              <button className="auth-text-button" type="button" onClick={() => void sendPasswordReset()}>
                Forgot password?
              </button>
            )}
            <div className="auth-links">
              {isSignup ? (
                <Link className="button button-secondary" to="/login">Login</Link>
              ) : (
                <Link className="button button-secondary auth-register-button" to="/signup">Register</Link>
              )}
            </div>
          </form>
        </div>
      </section>
    </>
  )
}
