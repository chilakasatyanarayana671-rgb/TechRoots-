import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff, Mail, KeyRound, GraduationCap, ArrowRight } from 'lucide-react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { Logo } from './PortalDesign'
import './studentAccount.css'
import StudentProfile from './StudentProfile'

export type Profile = {
  user_id: string
  student_name: string
  email: string
  class: number
  section: string
  portal_schools: { name: string } | null
}

export function StudentAccount({
  client,
  mode,
  te,
  refresh,
  profile,
  access,
}: {
  client: SupabaseClient | null
  mode: string
  te: boolean
  refresh: (c: SupabaseClient) => Promise<string>
  profile: Profile | null
  access: string
}) {
  const t = (en: string, tel: string) => (te ? tel : en)
  const register = mode === 'signup',
    forgot = mode === 'forgot-password',
    reset = mode === 'reset-password',
    login = mode === 'student-login'
  const [busy, setBusy] = useState(false),
    [shown, setShown] = useState(false),
    [notice, setNotice] = useState(''),
    [error, setError] = useState(''),
    [resent, setResent] = useState(false)
  const [verify, setVerify] = useState('')
  const title = register
    ? t('Create your account', 'ఖాతా సృష్టించండి')
    : forgot
      ? t('Forgot password?', 'పాస్‌వర్డ్ మర్చిపోయారా?')
      : reset
        ? t('Set a new password', 'కొత్త పాస్‌వర్డ్ సెట్ చేయండి')
        : t('Student login', 'విద్యార్థి లాగిన్')
  const redirect = (path: string) => new URL(path, window.location.origin).href
  function describe(reason: unknown) {
    const e = (reason ?? {}) as { code?: string; message?: string; status?: number; name?: string }
    const code = typeof e.code === 'string' && /^[a-z][a-z0-9_]{1,60}$/.test(e.code) ? e.code : ''
    const msg = String(e.message || '')
    const status = Number.isInteger(e.status) && e.status ? String(e.status) : ''
    const details = [code, status].filter(Boolean).join(' · ')
    const suffix = details ? ' (' + details + ')' : ''
    if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || e.status === 429)
      return (
        t(
          'Too many requests. Wait before trying again and check your inbox for an earlier email.',
          'చాలా అభ్యర్థనలు పంపారు. ఇమెయిల్ చూడండి. కొంతసేపు ఆగి మళ్లీ ప్రయత్నించండి.',
        ) + suffix
      )
    if (code === 'weak_password' || /password should|weak password/i.test(msg))
      return (
        t(
          'Choose a stronger password with letters, numbers and symbols.',
          'అక్షరాలు, సంఖ్యలు, గుర్తులతో బలమైన పాస్‌వర్డ్ ఎంచుకోండి.',
        ) + suffix
      )
    if (code === 'invalid_credentials')
      return t('Incorrect email or password.', 'ఇమెయిల్ లేదా పాస్‌వర్డ్ తప్పు.') + suffix
    if (code === 'email_address_invalid' || code === 'validation_failed' || /invalid email/i.test(msg))
      return t('Check your email address and the required fields.', 'ఇమెయిల్ చిరునామా, వివరాలు సరిచూడండి.') + suffix
    if (code === 'signup_disabled' || code === 'email_provider_disabled')
      return (
        t(
          'Registration is disabled. Contact your school administrator.',
          'నమోదు నిలిపివేశారు. నిర్వాహకులను సంప్రదించండి.',
        ) + suffix
      )
    if (code === 'email_address_not_authorized' || /error sending|smtp|sending confirmation/i.test(msg))
      return (
        t(
          'Email delivery failed. Ask the administrator to check Supabase Auth email delivery logs.',
          'ఇమెయిల్ పంపడం విఫలమైంది. నిర్వాహకులను సంప్రదించండి.',
        ) + suffix
      )
    if (/database error|saving new user/i.test(msg))
      return (
        t(
          'The database could not save the account. Ask the administrator to check the registration trigger in Supabase logs.',
          'ఖాతా సేవ్ కాలేదు. సూపాబేస్ నమోదు లాగ్‌లు చూడండి.',
        ) + suffix
      )
    if (code === 'otp_expired' || e.name === 'AuthSessionMissingError' || code === 'session_not_found')
      return (
        t(
          'Request a fresh password reset link and open it in this browser.',
          'కొత్త పాస్‌వర్డ్ లింక్ కోరండి. ఇదే బ్రౌజర్‌లో తెరవండి.',
        ) + suffix
      )
    if (e.name === 'SecurityError' || e.name === 'QuotaExceededError')
      return (
        t(
          'This browser could not save the session. Allow site storage for this page.',
          'బ్రౌజర్‌లో ఈ సైట్‌కు స్టోరేజ్ అనుమతించండి.',
        ) + suffix
      )
    if (
      /failed to fetch|load failed|networkerror|network request failed/i.test(msg) ||
      (e.name === 'AuthRetryableFetchError' && !status)
    )
      return (
        t(
          'This browser could not reach Supabase. Check your internet connection and browser network settings.',
          'సూపాబేస్‌కు కనెక్ట్ కాలేదు. ఇంటర్నెట్ కనెక్షన్ తనిఖీ చేయండి.',
        ) + ' (network)'
      )
    return (
      t(
        'The account request failed. Share this code with your administrator.',
        'ఖాతా అభ్యర్థన విఫలమైంది. కోడ్‌ను నిర్వాహకులకు పంపండి.',
      ) + (suffix || ' (no response code)')
    )
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!client || busy) return
    const form = e.currentTarget,
      f = new FormData(form)
    const field = (name: string) => String(f.get(name) || '').trim()
    const email = field('email'),
      password = String(f.get('password') || '')
    setError('')
    setNotice('')
    setVerify('')
    setResent(false)
    if ((register || reset) && password !== f.get('confirm'))
      return setError(t('Passwords do not match.', 'పాస్‌వర్డ్‌లు సరిపోలడం లేదు.'))
    if (
      register &&
      (field('student_name').length < 2 || field('school_name').length < 2 || !field('section'))
    )
      return setError(t('Enter your full name, school and section.', 'పూర్తి పేరు, పాఠశాల, సెక్షన్ నమోదు చేయండి.'))
    setBusy(true)
    try {
      if (login) {
        localStorage.setItem('tr-session-mode', f.has('remember') ? 'persistent' : 'tab')
        const r = await client.auth.signInWithPassword({ email, password })
        if (r.error) {
          if (r.error.code === 'email_not_confirmed') {
            setVerify(email)
            setError(t('Confirm your email first.', 'ముందుగా మీ ఇమెయిల్ నిర్ధారించండి.'))
          } else setError(describe(r.error))
          return
        }
        await refresh(client)
      } else if (register) {
        const { error } = await client.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: redirect('/student-login'),
            data: {
              portal_student: true,
              student_name: field('student_name'),
              school_name: field('school_name'),
              section: field('section'),
              class: Number(field('class')),
            },
          },
        })
        if (error && error.code !== 'user_already_exists') throw error
        setNotice(
          t(
            'Check your inbox for a confirmation link. Already registered? Sign in or reset your password. Your school and student account both need approval.',
            'ఇమెయిల్‌లో నిర్ధారణ లింక్ చూడండి. ఇప్పటికే ఖాతా ఉంటే లాగిన్ చేయండి. పాఠశాల, విద్యార్థి ఆమోదం అవసరం.',
          ),
        )
        form.reset()
      } else if (forgot) {
        const { error } = await client.auth.resetPasswordForEmail(email, {
          redirectTo: redirect('/reset-password'),
        })
        if (error) throw error
        setNotice(
          t('If an account exists, check your email for the reset link.', 'ఖాతా ఉంటే మీ ఇమెయిల్‌లో లింక్ చూడండి.'),
        )
      } else if (reset) {
        const result = await client.auth.updateUser({ password })
        if (result.error) throw result.error
        const out = await client.auth.signOut({ scope: 'local' })
        setNotice(
          out.error
            ? t('Password changed. Sign out before leaving this device.', 'పాస్‌వర్డ్ మార్చబడింది. లాగ్ అవుట్ చేయండి.')
            : t('Password updated. Sign in with your new password.', 'పాస్‌వర్డ్ మార్చబడింది. మళ్లీ లాగిన్ చేయండి.'),
        )
        form.reset()
      }
    } catch (reason) {
      setError(describe(reason))
    } finally {
      setBusy(false)
    }
  }
  if (mode === 'profile' && profile && client && access === 'approved')
    return <StudentProfile key={profile.user_id} {...{profile,client,te,refresh}} />
  const waiting = login && ['pending', 'blocked', 'unregistered', 'rejected'].includes(access)
  return (
    <section className="tr-auth">
      <aside>
        <Logo size={68} />
        <strong>TechRoots</strong>
        <h2>{t('Learn at your own pace.', 'మీ వేగంతో నేర్చుకోండి.')}</h2>
        <p>
          {t(
            'Save your lessons and quiz results. Pick up where you left off on any device.',
            'పాఠాలు, క్విజ్ ఫలితాలను సేవ్ చేసి ఏ పరికరంలోనైనా కొనసాగించండి.',
          )}
        </p>
        <GraduationCap size={110} strokeWidth={1.1} />
      </aside>
      <div className="tr-panel">
        <h1>{title}</h1>
        {notice && (
          <p role="status" className="portal-status">
            {notice}
          </p>
        )}
        {error && (
          <p role="alert" className="portal-error">
            {error}
          </p>
        )}
        {waiting ? (
          <>
            <p>
              {t(
                'Check your approval status or sign out to use a different account.',
                'ఆమోద స్థితి చూడండి లేదా మరో ఖాతాకు లాగిన్ చేయడానికి లాగ్ అవుట్ చేయండి.',
              )}
            </p>
            <button onClick={() => client && void refresh(client)}>
              {t('Check approval status', 'ఆమోద స్థితి చూడండి')}
            </button>
          </>
        ) : (
          <form onSubmit={submit}>
            {register && (
              <>
                <label>
                  {t('Full name', 'పూర్తి పేరు')}
                  <input name="student_name" autoComplete="name" minLength={2} maxLength={160} required />
                </label>
                <label>
                  {t('School name', 'పాఠశాల పేరు')}
                  <input
                    name="school_name"
                    autoComplete="organization"
                    minLength={2}
                    maxLength={200}
                    required
                  />
                </label>
                <div className="tr-pair">
                  <label>
                    {t('Class', 'తరగతి')}
                    <select name="class">
                      {[8, 9, 10].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {t('Section', 'సెక్షన్')}
                    <input name="section" maxLength={30} required />
                  </label>
                </div>
              </>
            )}
            {!reset && (
              <label>
                {t('Email address', 'ఇమెయిల్ చిరునామా')}
                <span>
                  <Mail />
                  <input
                    type="email"
                    name="email"
                    autoComplete="username"
                    placeholder={forgot ? 'name@example.com' : 'school.name.rollno@gmail.com'}
                    aria-describedby={forgot ? undefined : 'student-email-help'}
                    required
                  />
                </span>
                {!forgot && (
                  <small id="student-email-help" style={{fontSize: '0.85rem', fontWeight: 400, lineHeight: 1.5, overflowWrap: 'anywhere'}}>
                    {t(
                      'Use your existing email address. Example: school.name.123@gmail.com',
                      'మీరు వాడుతున్న ఇమెయిల్ చిరునామా ఇవ్వండి. ఉదాహరణ: school.name.123@gmail.com',
                    )}
                  </small>
                )}
              </label>
            )}
            {!forgot && (
              <label>
                {t('Password', 'పాస్‌వర్డ్')}
                <span>
                  <KeyRound />
                  <input
                    name="password"
                    type={shown ? 'text' : 'password'}
                    autoComplete={login ? 'current-password' : 'new-password'}
                    minLength={login ? 1 : 8}
                    placeholder={
                      login
                        ? t('Enter your password', 'పాస్‌వర్డ్ నమోదు చేయండి')
                        : t('At least 8 characters', 'కనీసం 8 అక్షరాలు')
                    }
                    required
                  />
                  <button
                    type="button"
                    className="tr-eye"
                    aria-label={
                      shown ? t('Hide password', 'పాస్‌వర్డ్ దాచు') : t('Show password', 'పాస్‌వర్డ్ చూపించు')
                    }
                    onClick={() => setShown(!shown)}
                  >
                    {shown ? <EyeOff /> : <Eye />}
                  </button>
                </span>
              </label>
            )}
            {(register || reset) && (
              <label>
                {t('Confirm password', 'పాస్‌వర్డ్ నిర్ధారించండి')}
                <input
                  type={shown ? 'text' : 'password'}
                  name="confirm"
                  autoComplete="new-password"
                  required
                />
              </label>
            )}
            {login && (
              <div className="tr-pair">
                <label>
                  <input type="checkbox" name="remember" />
                  {t('Remember me', 'నన్ను గుర్తుంచుకోండి')}
                </label>
                <Link to="/forgot-password">{t('Forgot password?', 'పాస్‌వర్డ్ మర్చిపోయారా?')}</Link>
              </div>
            )}
            <button disabled={!client || busy || access === 'loading'}>
              {busy
                ? t('Please wait…', 'వేచి ఉండండి…')
                : login
                  ? t('Sign in', 'లాగిన్')
                  : forgot
                    ? t('Send reset link', 'లింక్ పంపండి')
                    : register
                      ? t('Create account', 'ఖాతా సృష్టించండి')
                      : t('Update password', 'పాస్‌వర్డ్ మార్చండి')}
              <ArrowRight size={18} />
            </button>
          </form>
        )}
        {verify && (
          <button
            disabled={resent}
            onClick={async () => {
              setResent(true)
              const r = await client?.auth.resend({
                type: 'signup',
                email: verify,
                options: { emailRedirectTo: redirect('/student-login') },
              })
              if (r?.error) setError(describe(r.error))
              else {
                setError('')
                setNotice(t('Check your inbox.', 'ఇన్‌బాక్స్ చూడండి.'))
              }
            }}
          >
            {t('Resend verification email', 'ఇమెయిల్ మళ్లీ పంపండి')}
          </button>
        )}
        {login && !waiting ? (
          <p>
            {t('New to TechRoots?', 'కొత్త విద్యార్థి?')}{' '}
            <Link to="/signup">{t('Register now', 'నమోదు చేసుకోండి')}</Link>
          </p>
        ) : (
          !login && <Link to="/student-login">{t('Back to sign in', 'లాగిన్‌కు తిరిగి వెళ్లండి')}</Link>
        )}
        {reset && <Link to="/forgot-password">{t('Request a new link', 'కొత్త లింక్ కోరండి')}</Link>}
        <Link to="/" className="tr-guest">
          {t('Continue as guest', 'అతిథిగా కొనసాగించండి')}
        </Link>
        {login && <Link to="/login">{t('Super Admin sign in', 'సూపర్ అడ్మిన్ లాగిన్')}</Link>}
      </div>
    </section>
  )
}
